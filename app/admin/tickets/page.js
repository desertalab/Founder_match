'use client';
import { useEffect, useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Loader2, Search, QrCode, CheckCircle2 } from 'lucide-react';

export default function AdminTickets() {
  const [tickets, setTickets] = useState(null);
  const [q, setQ] = useState('');
  const [saving, setSaving] = useState({});

  const load = async () => {
    const r = await fetch('/api/admin/tickets');
    const d = await r.json();
    setTickets(d.tickets || []);
  };
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    if (!tickets) return [];
    if (!q) return tickets;
    const t = q.toLowerCase();
    return tickets.filter(x => (x.email||'').toLowerCase().includes(t) || (x.ticketCode||'').toLowerCase().includes(t) || (x.category||'').toLowerCase().includes(t));
  }, [tickets, q]);

  const checkIn = async (id, checkedIn) => {
    setSaving(s => ({ ...s, [id]: true }));
    try {
      await fetch(`/api/admin/tickets/${id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkedIn }),
      });
      toast.success(checkedIn ? 'Checked in' : 'Reset check-in');
      await load();
    } catch (e) { toast.error(e.message); }
    finally { setSaving(s => ({ ...s, [id]: false })); }
  };

  const checkedCount = tickets ? tickets.filter(t => t.checkedIn).length : 0;

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-widest text-muted-foreground">Tickets</div>
        <h1 className="text-3xl font-semibold tracking-tight mt-1">Attendance & QR check-in</h1>
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        <Card className="p-5 glass"><div className="text-[10px] uppercase tracking-widest text-muted-foreground">Total tickets</div><div className="text-3xl font-semibold mt-1">{tickets?.length || 0}</div></Card>
        <Card className="p-5 glass"><div className="text-[10px] uppercase tracking-widest text-muted-foreground">Checked in</div><div className="text-3xl font-semibold mt-1 text-emerald-400">{checkedCount}</div></Card>
        <Card className="p-5 glass"><div className="text-[10px] uppercase tracking-widest text-muted-foreground">Attendance rate</div><div className="text-3xl font-semibold mt-1">{tickets?.length ? Math.round((checkedCount / tickets.length) * 100) : 0}%</div></Card>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search ticket code, email, or category…" value={q} onChange={e => setQ(e.target.value)} className="pl-9 h-10" />
      </div>

      <Card className="glass overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-widest text-muted-foreground bg-secondary/40">
              <tr>
                <th className="text-left px-4 py-3">Ticket code</th>
                <th className="text-left px-4 py-3">Attendee</th>
                <th className="text-left px-4 py-3">Category</th>
                <th className="text-left px-4 py-3">Issued</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {tickets === null && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2"/>Loading…</td></tr>}
              {tickets && filtered.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">No tickets yet.</td></tr>}
              {filtered.map((t) => (
                <tr key={t.id} className="border-t hairline hover:bg-secondary/20">
                  <td className="px-4 py-3"><div className="font-mono text-xs">{t.ticketCode}</div>{t.checkedIn && <Badge className="mt-1 text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"><CheckCircle2 className="w-3 h-3 mr-1" />Checked in</Badge>}</td>
                  <td className="px-4 py-3 text-xs">{t.email}</td>
                  <td className="px-4 py-3 text-xs max-w-[240px] truncate">{t.category}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">{new Date(t.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant={t.checkedIn ? 'outline' : 'default'} disabled={saving[t.id]}
                      onClick={() => checkIn(t.id, !t.checkedIn)} className="rounded-full">
                      {saving[t.id] ? <Loader2 className="w-3.5 h-3.5 animate-spin"/> : (t.checkedIn ? 'Reset' : <><QrCode className="w-3.5 h-3.5 mr-1.5"/>Check in</>)}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
