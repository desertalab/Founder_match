'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, FileText, Ticket, IndianRupee, TrendingUp, Clock, CheckCircle2, XCircle, Mail } from 'lucide-react';

function Stat({ icon: Icon, label, value, hint, tint = 'primary' }) {
  return (
    <Card className="p-5 glass hover:-translate-y-0.5 transition-transform">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
          <div className="text-3xl font-semibold tracking-tight mt-2">{value}</div>
          {hint && <div className="text-xs text-muted-foreground mt-1">{hint}</div>}
        </div>
        <div className={`w-9 h-9 rounded-lg bg-gradient-to-br from-${tint}/20 to-fuchsia-500/10 grid place-items-center border hairline`}>
          <Icon className={`w-4 h-4 text-${tint}`} />
        </div>
      </div>
    </Card>
  );
}

export default function AdminOverview() {
  const [d, setD] = useState(null);
  useEffect(() => { fetch('/api/admin/overview').then(r => r.json()).then(setD).catch(()=>{}); }, []);

  if (!d) return <div className="animate-pulse text-muted-foreground text-sm">Loading overview…</div>;

  const maxRev = Math.max(...(d.revenueDaily||[]).map(x => x.revenue), 1);

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <div className="text-xs uppercase tracking-widest text-muted-foreground">Overview</div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight mt-1">FounderMatch · <span className="font-serif italic text-gradient">at a glance</span></h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/api/admin/exports/revenue.csv" className="text-xs px-4 h-9 rounded-full glass hover:bg-card/70 flex items-center gap-1.5">Export revenue CSV</a>
          <a href="/api/admin/exports/applications.csv" className="text-xs px-4 h-9 rounded-full glass hover:bg-card/70 flex items-center gap-1.5">Export applications CSV</a>
          <a href="/api/admin/exports/tickets.csv" className="text-xs px-4 h-9 rounded-full glass hover:bg-card/70 flex items-center gap-1.5">Export attendance CSV</a>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat icon={IndianRupee} label="Total revenue" value={`₹${(d.revenue||0).toLocaleString('en-IN')}`} hint={`${d.paidCount} paid`} tint="primary" />
        <Stat icon={Users}       label="Registered users" value={d.users} hint="Signed up" tint="blue-500" />
        <Stat icon={FileText}    label="Applications"    value={d.apps.total} hint={`${d.apps.pending} pending`} tint="fuchsia-500" />
        <Stat icon={Ticket}      label="Tickets issued"  value={d.tickets} hint="With QR" tint="emerald-500" />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="p-6 glass lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="text-xs uppercase tracking-widest text-muted-foreground">Revenue · last 14 days</div>
              <div className="text-2xl font-semibold tracking-tight">₹{(d.revenue||0).toLocaleString('en-IN')}</div>
            </div>
            <Badge className="rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"><TrendingUp className="w-3 h-3 mr-1" /> All-time</Badge>
          </div>
          <div className="h-40 flex items-end gap-1.5">
            {(d.revenueDaily||[]).length === 0 && (
              <div className="text-xs text-muted-foreground w-full text-center py-12">No payments yet in the last 14 days.</div>
            )}
            {(d.revenueDaily||[]).map((day, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${(day.revenue / maxRev) * 100}%` }}
                  transition={{ delay: i * 0.03 }}
                  className="w-full bg-gradient-to-t from-primary to-fuchsia-500 rounded-t-sm min-h-[4px]"
                  title={`₹${day.revenue} on ${day.date}`}
                />
                <div className="text-[9px] text-muted-foreground">{day.date?.slice(5)}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6 glass">
          <div className="text-xs uppercase tracking-widest text-muted-foreground mb-4">Application funnel</div>
          <div className="space-y-3">
            {[
              { icon: Clock,         label: 'Pending',   n: d.apps.pending,  color: 'text-amber-400 bg-amber-500/10' },
              { icon: CheckCircle2,  label: 'Approved',  n: d.apps.approved, color: 'text-emerald-400 bg-emerald-500/10' },
              { icon: CheckCircle2,  label: 'Paid',      n: d.apps.paid,     color: 'text-emerald-400 bg-emerald-500/10' },
              { icon: XCircle,       label: 'Rejected',  n: d.apps.rejected, color: 'text-red-400 bg-red-500/10' },
            ].map((r, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg grid place-items-center ${r.color}`}><r.icon className="w-4 h-4" /></div>
                <div className="flex-1 text-sm">{r.label}</div>
                <div className="font-semibold">{r.n}</div>
              </div>
            ))}
            <div className="pt-3 border-t hairline flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg grid place-items-center text-primary bg-primary/10"><Mail className="w-4 h-4" /></div>
              <div className="flex-1 text-sm">Waitlist</div>
              <div className="font-semibold">{d.waitlist}</div>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-6 glass">
        <div className="text-xs uppercase tracking-widest text-muted-foreground mb-4">Applications by category</div>
        <div className="space-y-2">
          {(d.byCategory||[]).length === 0 && <div className="text-sm text-muted-foreground">No applications yet.</div>}
          {(d.byCategory||[]).map((r, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="w-64 text-sm truncate">{r.category}</div>
              <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
                <motion.div initial={{ width: 0 }} animate={{ width: `${(r.count / Math.max(...(d.byCategory||[]).map(x=>x.count), 1)) * 100}%` }} className="h-full bg-gradient-to-r from-primary to-fuchsia-500" />
              </div>
              <div className="w-10 text-right text-sm font-mono">{r.count}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
