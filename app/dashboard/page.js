'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, LogOut, ArrowRight, QrCode, Clock, CheckCircle2, XCircle, CreditCard, User as UserIcon, Loader2, MapPin, Calendar, Copy, Download, Users, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';

const STATUS_STYLE = {
  submitted: { icon: Clock, label: 'Ready for Payment', color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' },
  approved:  { icon: CheckCircle2, label: 'Approved', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' },
  rejected:  { icon: XCircle, label: 'Rejected', color: 'text-red-400 bg-red-500/10 border-red-500/30' },
  paid:      { icon: CheckCircle2, label: 'Paid · Ticket Ready', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' },
};

function loadRazorpay() {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

function TicketDialog({ open, onOpenChange, application }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!open || !application) return;
    setLoading(true);
    fetch(`/api/tickets/${application.id}`).then(r => r.json()).then((d) => {
      setData(d); setLoading(false);
    }).catch(() => setLoading(false));
  }, [open, application]);

  const qrSrc = data?.ticket?.qrData
    ? `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(data.ticket.qrData)}&size=360x360&margin=10&bgcolor=ffffff&color=0a0a0a`
    : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md glass-strong p-0 overflow-hidden">
        <div className="relative p-8">
          <div className="absolute inset-0 gradient-mesh opacity-70 pointer-events-none" />
          <div className="relative">
            <DialogHeader className="text-left">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-6 h-6 rounded bg-gradient-to-br from-primary via-fuchsia-500 to-blue-500 grid place-items-center"><Sparkles className="w-3 h-3 text-white" /></div>
                <span className="font-semibold text-sm">FounderMatch</span>
                <Badge variant="outline" className="ml-auto text-[10px]">Deserta Lab</Badge>
              </div>
              <DialogTitle className="font-serif text-3xl italic text-gradient">Your QR Ticket</DialogTitle>
            </DialogHeader>

            <div className="mt-6 flex justify-center">
              {loading || !qrSrc ? (
                <div className="w-64 h-64 rounded-xl bg-secondary/40 grid place-items-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
              ) : (
                <div className="p-3 rounded-xl bg-white">
                  <img src={qrSrc} alt="QR ticket" className="w-56 h-56 block" />
                </div>
              )}
            </div>

            <div className="mt-6 space-y-1.5 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Ticket</span><span className="font-mono text-xs">{data?.ticket?.ticketCode || '—'}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Application</span><span className="font-mono text-xs">{data?.application?.applicationCode || application?.applicationCode}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Category</span><span className="text-xs text-right max-w-[60%]">{data?.application?.category || application?.category}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Attendee</span><span className="text-xs">{data?.application?.name || application?.name}</span></div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-2">
              <Button variant="outline" className="rounded-lg" onClick={() => { navigator.clipboard.writeText(data?.ticket?.ticketCode || ''); toast.success('Copied'); }}>
                <Copy className="w-3.5 h-3.5 mr-1.5" /> Copy code
              </Button>
              <Button className="rounded-lg" onClick={() => qrSrc && window.open(qrSrc, '_blank')}>
                <Download className="w-3.5 h-3.5 mr-1.5" /> Save QR
              </Button>
            </div>
            <div className="text-[11px] text-muted-foreground text-center mt-4">Show this at check-in. Do not share.</div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payingId, setPayingId] = useState(null);
  const [ticketOpen, setTicketOpen] = useState(false);
  const [ticketApp, setTicketApp] = useState(null);

  const refresh = async () => {
    const a = await fetch('/api/applications/mine').then(x => x.json());
    setApps(a.applications || []);
  };

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch('/api/auth/me');
        if (!r.ok) { router.replace('/login'); return; }
        const u = await r.json();
        setUser(u);
        await refresh();
      } catch { router.replace('/login'); }
      finally { setLoading(false); }
    })();
  }, [router]);

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    toast.success('Signed out');
    router.push('/');
  };

  const pay = async (app) => {
    setPayingId(app.id);
    try {
      const ok = await loadRazorpay();
      if (!ok) throw new Error('Failed to load Razorpay');

      // Prompt for optional coupon
      const couponCode = window.prompt('Have a coupon code? Enter it or leave blank:', '')?.trim().toUpperCase();

      const r = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ applicationId: app.id, couponCode: couponCode || undefined }),
      });
      const order = await r.json();
      if (!r.ok) throw new Error(order.error || 'Order creation failed');
      if (order.breakdown?.couponCode) {
        toast.success(`Coupon ${order.breakdown.couponCode} applied · ₹${order.breakdown.discount} off`);
      }

      const options = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'FounderMatch',
        description: `${app.category} · ${order.applicationCode}`,
        order_id: order.orderId,
        prefill: order.prefill,
        theme: { color: '#a855f7' },
        handler: async (response) => {
          try {
            const v = await fetch('/api/payments/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(response),
            });
            const vd = await v.json();
            if (!v.ok || !vd.success) throw new Error(vd.error || 'Verification failed');
            toast.success('Payment successful — QR ticket generated!');
            await refresh();
            // auto-open the ticket
            const updated = { ...app, status: 'paid' };
            setTicketApp(updated);
            setTicketOpen(true);
          } catch (e) {
            toast.error(e.message || 'Verification failed');
          }
        },
        modal: {
          ondismiss: () => setPayingId(null),
        },
      };
      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        toast.error(resp?.error?.description || 'Payment failed');
        setPayingId(null);
      });
      rzp.open();
    } catch (e) {
      toast.error(e.message || 'Payment failed');
      setPayingId(null);
    }
  };

  const openTicket = (app) => { setTicketApp(app); setTicketOpen(true); };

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
            <Link href="/dashboard/matches" className="hidden sm:flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><Users className="w-4 h-4" />Matches</Link>
            <Link href="/dashboard/messages" className="hidden sm:flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><MessageSquare className="w-4 h-4" />Messages</Link>
            <div className="flex items-center gap-2 text-sm">
              {user?.picture ? <img src={user.picture} className="w-8 h-8 rounded-full" alt={user.name} /> : <div className="w-8 h-8 rounded-full bg-secondary grid place-items-center"><UserIcon className="w-4 h-4" /></div>}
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
            { k: 'Paid', v: apps.filter(a => a.status === 'paid').length },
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
              <div className="text-muted-foreground text-sm">You haven&apos;t applied yet.</div>
              <Link href="/#categories" className="inline-block mt-4"><Button className="rounded-full">Start your application <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
            </Card>
          )}

          <div className="space-y-3">
            {apps.map((a) => {
              const st = STATUS_STYLE[a.status] || STATUS_STYLE.submitted;
              const canPay = a.status === 'submitted' || a.status === 'approved';
              const hasTicket = a.status === 'paid';
              return (
                <Card key={a.id} className="p-5 glass">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-sm text-muted-foreground">{a.applicationCode}</span>
                        <Badge variant="outline" className={`rounded-full ${st.color} border`}><st.icon className="w-3 h-3 mr-1" />{st.label}</Badge>
                      </div>
                      <div className="font-semibold mt-2">{a.category}</div>
                      <div className="text-xs text-muted-foreground mt-1 flex items-center gap-3 flex-wrap">
                        <span>{a.stage || '—'}</span>
                        {a.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{a.location}</span>}
                        <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{new Date(a.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {canPay && (
                        <Button size="sm" className="rounded-full" disabled={payingId === a.id} onClick={() => pay(a)}>
                          {payingId === a.id ? <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin"/>Opening…</> : <><CreditCard className="w-3.5 h-3.5 mr-1.5" /> Pay to confirm</>}
                        </Button>
                      )}
                      {hasTicket && (
                        <Button size="sm" className="rounded-full" onClick={() => openTicket(a)}>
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

      <TicketDialog open={ticketOpen} onOpenChange={setTicketOpen} application={ticketApp} />
    </div>
  );
}
