'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Sparkles, LogOut, ArrowRight, QrCode, Clock, CheckCircle2, XCircle, CreditCard, User as UserIcon, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const STATUS_STYLE = {
  submitted: { icon: Clock, label: 'Under Review', color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' },
  approved:  { icon: CheckCircle2, label: 'Approved', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' },
  rejected:  { icon: XCircle, label: 'Rejected', color: 'text-red-400 bg-red-500/10 border-red-500/30' },
  paid:      { icon: CheckCircle2, label: 'Paid · Ticket Ready', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' },
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch('/api/auth/me');
        if (!r.ok) { router.replace('/login'); return; }
        const u = await r.json();
        setUser(u);
        const a = await fetch('/api/applications/mine').then(x => x.json());
        setApps(a.applications || []);
      } catch { router.replace('/login'); }
      finally { setLoading(false); }
    })();
  }, [router]);

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    toast.success('Signed out');
    router.push('/');
  };

  if (loading) return <div className="min-h-screen grid place-items-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;

  return (
    <div className="min-h-screen">
      <header className="border-b hairline sticky top-0 z-40 backdrop-blur bg-background/70">
        <div className="container flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary via-fuchsia-500 to-blue-500 grid place-items-center">
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-semibold">FounderMatch</span>
            <span className="hidden sm:inline text-[10px] uppercase tracking-widest text-muted-foreground border-l hairline pl-2 ml-1">Dashboard</span>
          </Link>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm">
              {user?.picture ? <img src={user.picture} className="w-8 h-8 rounded-full" /> : <div className="w-8 h-8 rounded-full bg-secondary grid place-items-center"><UserIcon className="w-4 h-4" /></div>}
              <span className="hidden sm:inline">{user?.name}</span>
            </div>
            <Button variant="outline" size="sm" onClick={logout} className="rounded-full"><LogOut className="w-3.5 h-3.5 mr-1.5"/> Sign out</Button>
          </div>
        </div>
      </header>

      <main className="container py-10">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">Welcome back, <span className="font-serif italic text-gradient">{user?.name?.split(' ')[0]}</span>.</h1>
          <p className="mt-2 text-muted-foreground">Track your applications, payments, and match invites here.</p>
        </motion.div>

        <div className="mt-10 grid md:grid-cols-3 gap-3">
          {[
            { k: 'Applications', v: apps.length },
            { k: 'Approved', v: apps.filter(a => ['approved','paid'].includes(a.status)).length },
            { k: 'Tickets ready', v: apps.filter(a => a.status === 'paid').length },
          ].map((s, i) => (
            <Card key={i} className="p-5 glass">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.k}</div>
              <div className="text-3xl font-semibold mt-1">{s.v}</div>
            </Card>
          ))}
        </div>

        <div className="mt-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Your applications</h2>
            <Link href="/#categories"><Button size="sm" className="rounded-full">New application <ArrowRight className="w-3.5 h-3.5 ml-1.5" /></Button></Link>
          </div>

          {apps.length === 0 && (
            <Card className="p-10 text-center glass">
              <div className="text-muted-foreground text-sm">You haven't applied yet.</div>
              <Link href="/#categories" className="inline-block mt-4"><Button className="rounded-full">Start your application <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
            </Card>
          )}

          <div className="space-y-3">
            {apps.map((a) => {
              const st = STATUS_STYLE[a.status] || STATUS_STYLE.submitted;
              return (
                <Card key={a.id} className="p-5 glass">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-sm text-muted-foreground">{a.applicationCode}</span>
                        <Badge variant="outline" className={`rounded-full ${st.color} border`}><st.icon className="w-3 h-3 mr-1" />{st.label}</Badge>
                      </div>
                      <div className="font-semibold mt-2">{a.category}</div>
                      <div className="text-xs text-muted-foreground mt-1">{a.stage} · {a.location || '—'} · Applied {new Date(a.createdAt).toLocaleDateString()}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      {a.status === 'approved' && (
                        <Button size="sm" className="rounded-full" onClick={() => toast.info('Razorpay integration — add test keys to enable payment')}>
                          <CreditCard className="w-3.5 h-3.5 mr-1.5" /> Pay to confirm
                        </Button>
                      )}
                      {a.status === 'paid' && (
                        <Button size="sm" variant="outline" className="rounded-full" onClick={() => toast.success('QR ticket ready')}>
                          <QrCode className="w-3.5 h-3.5 mr-1.5" /> View QR ticket
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
