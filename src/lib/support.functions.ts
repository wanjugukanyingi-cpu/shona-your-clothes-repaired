import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { unwrapClient } from './cloud.functions';

const read = createServerFn({method:'GET'}).middleware([requireSupabaseAuth])
  .inputValidator(z.object({orderId:z.string().optional(),staff:z.boolean().optional()}))
  .handler(async ({data,context}) => {
    if(data.staff){const {data:staff,error}=await context.supabase.rpc('is_shona_staff');if(error||!staff)throw new Error('Staff access required.');}
    let q=context.supabase.from('support_requests').select('*').order('created_at',{ascending:false});
    if(!data.staff)q=q.eq('user_id',context.userId);
    if(data.orderId)q=q.eq('order_id',data.orderId);
    const {data:rows,error}=await q;if(error)throw new Error('Support could not be loaded.');
    const {data:settings,error:settingsError}=await context.supabase.from('support_settings').select('response_window').maybeSingle();
    if(settingsError)throw new Error('Support settings could not be loaded.');
    const cases=await Promise.all((rows??[]).map(async r=>{
      const {data:history,error:hError}=await context.supabase.from('support_history').select('*').eq('request_id',r.id).order('created_at');
      if(hError)throw new Error('Case history could not be loaded.');
      const photos=await Promise.all((Array.isArray(r.image_paths)?r.image_paths:[]).filter((p):p is string=>typeof p==='string').map(async path=>{
        const {data:image,error}=await context.supabase.storage.from('garment-images').createSignedUrl(path,900);if(error)throw new Error('Evidence could not be loaded.');return image?.signedUrl??'';
      }));
      let audit: Array<{id:string;action:string;reason:string;created_at:string;actor_id:string|null;provider_id:string|null;condition_note:string|null;receiver_name:string|null;handing_user_id:string|null;receiving_user_id:string|null;acknowledged:boolean}>=[];
      let parties:Array<{id:string;name:string;kind:string}>=[];
      if(data.staff){
        const {data:events,error:aError}=await context.supabase.from('provider_audit').select('*').eq('order_id',r.order_id).order('created_at');if(aError)throw new Error('Order history could not be loaded.');audit=events??[];
        const ids=[r.tailor_id,r.delivery_partner_id,...audit.map(a=>a.provider_id)].filter((id):id is string=>!!id);
        if(ids.length){const {data:p,error}=await context.supabase.from('provider_applications').select('id,name,kind').in('id',ids);if(error)throw new Error('Assigned people could not be loaded.');parties=p??[];}
      }
      return {...r,photos,history:history??[],audit,parties};
    }));
    const {data:admin}=data.staff?await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'}):{data:false};
    return {cases,responseWindow:settings?.response_window??'24–48 hours',admin:!!admin};
  });
const decide=createServerFn({method:'POST'}).middleware([requireSupabaseAuth])
  .inputValidator(z.object({id:z.string().uuid(),action:z.enum(['assign','note','redo_approved','refund_approved','resolved']),reason:z.string().trim().min(5).max(1000),findings:z.string().max(2000).default(''),amount:z.number().int().positive().optional(),discount:z.number().int().nonnegative().optional(),completion:z.string().max(500).default('')}))
  .handler(async({data,context})=>{
    const {error}=await context.supabase.rpc('shona_decide_support',{p_request:data.id,p_action:data.action,p_reason:data.reason,p_findings:data.findings,p_amount:data.amount,p_discount:data.discount,p_completion:data.completion});
    if(error)throw new Error(error.message);await (await import('./email/outbox.server')).drainEmailOutbox();return {ok:true};
  });
const configure=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({window:z.string().trim().min(2).max(80)})).handler(async({data,context})=>{
  const {error}=await context.supabase.rpc('shona_support_response_window',{p_window:data.window});if(error)throw new Error('Response time not saved.');return {ok:true};
});
export const readSupportCases=unwrapClient(read),decideSupportCase=unwrapClient(decide),setSupportResponseWindow=unwrapClient(configure);