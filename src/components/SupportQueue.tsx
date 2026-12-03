import { useState } from 'react';
import { useRouter } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { readSupportCases, decideSupportCase, setSupportResponseWindow } from '@/lib/support.functions';
import { COMPLAINT_TYPES, type Order } from '@/lib/prototype-store';

export function SupportQueue({data,orders}:{data:Awaited<ReturnType<typeof readSupportCases>>;orders:Order[]}) {
  const router=useRouter();
  const decide=useServerFn(decideSupportCase),configure=useServerFn(setSupportResponseWindow);
  const [active,setActive]=useState<string|null>(null),[reason,setReason]=useState(''),[findings,setFindings]=useState(''),[completion,setCompletion]=useState(''),[amount,setAmount]=useState(''),[discount,setDiscount]=useState(''),[window,setWindow]=useState(data.responseWindow),[busy,setBusy]=useState(false);
  async function act(id:string,action:'assign'|'note'|'redo_approved'|'refund_approved'|'resolved'){
    if(busy)return;setBusy(true);
    try{await decide({data:{id,action,reason,findings,completion,amount:amount?Number(amount):undefined,discount:discount?Number(discount):undefined}});toast.success('Support update saved.');await router.invalidate();setReason('');setFindings('');setCompletion('');}
    catch(e){toast.error(e instanceof Error?e.message:'Update not saved.');}finally{setBusy(false);}
  }
  return <section className="border-t border-border pt-6 space-y-5">
    <h2 className="text-xl font-semibold">Support queue</h2>
    <form className="flex flex-wrap items-end gap-3" onSubmit={async e=>{e.preventDefault();setBusy(true);try{await configure({data:{window}});await router.invalidate();toast.success('Response window saved.');}catch{toast.error('Response window not saved.');}finally{setBusy(false);}}}>
      <label className="text-sm">Typical response window<Input value={window} maxLength={80} onChange={e=>setWindow(e.target.value)}/></label><Button variant="outline" disabled={busy} type="submit">Save response window</Button>
    </form>
    {!data.cases.length&&<p className="text-muted-foreground">No support requests yet.</p>}
    <div className="divide-y divide-border">{data.cases.map(c=>{
      const order=orders.find(o=>o.id===c.order_id),open=active===c.id;
      const snapshot=Array.isArray(c.original_snapshot)?c.original_snapshot:[];
      return <article key={c.id} className="py-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold">{c.order_reference ?? c.order_id} · {COMPLAINT_TYPES.find(t=>t.id===c.concern)?.label}</h3><p className="text-sm text-muted-foreground">{c.status.replaceAll('_',' ')} · {new Date(c.created_at).toLocaleString()}</p></div><Button variant="outline" onClick={()=>{setActive(open?null:c.id);setReason('');setFindings('');setCompletion('');setAmount(c.approved_amount?.toString()??'');setDiscount(c.future_discount?.toString()??'');}}>{open?'Close':'Review case'}</Button></div>
        {open&&<div className="space-y-5">
          <p className="text-xs text-muted-foreground break-all">Case {c.id} · Customer {c.user_id} · Reviewer {c.reviewer_id??'Unassigned'}</p>
          <section><h4 className="font-semibold text-sm">Original instructions</h4>{snapshot.length?snapshot.map((g,i)=>{if(!g||typeof g!=='object'||Array.isArray(g))return null;return <p key={i} className="text-sm">{[g['issue'],g['location'],g['notes']].filter(v=>typeof v==='string'&&v).join(' · ')}{g['repair_brief']&&<span className="block text-xs text-muted-foreground break-words">{JSON.stringify(g['repair_brief'])}</span>}</p>}):order?.garments.map(g=><p key={g.id} className="text-sm">{[g.issue,g.location,g.notes].filter(Boolean).join(' · ')}</p>)}</section>
          <section><h4 className="font-semibold text-sm">Before pickup</h4><div className="flex gap-2 overflow-x-auto">{order?.garments.flatMap(g=>g.photoDataUrls??[g.photoDataUrl]).filter(Boolean).map((src,i)=><a key={i} href={src} target="_blank" rel="noreferrer"><img src={src} alt="Before pickup evidence" className="h-24 w-24 rounded-lg object-cover"/></a>)}</div></section>
          <section><h4 className="font-semibold text-sm">Customer evidence</h4><p className="text-sm">{c.description||'No written explanation'}</p><div className="flex gap-2 overflow-x-auto">{c.photos.map((src,i)=><a key={i} href={src} target="_blank" rel="noreferrer"><img src={src} alt={`Support evidence ${i+1}`} className="h-24 w-24 rounded-lg object-cover"/></a>)}</div></section>
          <section><h4 className="font-semibold text-sm">Assigned people and recorded journey</h4>{!c.parties.length&&<p className="text-sm text-muted-foreground">No assigned providers recorded.</p>}{c.parties.map(p=><p key={p.id} className="text-sm">{p.kind==='tailor'?'Fundi':'Rider'}: {p.name}</p>)}{!c.audit.length&&<p className="text-sm text-muted-foreground">No handover records exist for this order.</p>}{c.audit.map(a=><div key={a.id} className="border-l border-border pl-3 mt-3 text-sm"><p>{a.action.replaceAll('_',' ')} · {new Date(a.created_at).toLocaleString()}</p><p>{a.reason}</p>{a.condition_note&&<p>Condition reported: {a.condition_note}</p>}{a.receiver_name&&<p>Receiver reported: {a.receiver_name} · {a.acknowledged?'Acknowledged':'Not independently acknowledged'}</p>}<p className="text-xs text-muted-foreground break-all">Actor: {a.actor_id??'System'} · From: {a.handing_user_id??'Not recorded'} · To: {a.receiving_user_id??'Not recorded'}</p></div>)}</section>
          <section><h4 className="font-semibold text-sm">Case history</h4>{c.history.map(h=><div key={h.id} className="mt-2 text-sm"><p className="font-medium">{h.outcome.replaceAll('_',' ')}{h.internal?' · Internal':''}</p><p className="whitespace-pre-wrap">{h.reason}</p><p className="text-xs text-muted-foreground break-all">{new Date(h.created_at).toLocaleString()} · {h.actor_id}</p></div>)}</section>
          {c.approved_amount!=null&&<p className="text-sm">Refund approved: KES {c.approved_amount} · {c.completed_at?'Completion recorded':'Not marked paid'}</p>}
          {c.status!=='resolved'&&<div className="max-w-2xl space-y-3 border-t border-border pt-4">
            <label className="block text-sm">Decision or update note<Textarea value={reason} maxLength={1000} onChange={e=>setReason(e.target.value)} placeholder="Reason and next steps for the customer"/></label>
            <label className="block text-sm">Investigation findings (staff only)<Textarea value={findings} maxLength={2000} onChange={e=>setFindings(e.target.value)} placeholder="Evidence reviewed; explain why a redo is unsuitable for a refund"/></label>
            <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={busy||reason.trim().length<5} onClick={()=>act(c.id,'assign')}>Assign to me</Button><Button variant="outline" disabled={busy||reason.trim().length<5} onClick={()=>act(c.id,'note')}>Save investigation</Button>{c.status==='under_review'&&c.concern!=='logistics_concern'&&<Button disabled={busy||reason.trim().length<5} onClick={()=>act(c.id,'redo_approved')}>Approve free redo</Button>}</div>
            {data.admin&&c.status==='under_review'&&<div className="space-y-2"><div className="flex flex-wrap gap-3"><label className="text-sm">Refund amount (KES)<Input type="number" min="1" max={order?.total} value={amount} onChange={e=>setAmount(e.target.value)}/></label><label className="text-sm">Future discount (KES, optional)<Input type="number" min="0" value={discount} onChange={e=>setDiscount(e.target.value)}/></label></div><Button variant="outline" disabled={busy||reason.trim().length<5||findings.trim().length<5||!amount} onClick={()=>act(c.id,'refund_approved')}>Approve refund</Button></div>}
            <label className="block text-sm">Completed action or confirmed closure<Textarea value={completion} maxLength={500} onChange={e=>setCompletion(e.target.value)} placeholder="Redo completed, refund payment reference, or confirmed closure details"/></label><Button variant="outline" disabled={busy||reason.trim().length<5||completion.trim().length<5} onClick={()=>act(c.id,'resolved')}>Confirm completion & resolve</Button>
          </div>}
        </div>}
      </article>;
    })}</div>
  </section>;
}