'use client';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { QrCode, CheckCircle2, Users, TrendingUp, RefreshCw, Loader2 } from 'lucide-react';

export default function LiveAttendancePage() {
  const [d, setD] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setRefreshing(true);
    const r = await fetch('/api/attendance/live'); const data = await r.json();
    setD(data);
    setTimeout(() => setRefreshing(false), 250);
  };

  useEffect(() => {
    load();
    const iv = setInterval(load, 5000); // 5s polling
    return () => clearInterval(iv);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <div className="text-xs uppercase tracking-widest text-muted-foreground flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live · auto-refresh every 5s
          </div>
          <h1 className="text-3xl font-semibold tracking-tight mt-1">Event-day attendance</h1>
        </div>
        <Button size="sm" variant="outline" onClick={load} className="rounded-full"><RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${refreshing ? 'animate-spin' : ''}`} />Refresh now</Button>
      </div>

      {!d ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
      ) : (
        <>
          <div className="grid sm:grid-cols-4 gap-3">
            <Card className="p-6 glass">
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Total tickets</div>
              <div className="text-4xl font-semibold tracking-tight mt-2">{d.total}</div>
              <div className="text-xs text-muted-foreground mt-1">Issued</div>
            </Card>
            <Card className="p-6 glass relative overflow-hidden">
              <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full blur-3xl bg-emerald-500/20" />
              <div className="relative">
                <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Checked in</div>
                <div className="text-4xl font-semibold tracking-tight mt-2 text-emerald-400">{d.checkedIn}</div>
                <div className="text-xs text-muted-foreground mt-1">On site</div>
              </div>
            </Card>
            <Card className="p-6 glass">
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Not yet</div>
              <div className="text-4xl font-semibold tracking-tight mt-2 text-muted-foreground">{d.notCheckedIn}</div>
              <div className="text-xs text-muted-foreground mt-1">Pending</div>
            </Card>
            <Card className="p-6 glass relative overflow-hidden">
              <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full blur-3xl bg-primary/20" />
              <div className="relative">
                <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Attendance rate</div>
                <div className="text-4xl font-semibold tracking-tight mt-2 text-gradient">{d.rate}%</div>
                <div className="h-1.5 rounded-full bg-secondary mt-3 overflow-hidden">
                  <motion.div initial={false} animate={{ width: `${d.rate}%` }} className="h-full bg-gradient-to-r from-primary to-fuchsia-500" />
                </div>
              </div>
            </Card>
          </div>

          <Card className="glass overflow-hidden">
            <div className="p-5 border-b hairline">
              <div className="text-xs uppercase tracking-widest text-muted-foreground">Latest check-ins</div>
              <div className="text-sm text-muted-foreground mt-1">Most recent 20 tickets scanned</div>
            </div>
            <div className="divide-y divide-border/60">
              {(!d.recent || d.recent.length === 0) && <div className="p-10 text-center text-sm text-muted-foreground">Waiting for the first check-in...</div>}
              <AnimatePresence>
                {d.recent && d.recent.map((t) => (
                  <motion.div key={t.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between px-5 py-3 hover:bg-secondary/20">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 grid place-items-center"><CheckCircle2 className="w-4 h-4" /></div>
                      <div>
                        <div className="font-mono text-xs">{t.ticketCode}</div>
                        <div className="text-xs text-muted-foreground">{t.email}</div>
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground whitespace-nowrap">{t.checkedInAt ? new Date(t.checkedInAt).toLocaleTimeString() : ''}</div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
