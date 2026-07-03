'use client';
import { useEffect, useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Loader2, Search, ScrollText } from 'lucide-react';

const COLORS = {
  create: 'text-emerald-400 bg-emerald-500/10',
  update: 'text-blue-400 bg-blue-500/10',
  delete: 'text-red-400 bg-red-500/10',
};

function actionCat(action) {
  if (!action) return 'update';
  if (action.endsWith('.create')) return 'create';
  if (action.endsWith('.delete')) return 'delete';
  return 'update';
}

export default function AdminAudit() {
  const [logs, setLogs] = useState(null);
  const [q, setQ] = useState('');
  useEffect(() => { fetch('/api/admin/audit').then(r => r.json()).then(d => setLogs(d.audit || [])); }, []);

  const filtered = useMemo(() => {
    if (!logs) return [];
    if (!q) return logs;
    const t = q.toLowerCase();
    return logs.filter(l =>
      (l.action||'').toLowerCase().includes(t) ||
      (l.actorEmail||'').toLowerCase().includes(t) ||
      (l.target||'').toLowerCase().includes(t) ||
      JSON.stringify(l.meta||{}).toLowerCase().includes(t)
    );
  }, [logs, q]);

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-widest text-muted-foreground">Audit log</div>
        <h1 className="text-3xl font-semibold tracking-tight mt-1">Admin activity trail</h1>
        <p className="text-sm text-muted-foreground mt-2">Immutable record of every change made from the Super Admin panel.</p>
      </div>
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search action, actor, target or metadata…" value={q} onChange={e => setQ(e.target.value)} className="pl-9 h-10" />
      </div>

      <Card className="glass overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-widest text-muted-foreground bg-secondary/40">
              <tr>
                <th className="text-left px-4 py-3">Action</th>
                <th className="text-left px-4 py-3">Actor</th>
                <th className="text-left px-4 py-3">Target</th>
                <th className="text-left px-4 py-3">Metadata</th>
                <th className="text-left px-4 py-3">At</th>
              </tr>
            </thead>
            <tbody>
              {logs === null && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2"/>Loading…</td></tr>}
              {logs && filtered.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">No entries.</td></tr>}
              {filtered.map((l) => {
                const cat = actionCat(l.action);
                return (
                  <tr key={l.id} className="border-t hairline hover:bg-secondary/20 align-top">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className={`w-6 h-6 rounded grid place-items-center ${COLORS[cat]}`}><ScrollText className="w-3 h-3" /></div>
                        <div className="font-mono text-xs">{l.action}</div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">{l.actorEmail}</td>
                    <td className="px-4 py-3 font-mono text-[10px] text-muted-foreground max-w-[180px] truncate">{l.target}</td>
                    <td className="px-4 py-3 text-[10px] font-mono text-muted-foreground max-w-md truncate">{JSON.stringify(l.meta || {})}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">{new Date(l.at).toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
