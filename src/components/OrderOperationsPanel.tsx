import { useState } from 'react';
import { useRouter } from '@tanstack/react-router';
import { Bike, Clock, MessageCircle, AlertTriangle, Send, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { fundiActions, stageLabel, type OrderOperations } from '@/lib/order-workflow';
import { updateFundiProgress, updateRiderProgress } from '@/lib/providers.functions';
import { moveRider, reportOrderIssue, sendOrderNote, resolveOrderIssue } from '@/lib/order-operations.functions';

const time = (value: string) => new Date(value).toLocaleString('en-KE', { timeZone:'Africa/Nairobi',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit' });

export function CustomerOrderProgress({data}:{data:OrderOperations}) {
  return <section className="mt-5 border-y border-border py-4" aria-label="Order progress">
    <h2 className="font-semibold">{stageLabel(data.order.stage)}</h2>
    <p className="mt-1 text-xs text-muted-foreground">Updated {time(data.order.updated_at)}</p>
    <ol className="mt-4 space-y-3">{data.events.slice(-5).map(event=><li key={event.id} className="border-l-2 border-primary pl-3">
      <p className="text-sm">{stageLabel(event.stage)}</p><p className="mt-1 text-xs text-muted-foreground">{event.actor_name} · {time(event.created_at)}</p>
    </li>)}</ol>
  </section>;
}

export function OrderOperationsPanel({data,role,providerId,taskId}:{data:OrderOperations;role:'tailor'|'delivery'|'staff';providerId?:string;taskId?:string}) {
  const router=useRouter();
  const [busy,setBusy]=useState(false),[body,setBody]=useState(''),[issue,setIssue]=useState(''),
    [kind,setKind]=useState<'delay'|'failed_pickup'|'failed_delivery'|'other'>('delay'),
    [noteId,setNoteId]=useState(()=>crypto.randomUUID()),[issueId,setIssueId]=useState(()=>crypto.randomUUID()),
    [confirmation,setConfirmation]=useState(''),[condition,setCondition]=useState(''),[receiver,setReceiver]=useState('');
  const o=data.order, task=data.tasks.find(t=>t.id===taskId&&t.rider_id===providerId);
  async function act(fn:()=>Promise<unknown>,done?:()=>void) {
    setBusy(true);try { await fn();done?.();await router.invalidate(); } catch(e) { toast.error(e instanceof Error?e.message:'Update not saved.'); } finally { setBusy(false); }
  }
  const collect=task?.state==='assigned'&&((task.leg==='pickup'&&o.stage==='rider_to_customer')||(task.leg==='return'&&o.stage==='handed_to_rider'));
  const complete=task?.state==='collected'&&((task.leg==='pickup'&&o.stage==='collected')||(task.leg==='return'&&o.stage==='out_for_delivery'));
  return <section className="space-y-4 border-t border-border pt-4" aria-label={`Operations for ${o.reference}`}>
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div><h3 className="font-semibold">{stageLabel(o.stage)}</h3><p className="mt-1 text-xs text-muted-foreground"><Clock className="mr-1 inline size-3"/>{time(o.updated_at)}</p></div>
      {data.issues.some(i=>i.state==='open')&&<span className="inline-flex items-center gap-1 text-sm text-destructive"><AlertTriangle className="size-4"/>Open issue</span>}
    </div>
    {role==='tailor'&&<div className="flex flex-wrap gap-2">{fundiActions(o.stage,o.fundi_status).map(a=><Button key={a.action} size="sm" disabled={busy} variant={a.action==='decline'?'outline':'default'} onClick={()=>act(()=>updateFundiProgress({data:{orderId:o.id,action:a.action}}))}>{a.label}</Button>)}</div>}
    {role==='delivery'&&task&&<>
      {task.leg==='pickup'&&o.stage==='pickup_assigned'&&<Button disabled={busy} onClick={()=>act(()=>moveRider({data:{id:task.id,action:'travel'}}))}><Bike/>Travelling to customer</Button>}
      {task.leg==='return'&&o.stage==='return_collected'&&<Button disabled={busy} onClick={()=>act(()=>moveRider({data:{id:task.id,action:'depart'}}))}><Bike/>Out for Delivery</Button>}
      {(collect||complete)&&<form className="space-y-3" onSubmit={e=>{e.preventDefault();void act(()=>updateRiderProgress({data:{id:task.id,action:collect?'collect':'complete',confirmation,condition,receiver}}),()=>{setConfirmation('');setCondition('');setReceiver('');});}}>
        <label className="block text-sm">Handover confirmation<Textarea required minLength={5} maxLength={500} value={confirmation} onChange={e=>setConfirmation(e.target.value)} className="mt-1"/></label>
        <label className="block text-sm">Person receiving<Input required minLength={2} maxLength={100} value={receiver} onChange={e=>setReceiver(e.target.value)} className="mt-1"/></label>
        <label className="block text-sm">Garment condition<Textarea required minLength={2} maxLength={500} value={condition} onChange={e=>setCondition(e.target.value)} className="mt-1"/></label>
        <Button disabled={busy||confirmation.trim().length<5||condition.trim().length<2||receiver.trim().length<2} type="submit">{collect?'Confirm collection':task.leg==='pickup'?'Delivered to fundi':'Confirm customer delivery'}</Button>
      </form>}
      {task.leg==='return'&&o.stage==='return_assigned'&&<p className="text-sm text-muted-foreground">Waiting for fundi handover confirmation.</p>}
      {task.leg==='pickup'&&o.fundi_status!=='accepted'&&<p className="text-sm text-muted-foreground">Waiting for fundi booking acceptance.</p>}
    </>}
    <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">{data.contacts.map(p=><div key={p.id}>
      <p className="font-medium">{p.kind==='tailor'?'Fundi':'Rider'} · {p.name}</p><p className="text-xs text-muted-foreground">{p.area}</p>
      {p.phone&&<Button asChild variant="link" size="sm" className="h-auto px-0"><a href={`tel:${p.phone}`}><Phone className="size-3"/>{p.phone}</a></Button>}
    </div>)}</div>
    {data.tasks.length>0&&<div className="space-y-1 text-sm">{data.tasks.map(t=><p key={t.id}>{t.leg==='pickup'?'Initial pickup':'Return delivery'} · {t.state} · {t.rider_name??'Awaiting rider'}</p>)}</div>}
    {role==='delivery'&&data.customer&&<div className="space-y-1 text-sm"><p className="font-medium">Customer · {data.customer.name}</p><p>{data.customer.address}</p>{data.customer.phone&&<Button asChild variant="link" size="sm" className="h-auto px-0"><a href={`tel:${data.customer.phone}`}><Phone className="size-3"/>{data.customer.phone}</a></Button>}</div>}
    <details><summary className="cursor-pointer text-sm font-medium">Garments ({data.garments.length})</summary><div className="mt-3 space-y-2">{data.garments.map((g,i)=><div key={i} className="text-sm"><p className="font-medium">{g.issue} · {g.location}</p><p className="whitespace-pre-wrap text-muted-foreground">{g.notes}</p></div>)}</div></details>
    <details><summary className="cursor-pointer text-sm font-medium">Order timeline ({data.events.length})</summary>
      {!data.events.length&&<p className="mt-3 text-sm text-muted-foreground">No recorded stage changes yet. Earlier handovers were not recorded.</p>}
      <ol className="mt-3 space-y-3">{data.events.map(e=><li key={e.id} className="border-l-2 border-primary pl-3"><p className="text-sm">{stageLabel(e.stage)}</p><p className="text-xs text-muted-foreground">{e.actor_name} · {e.actor_kind} · {time(e.created_at)}</p></li>)}</ol>
      {role==='staff'&&data.audit.length>0&&<div className="mt-4 space-y-3 border-t border-border pt-3">{data.audit.map(a=><div key={a.id} className="text-sm"><p>{a.action.replaceAll('_',' ')} · {a.actor_name}</p><p className="text-xs text-muted-foreground">{time(a.created_at)} · {a.reason}</p>{a.condition_note&&<p className="text-xs">Condition: {a.condition_note} · Receiver: {a.receiver_name} · {a.acknowledged?'Acknowledged by participant':'Rider report, not receiver acknowledgment'}</p>}</div>)}</div>}
    </details>
    <details><summary className="cursor-pointer text-sm font-medium"><MessageCircle className="mr-1 inline size-4"/>Operations messages ({data.communications.length})</summary>
      <div className="mt-3 space-y-3">{data.communications.map(c=><div key={c.id} className="border-l-2 border-border pl-3"><p className="text-xs text-muted-foreground">{c.sender_name} · {time(c.created_at)}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm">{c.body}</p></div>)}</div>
      <form className="mt-3 space-y-2" onSubmit={e=>{e.preventDefault();void act(()=>sendOrderNote({data:{id:noteId,orderId:o.id,body}}),()=>{setBody('');setNoteId(crypto.randomUUID());});}}><Textarea aria-label="Operations message" placeholder="Message fundi, rider and Shona operations" value={body} required maxLength={2000} onChange={e=>setBody(e.target.value)}/><Button size="sm" disabled={busy||!body.trim()} type="submit"><Send className="size-4"/>Send message</Button></form>
    </details>
    <details open={data.issues.some(i=>i.state==='open')}><summary className="cursor-pointer text-sm font-medium">Delays & issues ({data.issues.length})</summary>
      <div className="mt-3 space-y-4">{data.issues.map(i=><div key={i.id} className="border-l-2 border-border pl-3"><p className={`text-sm font-medium ${i.state==='open'?'text-destructive':'text-foreground'}`}>{i.kind.replaceAll('_',' ')} · {i.state}</p><p className="text-xs text-muted-foreground">{i.reporter_name} · {time(i.created_at)}</p><p className="mt-1 whitespace-pre-wrap text-sm">{i.description}</p>{i.resolution&&<p className="mt-1 text-sm">Resolution: {i.resolution} {i.resolved_at&&`· ${time(i.resolved_at)}`}</p>}{role==='staff'&&i.state==='open'&&<IssueResolution id={i.id} busy={busy} act={act}/>}</div>)}</div>
      <form className="mt-3 space-y-2" onSubmit={e=>{e.preventDefault();void act(()=>reportOrderIssue({data:{id:issueId,orderId:o.id,kind,description:issue}}),()=>{setIssue('');setIssueId(crypto.randomUUID());});}}>
        <label className="block text-sm">Issue type<select className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3" value={kind} onChange={e=>{const value=e.target.value;if(value==='delay'||value==='failed_pickup'||value==='failed_delivery'||value==='other')setKind(value);}}><option value="delay">Delay</option><option value="failed_pickup">Failed pickup</option><option value="failed_delivery">Failed delivery</option><option value="other">Other issue</option></select></label>
        <Textarea aria-label="Issue details" placeholder="What happened?" required minLength={5} maxLength={1000} value={issue} onChange={e=>setIssue(e.target.value)}/><Button variant="outline" size="sm" type="submit" disabled={busy||issue.trim().length<5}><AlertTriangle className="size-4"/>Report issue</Button>
      </form>
    </details>
  </section>;
}
function IssueResolution({id,busy,act}:{id:string;busy:boolean;act:(fn:()=>Promise<unknown>,done?:()=>void)=>Promise<void>}) {
  const [resolution,setResolution]=useState('');
  return <form className="mt-2 space-y-2" onSubmit={e=>{e.preventDefault();void act(()=>resolveOrderIssue({data:{id,resolution}}));}}><Textarea aria-label="Issue resolution" required minLength={5} maxLength={1000} value={resolution} onChange={e=>setResolution(e.target.value)} placeholder="Record what was done"/><Button size="sm" type="submit" disabled={busy||resolution.trim().length<5}>Resolve issue</Button></form>;
}