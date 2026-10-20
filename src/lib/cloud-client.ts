import { supabase } from '@/integrations/supabase/client';
export async function uploadPrivateImage(source: string, event: string, index: number) {
  const {data,error}=await supabase.auth.getUser();
  if(error || !data.user) throw new Error('Please sign in again.');
  const blob=await (await fetch(source)).blob();
  const extensions: Record<string,string>={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
  const ext=extensions[blob.type];
  if(!ext || blob.size>10*1024*1024) throw new Error('Choose a JPG, PNG or WebP photo under 10 MB.');
  const path=`${data.user.id}/${event}/${index}.${ext}`;
  const {error:uploadError}=await supabase.storage.from('garment-images').upload(path,blob,{contentType:blob.type,upsert:false});
  if(uploadError && !uploadError.message.toLowerCase().includes('already exists')) throw new Error('Photo could not be saved. Please try again.');
  return path;
}