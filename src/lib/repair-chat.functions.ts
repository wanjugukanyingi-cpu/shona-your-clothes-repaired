import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { unwrapClient } from './cloud.functions';
import { canReviewRepair, repairBriefSchema } from './repair-brief';
import type { UIMessage } from 'ai';

const load = createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async ({context}) => {
  const {data,error} = await context.supabase.from('repair_conversations').select('*').eq('user_id',context.userId).maybeSingle();
  if(error) throw new Error('Your conversation could not be loaded.');
  const paths = (Array.isArray(data?.photo_paths) ? data.photo_paths : []).filter((p): p is string => typeof p === 'string');
  const photos = await Promise.all(paths.map(async path => {
    const {data:image,error:imageError} = await context.supabase.storage.from('garment-images').createSignedUrl(path,3600);
    if(imageError || !image) throw new Error('Your garment photo could not be loaded.');
    return {path,url:image.signedUrl};
  }));
  const parsed = repairBriefSchema.safeParse(data?.brief);
  return {messages:(data?.messages ?? []) as unknown as UIMessage[], brief:parsed.success ? parsed.data : null, photos, garmentKey:data?.garment_key ?? null, reviewed:data?.reviewed_key === data?.garment_key && !!data, blockedMessage:data?.ai_block_message ?? null};
});

const addPhoto = createServerFn({method:'POST'}).middleware([requireSupabaseAuth])
  .inputValidator(z.object({path:z.string().max(300),tailorId:z.string().max(150)}))
  .handler(async ({data,context}) => {
    if(!data.path.startsWith(`${context.userId}/`)) throw new Error('Invalid photo owner.');
    const {data:photo,error:photoError}=await context.supabase.storage.from('garment-images').download(data.path);
    if(photoError || !photo) throw new Error('Photo could not be found.');
    const {data:row,error:readError}=await context.supabase.from('repair_conversations').select('*').eq('user_id',context.userId).maybeSingle();
    if(readError) throw new Error('Your conversation could not be loaded.');
    const newGarment = !row || row.reviewed_key === row.garment_key;
    const paths = newGarment ? [] : (Array.isArray(row.photo_paths) ? row.photo_paths : []).filter((p):p is string=>typeof p==='string');
    if(paths.length>=6) throw new Error('Use up to six photos for this garment.');
    const key = newGarment ? crypto.randomUUID() : row.garment_key;
    const {error}=await context.supabase.from('repair_conversations').upsert({user_id:context.userId,photo_paths:[...paths,data.path],tailor_id:data.tailorId,garment_key:key,brief:newGarment ? null : row.brief,messages:row?.messages ?? [],reviewed_key:newGarment ? null : row.reviewed_key,updated_at:new Date().toISOString()});
    if(error) throw new Error('Your garment photo could not be linked to the conversation.');
    return {key,newGarment};
  });

const removePhoto = createServerFn({method:'POST'}).middleware([requireSupabaseAuth])
  .inputValidator(z.object({path:z.string().max(300)}))
  .handler(async ({data,context}) => {
    const {data:row,error}=await context.supabase.from('repair_conversations').select('photo_paths').eq('user_id',context.userId).single();
    if(error || !Array.isArray(row.photo_paths)) throw new Error('Your photos could not be loaded.');
    const {error:updateError}=await context.supabase.from('repair_conversations').update({photo_paths:row.photo_paths.filter(p=>p!==data.path),brief:null,updated_at:new Date().toISOString()}).eq('user_id',context.userId);
    if(updateError) throw new Error('Photo could not be removed from this repair.');
    // Conversation history retains its reference; removing a current photo invalidates review.
    return {ok:true};
  });

const review = createServerFn({method:'POST'}).middleware([requireSupabaseAuth])
  .inputValidator(z.object({key:z.string().uuid()}))
  .handler(async ({data,context}) => {
    const {data:row,error}=await context.supabase.from('repair_conversations').select('*').eq('user_id',context.userId).single();
    const parsed=repairBriefSchema.safeParse(row?.brief);
    const paths=(Array.isArray(row?.photo_paths) ? row.photo_paths : []).filter((p):p is string=>typeof p==='string');
    if(error || row.garment_key!==data.key || !parsed.success || !canReviewRepair(parsed.data,paths)) throw new Error('Complete your repair instructions with Shona first.');
    const {error:updateError}=await context.supabase.from('repair_conversations').update({reviewed_key:data.key}).eq('user_id',context.userId);
    if(updateError) throw new Error('Your review could not be saved.');
    return {brief:parsed.data,paths,key:data.key};
  });
export const loadRepairConversation=unwrapClient(load);
export const addRepairPhoto=unwrapClient(addPhoto);
export const removeRepairPhoto=unwrapClient(removePhoto);
export const reviewRepair=unwrapClient(review);