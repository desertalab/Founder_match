'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';

function LoginInner() {
  const params = useSearchParams();
  const err = params.get('err');
  const appUrl = (typeof window !== 'undefined' ? window.location.origin : '');
  const redirect = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(appUrl + '/profile')}`;

  return (
    <div className="min-h-screen grid place-items-center relative overflow-hidden px-4">
      <div className="absolute inset-0 gradient-mesh opacity-70 pointer-events-none" />
      <Card className="glass-strong relative w-full max-w-sm p-8 rounded-2xl">
        <div className="flex items-center gap-2 mb-6">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary via-fuchsia-500 to-blue-500 grid place-items-center shadow-lg shadow-primary/30">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="font-semibold">FounderMatch</div>
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Deserta Lab</div>
          </div>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back.</h1>
        <p className="mt-2 text-sm text-muted-foreground">Sign in to track your application, view your QR ticket, and see match recommendations.</p>
        <a href={redirect}>
          <Button className="w-full mt-6 rounded-xl h-12 shadow-lg shadow-primary/20">
            Continue with Google <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </a>
        {err && <p className="mt-4 text-xs text-red-400">Sign-in failed ({err}). Please try again.</p>}
        <div className="mt-6 pt-6 border-t hairline flex items-center gap-2 text-[11px] text-muted-foreground">
          <ShieldCheck className="w-3.5 h-3.5" /> Managed OAuth by Emergent. We never see your Google password.
        </div>
        <div className="mt-4 text-center">
          <a href="/" className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4">Back to home</a>
        </div>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return <Suspense fallback={<div className="min-h-screen grid place-items-center text-muted-foreground text-sm">Loading…</div>}><LoginInner /></Suspense>;
}
