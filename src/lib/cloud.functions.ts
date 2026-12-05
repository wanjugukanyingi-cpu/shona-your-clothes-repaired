import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { TAILORS, type Order, type ComplaintType } from './prototype-store';
import { validSchedule, requiresEvidence } from './core-rules';

// Auth middleware rejections arrive client-side as a raw error Response instead
// of a rejection; convert them into thrown errors so callers can handle them.
export function unwrapClient<T extends (...a: never[]) => Promise<unknown>>(fn: T): T {
  return (async (...a: Parameters<T>) => {
    const v = await fn(...a);
    if (v instanceof Response) throw new Error(v.ok ? 'Unexpected server response.' : await v.text());
    return v;
  }) as T;
}

const garment = z.object({ issue: z.string().max(60), location: z.string().max(60), notes: z.string().max(500), image_path: z.string().max(300), image_paths:z.array(z.string().max(300)).max(6).optional(), brief:z.record(z.unknown()).optional() });
const saveBookingFn = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ key: z.string().uuid(), tailorId: z.string().min(1).max(150), serviceType: z.enum(['repair','alteration']), pickupDate: z.string(), deliveryDate: z.string(), pickupTime: z.string(), deliveryTime: z.string(),customerName:z.string().trim().min(2).max(100),customerPhone:z.string().regex(/^\+[1-9]\d{7,14}$/),pickupAddress:z.string().trim().min(5).max(500),neighborhood:z.string().trim().min(2).max(150),pickupLat:z.number().min(-90).max(90),pickupLng:z.number().min(-180).max(180), garments: z.array(garment).min(1).max(20) }))
  .handler(async ({ data, context }) => {
    if (!validSchedule(data.pickupDate,data.deliveryDate,data.pickupTime,data.deliveryTime)) throw new Error('Choose valid pickup and delivery times.');
    const { data: id, error } = await context.supabase.rpc('create_shona_order_with_briefs', { p_key: data.key, p_data: { tailorId: data.tailorId, serviceType: data.serviceType, pickupDate: data.pickupDate, deliveryDate: data.deliveryDate, pickupTime: data.pickupTime, deliveryTime: data.deliveryTime,customerName:data.customerName,customerPhone:data.customerPhone,pickupAddress:data.pickupAddress,neighborhood:data.neighborhood,pickupLat:data.pickupLat,pickupLng:data.pickupLng }, p_garments: JSON.parse(JSON.stringify(data.garments)) });
    if (error || !id) {
      console.error('saveBooking failed', error);
      const known = ['Choose an approved fundi','Use checked garment photos','Add your name, phone and pickup location','Invalid schedule','Select an available time','Invalid repair','Invalid photo','Invalid photo count','Image missing','Invalid image owner','Add 1 to 20 garments'];
      const hit = known.find((k) => error?.message?.includes(k));
      throw new Error(hit ? `Your booking could not be saved: ${hit.toLowerCase()}.` : 'Your booking could not be saved. Please try again.');
    }
    await (await import('./email/outbox.server')).drainEmailOutbox();
    return id;
  });

const readOrdersFn = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth])
  .inputValidator((input: { staff?: boolean } = {}) => input)
  .handler(async ({ data, context }): Promise<Order[]> => {
    if (data.staff) {
      const { data: staff, error } = await context.supabase.rpc('is_shona_staff');
      if (error || !staff) throw new Error('Staff access required.');
    }
    let query = context.supabase.from('orders').select('*').order('created_at',{ascending:false});
    if (!data.staff) query = query.eq('user_id',context.userId);
    const { data: orders, error } = await query;
    if (error) throw new Error('Unable to load orders.');
    const {data:fundis,error:fundiError}=await context.supabase.rpc('shona_list_fundis');
    if(fundiError)throw new Error('Unable to load fundi names.');
    return Promise.all((orders ?? []).map(async (o) => {
      const { data: rows, error: garmentError } = await context.supabase.from('order_garments').select('*').eq('order_id',o.id);
      if (garmentError) throw new Error('Unable to load garments.');
      const garments = await Promise.all((rows ?? []).map(async (g) => {
        const { data: image } = await context.supabase.storage.from('garment-images').createSignedUrl(g.image_path,3600);
        const imagePaths=(Array.isArray(g.image_paths) ? g.image_paths : []).filter((p):p is string=>typeof p==='string');
        const photoDataUrls=await Promise.all([...new Set([g.image_path,...imagePaths])].map(async path=>{
          const {data:signed}=await context.supabase.storage.from('garment-images').createSignedUrl(path,900);return signed?.signedUrl??'';
        }));
        return { id:g.id, issue:g.issue, location:g.location, notes:g.notes, photoDataUrl:image?.signedUrl ?? '',photoDataUrls:photoDataUrls.filter(Boolean), imagePaths };
      }));
      const { data: request } = await context.supabase.from('support_requests').select('*').eq('order_id',o.id).maybeSingle();
      const evidence: string[] = [];
      if (request && Array.isArray(request.image_paths)) for (const path of request.image_paths) {
        if (typeof path !== 'string') continue;
        const { data: image } = await context.supabase.storage.from('garment-images').createSignedUrl(path,3600);
        if (image) evidence.push(image.signedUrl);
      }
      return { id:o.id, reference:o.order_reference ?? o.id, workflowStage:o.workflow_stage, workflowUpdatedAt:o.workflow_updated_at, tailorId:o.requested_tailor, userId:o.user_id, neighborhood:o.neighborhood, serviceType:o.service_type,
        tailorName:fundis?.find(p=>p.id===o.tailor_id)?.name??TAILORS.find(t=>t.id===o.requested_tailor)?.name??'Requested fundi',fundiStatus:o.fundi_status,riderAssigned:!!o.delivery_partner_id,
        garments, issues:garments.map(g=>g.issue), description:garments.map(g=>g.notes).filter(Boolean).join(' · '), photoDataUrl:garments[0]?.photoDataUrl ?? null,
        pickupDate:o.pickup_date, deliveryDate:o.delivery_date, pickupTime:o.pickup_time, deliveryTime:o.delivery_time, timeSlot:o.pickup_time,
        repairCost:o.repair_cost, deliveryFee:o.delivery_fee, total:o.repair_cost+o.delivery_fee, status:o.status as Order['status'], createdAt:o.created_at,
        supportStatus:request?.status as Order['supportStatus'], supportId:request?.id,
        complaint:request ? {type:request.concern as ComplaintType,description:request.description,imageDataUrls:evidence,submittedAt:request.created_at} : undefined };
    }));
  });

const saveSupportFn = createServerFn({ method:'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ orderId:z.string(), concern:z.enum(['poor_finishing','incorrect_outcome','garment_damaged','wrong_fit','logistics_concern','other']), description:z.string().max(600), images:z.array(z.string().max(300)).max(6),hasGarment:z.boolean().default(false) }))
  .handler(async ({data,context}) => {
    const {data:order,error:orderError}=await context.supabase.from('orders').select('status').eq('id',data.orderId).eq('user_id',context.userId).maybeSingle();
    if(orderError||!order)throw new Error('Order unavailable.');
    if (requiresEvidence(data.concern,data.hasGarment,order.status) && !data.images.length) throw new Error('Please add a photo.');
    const {data:id,error}=await context.supabase.rpc('submit_shona_support_case',{p_order:data.orderId,p_concern:data.concern,p_description:data.description,p_images:data.images,p_has_garment:data.hasGarment});
    if(error || !id) throw new Error('Your request could not be saved. Please try again.');
    await (await import('./email/outbox.server')).drainEmailOutbox();
    return id;
  });

const resolveSupportFn = createServerFn({method:'POST'}).middleware([requireSupabaseAuth])
  .inputValidator(z.object({id:z.string().uuid(),outcome:z.enum(['redo_approved','refund_approved','resolved']),reason:z.string().trim().min(5).max(1000)}))
  .handler(async ({data,context})=>{
    const {error}=await context.supabase.rpc('resolve_shona_support',{p_request:data.id,p_outcome:data.outcome,p_reason:data.reason});
    if(error) throw new Error('Decision not recorded. Check your permissions or whether this decision already exists.');
    await (await import('./email/outbox.server')).drainEmailOutbox();
    return {ok:true};
  });

const isStaffFn = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc('is_shona_staff');
    return !error && !!data;
  });
export const saveBooking = unwrapClient(saveBookingFn);
export const readOrders = unwrapClient(readOrdersFn);
export const saveSupport = unwrapClient(saveSupportFn);
export const resolveSupport = unwrapClient(resolveSupportFn);
export const isStaff = unwrapClient(isStaffFn);
