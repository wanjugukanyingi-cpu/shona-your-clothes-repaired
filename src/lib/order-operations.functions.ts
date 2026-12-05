import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { unwrapClient } from './cloud.functions';
import { operationsSchema } from './order-workflow';

const read = createServerFn({method:'GET'}).middleware([requireSupabaseAuth])
  .inputValidator(z.object({orderId:z.string().min(1).max(100),internal:z.boolean().default(false)}))
  .handler(async({data,context})=>{
    const {data:result,error}=await context.supabase.rpc('shona_order_operations',{p_order:data.orderId,p_internal:data.internal});
    if(error) throw new Error('This order is unavailable to your account.');
    return operationsSchema.parse(result);
  });
const overview = createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
  const {data:staff,error:roleError}=await context.supabase.rpc('is_shona_staff');
  if(roleError||!staff) throw new Error('Operations access required.');
  const {data:orders,error}=await context.supabase.from('orders').select('id').order('created_at',{ascending:false});
  if(error) throw new Error('Operations could not be loaded.');
  return Promise.all((orders??[]).map(async o=>{
    const {data:result,error:readError}=await context.supabase.rpc('shona_order_operations',{p_order:o.id,p_internal:true});
    if(readError) throw new Error('Order activity could not be loaded.');
    return operationsSchema.parse(result);
  }));
});
const movement = createServerFn({method:'POST'}).middleware([requireSupabaseAuth])
  .inputValidator(z.object({id:z.string().uuid(),action:z.enum(['travel','depart'])}))
  .handler(async({data,context})=>{
    const {error}=await context.supabase.rpc('shona_rider_movement',{p_task:data.id,p_action:data.action});
    if(error) throw new Error(error.message);
    await (await import('./email/outbox.server')).drainEmailOutbox();
  });
const issue = createServerFn({method:'POST'}).middleware([requireSupabaseAuth])
  .inputValidator(z.object({id:z.string().uuid(),orderId:z.string().max(100),kind:z.enum(['delay','failed_pickup','failed_delivery','other']),description:z.string().trim().min(5).max(1000)}))
  .handler(async({data,context})=>{
    const {error}=await context.supabase.rpc('shona_report_order_issue',{p_id:data.id,p_order:data.orderId,p_kind:data.kind,p_description:data.description});
    if(error) throw new Error(error.message);
  });
const note = createServerFn({method:'POST'}).middleware([requireSupabaseAuth])
  .inputValidator(z.object({id:z.string().uuid(),orderId:z.string().max(100),body:z.string().trim().min(1).max(2000)}))
  .handler(async({data,context})=>{
    const {error}=await context.supabase.rpc('shona_send_order_note',{p_id:data.id,p_order:data.orderId,p_body:data.body});
    if(error) throw new Error(error.message);
  });
const resolve = createServerFn({method:'POST'}).middleware([requireSupabaseAuth])
  .inputValidator(z.object({id:z.string().uuid(),resolution:z.string().trim().min(5).max(1000)}))
  .handler(async({data,context})=>{
    const {error}=await context.supabase.rpc('shona_resolve_order_issue',{p_id:data.id,p_resolution:data.resolution});
    if(error) throw new Error(error.message);
  });
export const loadOrderOperations=unwrapClient(read),loadOperationsOverview=unwrapClient(overview),
  moveRider=unwrapClient(movement),reportOrderIssue=unwrapClient(issue),sendOrderNote=unwrapClient(note),resolveOrderIssue=unwrapClient(resolve);