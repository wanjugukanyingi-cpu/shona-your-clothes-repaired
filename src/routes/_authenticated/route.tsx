import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { syncAccountEmails } from '@/lib/email.functions';
export const Route=createFileRoute('/_authenticated')({ssr:false,beforeLoad:async({location})=>{
  const {data,error}=await supabase.auth.getUser();
  if(error || !data.user) throw redirect({to:'/auth',search:{next:location.pathname==='/fundi'?'/fundi':location.pathname==='/rider'?'/rider':undefined}});
},component:AuthenticatedLayout});
function AuthenticatedLayout(){
  // Sends the one-time welcome email for new accounts and any other pending Shona emails.
  useEffect(()=>{void syncAccountEmails().catch((e)=>console.error('Email sync failed',e));},[]);
  return <Outlet/>;
}
