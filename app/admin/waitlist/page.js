'use client';
import { useEffect, useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Loader2, Search, Mail } from 'lucide-react';

export default function AdminWaitlist() {
  const [list, setList] = useState(null);
  const [q, setQ] = useState('');
  useEffect(() => { fetch('/api/admin/waitlist').then(r => r.json()).then(d => setList(d.waitlist||[])); }, []);

  const filtered = useMemo(() => {
    if (!list) return [];
    if (!q) return list;
    const t = q.toLowerCase();
    return list.filter(x => (x.email||'').toLowerCase().includes(t) || (x.source||'').toLowerCase().includes(t));
  }, [list, q]);

  const exportCsv = () => {
    if (!list) return;
    const rows = [['email','source','created_at'], ...list.map(r => [r.email, r.source || '', new Date(r.createdAt).toISOString()])];
    const csv = rows.map(r => r.map(v => `"${(v||'').toString().replace(/"/g,'""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'foundermatch-waitlist.csv'; a.click(); URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <div className="text-xs uppercase tracking-widest text-muted-foreground">Waitlist & inbound</div>
          <h1 className="text-3xl font-semibold tracking-tight mt-1">Leads & contact submissions</h1>
        </div>
        <button onClick={exportCsv} className="text-sm px-4 h-10 rounded-full glass hover:bg-card/70 flex items-center gap-2"><Mail className="w-3.5 h-3.5" /> Export CSV</button>
      </div>
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search email or source…" value={q} onChange={e => setQ(e.target.value)} className="pl-9 h-10" />
      </div>

      <Card className="glass overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-widest text-muted-foreground bg-secondary/40">
              <tr>
                <th className="text-left px-4 py-3">Email</th>
                <th className="text-left px-4 py-3">Source</th>
                <th className="text-left px-4 py-3">Received</th>
              </tr>
            </thead>
            <tbody>
              {list === null && <tr><td colSpan={3} className="px-4 py-8 text-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2"/>Loading…</td></tr>}
              {list && filtered.length === 0 && <tr><td colSpan={3} className="px-4 py-8 text-center text-muted-foreground">No entries.</td></tr>}
              {filtered.map((r) => (
                <tr key={r.email + r.createdAt} className="border-t hairline hover:bg-secondary/20">
                  <td className="px-4 py-3">{r.email}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{r.source || '—'}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">{new Date(r.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
