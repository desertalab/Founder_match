'use client';
import { useEffect, useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Search, Check, X, Eye, ExternalLink, Loader2 } from 'lucide-react';

const STATUS_COLORS = {
  submitted: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
  approved: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
  rejected: 'text-red-400 bg-red-500/10 border-red-500/30',
  paid: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
};

export default function AdminApplications() {
  const [apps, setApps] = useState(null);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const r = await fetch('/api/admin/applications');
    const d = await r.json();
    setApps(d.applications || []);
  };
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    if (!apps) return [];
    return apps.filter(a => {
      if (status !== 'all' && a.status !== status) return false;
      if (!q) return true;
      const t = q.toLowerCase();
      return (a.name||'').toLowerCase().includes(t) ||
             (a.email||'').toLowerCase().includes(t) ||
             (a.category||'').toLowerCase().includes(t) ||
             (a.applicationCode||'').toLowerCase().includes(t);
    });
  }, [apps, q, status]);

  const update = async (id, patch) => {
    setSaving(true);
    try {
      const r = await fetch(`/api/admin/applications/${id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'failed');
      toast.success('Application updated');
      setSelected(d);
      await load();
    } catch (e) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-widest text-muted-foreground">Applications</div>
        <h1 className="text-3xl font-semibold tracking-tight mt-1">Review & approve</h1>
      </div>
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search name, email, code, or category…" value={q} onChange={e => setQ(e.target.value)} className="pl-9 h-10" />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="h-10 w-full sm:w-52"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="submitted">Submitted</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card className="glass overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-widest text-muted-foreground bg-secondary/40">
              <tr>
                <th className="text-left px-4 py-3">Code</th>
                <th className="text-left px-4 py-3">Applicant</th>
                <th className="text-left px-4 py-3">Category</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-left px-4 py-3">Applied</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {apps === null && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Loading…</td></tr>
              )}
              {apps && filtered.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">No applications match.</td></tr>
              )}
              {filtered.map((a) => (
                <tr key={a.id} className="border-t hairline hover:bg-secondary/20">
                  <td className="px-4 py-3 font-mono text-xs">{a.applicationCode}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{a.name}</div>
                    <div className="text-xs text-muted-foreground">{a.email}</div>
                  </td>
                  <td className="px-4 py-3 text-xs max-w-xs truncate">{a.category}</td>
                  <td className="px-4 py-3"><Badge variant="outline" className={`${STATUS_COLORS[a.status] || ''} border`}>{a.status}</Badge></td>
                  <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">{new Date(a.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="ghost" onClick={() => setSelected(a)}><Eye className="w-3.5 h-3.5 mr-1.5" />View</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={!!selected} onOpenChange={(v) => !v && setSelected(null)}>
        <DialogContent className="sm:max-w-2xl glass-strong">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="text-xl">{selected.name} · <span className="font-mono text-sm text-muted-foreground">{selected.applicationCode}</span></DialogTitle>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                <div><span className="text-muted-foreground">Email:</span> {selected.email}</div>
                <div><span className="text-muted-foreground">Category:</span> {selected.category}</div>
                <div><span className="text-muted-foreground">Location:</span> {selected.location || '—'}</div>
                <div><span className="text-muted-foreground">Stage:</span> {selected.stage || '—'}</div>
                <div className="flex gap-3 flex-wrap">
                  {selected.linkedin && <a className="text-primary hover:underline flex items-center gap-1" href={selected.linkedin} target="_blank" rel="noreferrer">LinkedIn <ExternalLink className="w-3 h-3" /></a>}
                  {selected.github && <a className="text-primary hover:underline flex items-center gap-1" href={selected.github} target="_blank" rel="noreferrer">GitHub / Portfolio <ExternalLink className="w-3 h-3" /></a>}
                  {selected.deckUrl && <a className="text-primary hover:underline flex items-center gap-1" href={selected.deckUrl} target="_blank" rel="noreferrer">Deck <ExternalLink className="w-3 h-3" /></a>}
                </div>
                {selected.pitch && (
                  <div>
                    <div className="text-muted-foreground text-xs uppercase tracking-widest mb-1">Pitch</div>
                    <div className="p-3 rounded-lg bg-secondary/40 whitespace-pre-wrap text-sm">{selected.pitch}</div>
                  </div>
                )}
                <div>
                  <div className="text-muted-foreground text-xs uppercase tracking-widest mb-1 mt-4">Admin notes</div>
                  <Textarea rows={3} value={selected.adminNotes || ''} onChange={e => setSelected({ ...selected, adminNotes: e.target.value })} className="resize-none" />
                  <Button size="sm" variant="outline" className="mt-2" disabled={saving} onClick={() => update(selected.id, { adminNotes: selected.adminNotes || '' })}>Save note</Button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-4 border-t hairline">
                <Button size="sm" onClick={() => update(selected.id, { status: 'approved' })} disabled={saving} className="rounded-full">
                  <Check className="w-3.5 h-3.5 mr-1.5" /> Approve
                </Button>
                <Button size="sm" variant="outline" onClick={() => update(selected.id, { status: 'rejected' })} disabled={saving} className="rounded-full">
                  <X className="w-3.5 h-3.5 mr-1.5" /> Reject
                </Button>
                <Button size="sm" variant="ghost" onClick={() => update(selected.id, { status: 'submitted' })} disabled={saving} className="rounded-full">
                  Reset to Submitted
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
