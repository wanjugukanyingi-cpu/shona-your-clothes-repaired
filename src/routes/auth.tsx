import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useState, type FormEvent } from 'react';
import { ProviderEntrances } from '@/components/ProviderEntrances';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MobileFrame } from '@/components/MobileFrame';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
export const Route = createFileRoute('/auth')({ validateSearch:(search:Record<string,unknown>):{next?:'/fundi'|'/rider'}=>({next:search.next==='/fundi'||search.next==='/rider'?search.next:undefined}), component:Auth, head:()=>({meta:[{title:'Your Shona account'},{name:'description',content:'Sign up or sign in for clothing repairs, your fundi dashboard or your rider dashboard.'},{property:'og:title',content:'Your Shona account'},{property:'og:description',content:'Access Shona clothing repairs and your provider dashboard.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}) });
function Auth(){
  const navigate=useNavigate();
  const {next}=Route.useSearch();
  useEffect(()=>{
    if(!next)return;
    let active=true;
    void supabase.auth.getUser().then(({data})=>{if(active&&data.user)void navigate({to:next});});
    return ()=>{active=false;};
  },[next,navigate]);
  const [mode,setMode]=useState<'signup'|'signin'|'forgot'>('signup');
  const [email,setEmail]=useState(''); const [password,setPassword]=useState(''); const [busy,setBusy]=useState(false); const [notice,setNotice]=useState(''); const [marketing,setMarketing]=useState(false); const [showPassword,setShowPassword]=useState(false);
  async function submit(e:FormEvent){
    e.preventDefault(); setBusy(true); setNotice('');
    try {
      if(mode==='forgot'){
        const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:`${window.location.origin}/reset-password`});
        if(error) throw error; setNotice('If an account exists, check your email for a reset link.'); return;
      }
      const result=mode==='signup' ? await supabase.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin,data:{marketing_opt_in:marketing}}}) : await supabase.auth.signInWithPassword({email,password});
      if(result.error) throw new Error(result.error.message);
      if(!result.data.session){setNotice('Check your email to confirm your account, then sign in.');return;}
      await navigate({to:next??'/onboarding'});
    }catch(err){toast.error(err instanceof Error && err.message ? err.message : 'Unable to continue. Check your details and try again.');}finally{setBusy(false);}
  }
  async function social(provider:'google'|'lovable'){
    setBusy(true);
    try{const result=await lovable.auth.signInWithOAuth(provider,{redirect_uri:next?`${window.location.origin}/auth?next=${encodeURIComponent(next)}`:window.location.origin});if(result.error)throw result.error;if(!result.redirected)await navigate({to:next??'/onboarding'});}catch{toast.error('Sign-in could not be completed.');}finally{setBusy(false);}
  }
  return <MobileFrame><div className="flex min-h-[100dvh] flex-col px-6 pt-12 pb-8"><div className="text-primary font-bold text-xl mb-8">SHONA</div><div className="mb-7 border-y border-border py-4"><ProviderEntrances /></div>{next&&<p className="mb-3 text-sm font-medium text-primary">{next==='/fundi'?'Fundi / Tailor dashboard':'Boda boda / Rider dashboard'}</p>}<h1 className="text-3xl font-bold">{mode==='signup'?'Create your account':mode==='forgot'?'Reset your password':'Welcome back'}</h1><form onSubmit={submit} className="mt-8 space-y-5"><div className="space-y-2"><Label htmlFor="account-email">Email</Label><Input id="account-email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} className="h-12 rounded-xl"/></div>{mode!=='forgot'&&<div className="space-y-2"><Label htmlFor="account-password">Password</Label><div className="relative"><Input id="account-password" type={showPassword?'text':'password'} autoComplete={mode==='signup'?'new-password':'current-password'} minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} className="h-12 rounded-xl pr-12"/><button type="button" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?'Hide password':'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"><Eye className={showPassword?'hidden':'h-5 w-5'}/><EyeOff className={showPassword?'h-5 w-5':'hidden'}/></button></div></div>}{mode==='signup'&&<label className="flex gap-3 items-start text-sm text-muted-foreground"><input type="checkbox" checked={marketing} onChange={e=>setMarketing(e.target.checked)}/>Send me optional Shona news and offers</label>}<Button disabled={busy} className="w-full h-14 rounded-2xl">{busy?'Please wait…':mode==='signup'?'Sign Up':mode==='forgot'?'Send reset link':'Sign In'}</Button></form>{notice&&<p role="status" className="mt-4 text-sm text-primary">{notice}</p>}{mode!=='forgot'&&<div className="mt-5 space-y-3"><Button variant="outline" disabled={busy} className="w-full h-12 rounded-xl" onClick={()=>social('google')}>Continue with Google</Button></div>}<div className="mt-5 flex flex-col gap-2"><Button variant="ghost" onClick={()=>{setMode(mode==='signin'?'signup':'signin');setNotice('');}}>{mode==='signin'?'Create an account':'Already have an account? Sign In'}</Button>{mode==='signin'&&<Button variant="ghost" onClick={()=>setMode('forgot')}>Forgot password?</Button>}</div></div></MobileFrame>;
}
