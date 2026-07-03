'use client';
import { useEffect, useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Loader2, Plus, Video, Calendar, Check, X, ExternalLink } from 'lucide-react';

const DECISION_COLORS = {
  pending: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
  approved: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  rejected: 'text-red-400 bg-red-500/10 border-red-500/30',
};

export default function AdminInterviews() {
  const [interviews, setInterviews] = useState(null);
  const [apps, setApps] = useState([]);
  const [creating, setCreating] = useState(null);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const r = await fetch('/api/admin/interviews'); const d = await r.json();
    setInterviews(d.interviews || []);
    const a = await fetch('/api/admin/applications').then(x => x.json());
    setApps(a.applications || []);
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => setCreating({ applicationId: '', scheduledAt: new Date(Date.now()+3*24*60*60*1000).toISOString().slice(0,16), meetingLink: '', interviewerEmail: '', notes: '' });

  const create = async () => {
    setSaving(true);
    try {
      const r = await fetch('/api/admin/interviews', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...creating, scheduledAt: creating.scheduledAt ? new Date(creating.scheduledAt).toISOString() : null }),
      });
      if (!r.ok) throw new Error((await r.json()).error || 'Failed');
      toast.success('Interview scheduled');
      setCreating(null); await load();
    } catch (e) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  const update = async (patch) => {
    setSaving(true);
    try {
      const r = await fetch(`/api/admin/interviews/${editing.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...patch, scheduledAt: editing.scheduledAt }),
      });
      if (!r.ok) throw new Error('Failed');
      toast.success('Updated');
      setEditing(null); await load();
    } catch (e) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <div className="text-xs uppercase tracking-widest text-muted-foreground">Interviews</div>
          <h1 className="text-3xl font-semibold tracking-tight mt-1">Schedule & decide</h1>
        </div>
        <Button onClick={openCreate} className="rounded-full"><Plus className="w-4 h-4 mr-1.5" />Schedule interview</Button>
      </div>

      <Card className="glass overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-widest text-muted-foreground bg-secondary/40">
              <tr>
                <th className="text-left px-4 py-3">Applicant</th>
                <th className="text-left px-4 py-3">Interviewer</th>
                <th className="text-left px-4 py-3">When</th>
                <th className="text-left px-4 py-3">Decision</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {interviews === null && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2"/>Loading…</td></tr>}
              {interviews && interviews.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">No interviews scheduled.</td></tr>}
              {interviews && interviews.map(iv => (
                <tr key={iv.id} className="border-t hairline hover:bg-secondary/20">
                  <td className="px-4 py-3">
                    <div className="font-medium">{iv.applicantName}</div>
                    <div className="text-xs text-muted-foreground">{iv.applicationCode} · {iv.category}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">{iv.interviewerEmail}</td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap">{iv.scheduledAt ? new Date(iv.scheduledAt).toLocaleString() : 'TBD'}{iv.meetingLink && <a href={iv.meetingLink} target="_blank" rel="noreferrer" className="ml-2 text-primary hover:underline inline-flex items-center gap-1">Join <ExternalLink className="w-3 h-3" /></a>}</td>
                  <td className="px-4 py-3"><Badge variant="outline" className={`${DECISION_COLORS[iv.decision] || DECISION_COLORS.pending} border`}>{iv.decision}</Badge></td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="ghost" onClick={() => setEditing({ ...iv, scheduledAt: iv.scheduledAt ? new Date(iv.scheduledAt).toISOString().slice(0,16) : '' })}>Manage</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Create dialog */}
      <Dialog open={!!creating} onOpenChange={(v) => !v && setCreating(null)}>
        <DialogContent className="sm:max-w-lg glass-strong">
          {creating && (
            <>
              <DialogHeader><DialogTitle>Schedule interview</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label className="text-xs">Application</Label>
                  <Select value={creating.applicationId} onValueChange={v => setCreating({ ...creating, applicationId: v })}>
                    <SelectTrigger className="h-10 mt-1"><SelectValue placeholder="Choose applicant…" /></SelectTrigger>
                    <SelectContent>
                      {apps.filter(a => ['submitted','interview_scheduled'].includes(a.status)).map(a => (
                        <SelectItem key={a.id} value={a.id}>{a.applicationCode} · {a.name} · {a.category}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs">Interviewer email</Label><Input value={creating.interviewerEmail} onChange={e => setCreating({ ...creating, interviewerEmail: e.target.value })} className="h-10 mt-1" placeholder="you@fm.com" /></div>
                  <div><Label className="text-xs">Scheduled at</Label><Input type="datetime-local" value={creating.scheduledAt} onChange={e => setCreating({ ...creating, scheduledAt: e.target.value })} className="h-10 mt-1" /></div>
                </div>
                <div><Label className="text-xs">Meeting link</Label><Input value={creating.meetingLink} onChange={e => setCreating({ ...creating, meetingLink: e.target.value })} className="h-10 mt-1" placeholder="https://meet.google.com/…" /></div>
                <div><Label className="text-xs">Notes</Label><Textarea rows={3} value={creating.notes} onChange={e => setCreating({ ...creating, notes: e.target.value })} className="mt-1 resize-none" /></div>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t hairline">
                <Button variant="outline" onClick={() => setCreating(null)}>Cancel</Button>
                <Button onClick={create} disabled={saving || !creating.applicationId}>{saving ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5"/> : <Calendar className="w-3.5 h-3.5 mr-1.5"/>}Schedule</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Manage dialog */}
      <Dialog open={!!editing} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent className="sm:max-w-lg glass-strong">
          {editing && (
            <>
              <DialogHeader><DialogTitle>{editing.applicantName} · <span className="font-mono text-sm text-muted-foreground">{editing.applicationCode}</span></DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs">Interviewer email</Label><Input value={editing.interviewerEmail || ''} onChange={e => setEditing({ ...editing, interviewerEmail: e.target.value })} className="h-10 mt-1" /></div>
                  <div><Label className="text-xs">Scheduled at</Label><Input type="datetime-local" value={editing.scheduledAt || ''} onChange={e => setEditing({ ...editing, scheduledAt: e.target.value })} className="h-10 mt-1" /></div>
                </div>
                <div><Label className="text-xs">Meeting link</Label><Input value={editing.meetingLink || ''} onChange={e => setEditing({ ...editing, meetingLink: e.target.value })} className="h-10 mt-1" /></div>
                <div><Label className="text-xs">Interview notes</Label><Textarea rows={4} value={editing.notes || ''} onChange={e => setEditing({ ...editing, notes: e.target.value })} className="mt-1 resize-none" /></div>
              </div>
              <div className="flex flex-wrap gap-2 pt-4 border-t hairline">
                <Button size="sm" onClick={() => update({ decision: 'approved', notes: editing.notes, meetingLink: editing.meetingLink, interviewerEmail: editing.interviewerEmail, scheduledAt: editing.scheduledAt ? new Date(editing.scheduledAt).toISOString() : null })} disabled={saving} className="rounded-full"><Check className="w-3.5 h-3.5 mr-1.5"/>Approve</Button>
                <Button size="sm" variant="outline" onClick={() => update({ decision: 'rejected', notes: editing.notes, meetingLink: editing.meetingLink, interviewerEmail: editing.interviewerEmail, scheduledAt: editing.scheduledAt ? new Date(editing.scheduledAt).toISOString() : null })} disabled={saving} className="rounded-full"><X className="w-3.5 h-3.5 mr-1.5"/>Reject</Button>
                <Button size="sm" variant="ghost" onClick={() => update({ decision: 'pending', notes: editing.notes, meetingLink: editing.meetingLink, interviewerEmail: editing.interviewerEmail, scheduledAt: editing.scheduledAt ? new Date(editing.scheduledAt).toISOString() : null })} disabled={saving} className="rounded-full">Save note only</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
