import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect,useState,type FormEvent } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MobileFrame } from '@/components/MobileFrame';
export const Route=createFileRoute('/reset-password')({component:ResetPassword,head:()=>({meta:[{title:'Reset password — Shona'},{name:'description',content:'Set a new password for your Shona account.'},{property:'og:title',content:'Reset password — Shona'},{property:'og:description',content:'Recover access to your Shona account.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]})});
function ResetPassword(){const [recovery,setRecovery]=useState(false);const [password,setPassword]=useState('');const [notice,setNotice]=useState('');const [busy,setBusy]=useState(false);
useEffect(()=>{setRecovery(new URLSearchParams(window.location.hash.slice(1)).get('type')==='recovery'||new URLSearchParams(window.location.search).get('type')==='recovery');},[]);
async function submit(e:FormEvent){e.preventDefault();setBusy(true);const {error}=await supabase.auth.updateUser({password});setBusy(false);setNotice(error?'The reset link may have expired. Request a new link.':'Your password has been updated.');}
return <MobileFrame><div className="px-6 pt-12"><h1 className="text-3xl font-bold">Set a new password</h1>{recovery?<form onSubmit={submit} className="mt-8 space-y-4"><Label htmlFor="new-password">New password</Label><Input id="new-password" type="password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)}/><Button disabled={busy} className="w-full h-12">Update password</Button></form>:<p className="mt-6 text-muted-foreground">Open the password reset link in your email to continue.</p>}<p role="status" className="mt-4">{notice}</p><Link to="/auth" className="inline-block mt-6 text-primary">Back to sign in</Link></div></MobileFrame>;
}