import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { isStaff } from "@/lib/cloud.functions";
import { checkStaffAccess } from "@/lib/admin-entrance";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/admin-login")({
  ssr: false,
  component: AdminLogin,
  head: () => ({ meta: [
    { title: "Admin sign in — Shona" }, { name: "description", content: "Restricted sign in for Shona administrators." },
    { property: "og:title", content: "Admin sign in — Shona" }, { property: "og:description", content: "Restricted sign in for Shona administrators." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex,nofollow" },
  ] }),
});

function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState(""), [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false), [error, setError] = useState("");

  async function admitOrDeny() {
    const access = await checkStaffAccess(isStaff);
    if (access === "staff") { await navigate({ to: "/admin" }); return; }
    if (access === "unknown") { setError("We couldn't confirm admin access yet. Please try again."); return; }
    await supabase.auth.signOut();
    setError("This account does not have admin access.");
  }
  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => { if (data.user) void admitOrDeny(); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    if (err) setError("Sign in failed. Check your email and password.");
    else await admitOrDeny();
    setBusy(false);
  }
  async function google() {
    setBusy(true); setError("");
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/admin-login` });
    if (r.error) setError("Google sign in could not be completed.");
    else if (!r.redirected) await admitOrDeny();
    setBusy(false);
  }
  return (
    <div className="min-h-screen grid place-items-center bg-secondary/40 px-6">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 shadow-sm">
        <div className="flex items-center gap-2 text-primary"><ShieldCheck className="h-5 w-5" /><span className="text-xs font-semibold uppercase tracking-widest">Shona Admin</span></div>
        <h1 className="mt-3 text-2xl font-bold">Administrator sign in</h1>
        <p className="mt-1 text-sm text-muted-foreground">Authorised Shona administrators only.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div className="space-y-2"><Label htmlFor="admin-email">Email</Label><Input id="admin-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="admin-password">Password</Label><Input id="admin-password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
          <Button disabled={busy} className="w-full">{busy ? "Checking…" : "Sign in"}</Button>
        </form>
        <Button variant="outline" disabled={busy} className="mt-3 w-full" onClick={google}>Continue with Google</Button>
        {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
      </div>
    </div>
  );
}
