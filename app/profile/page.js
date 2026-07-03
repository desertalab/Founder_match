'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Sparkles } from 'lucide-react';

export default function ProfilePage() {
  const router = useRouter();
  useEffect(() => {
    const hash = window.location.hash;
    const params = new URLSearchParams(hash.replace(/^#/, ''));
    const sid = params.get('session_id');
    if (!sid) { router.replace('/login?err=missing'); return; }
    (async () => {
      try {
        const r = await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ session_id: sid }),
        });
        if (!r.ok) { router.replace('/login?err=failed'); return; }
        // Clear the fragment before redirect
        window.history.replaceState(null, '', '/dashboard');
        router.replace('/dashboard');
      } catch {
        router.replace('/login?err=network');
      }
    })();
  }, [router]);
  return (
    <div className="min-h-screen grid place-items-center">
      <div className="text-center">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-primary via-fuchsia-500 to-blue-500 grid place-items-center shadow-2xl shadow-primary/40 mb-4">
          <Sparkles className="w-7 h-7 text-white" />
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin" /> Completing sign-in…</div>
      </div>
    </div>
  );
}
