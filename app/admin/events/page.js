'use client';
import { useEffect, useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Loader2, Plus, Trash2, Save, MapPin, Calendar, Users } from 'lucide-react';

const emptyEvent = { title: '', city: 'Bengaluru', venue: '', date: '', seats: 60, waitlistEnabled: true, status: 'published', description: '', image: '' };

export default function AdminEvents() {
  const [events, setEvents] = useState(null);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const r = await fetch('/api/admin/events');
    const d = await r.json();
    setEvents(d.events || []);
  };
  useEffect(() => { load(); }, []);

  const openNew = () => setEditing({ ...emptyEvent, __new: true, date: new Date(Date.now() + 30*24*60*60*1000).toISOString().slice(0,16) });
  const openEdit = (e) => setEditing({ ...e, date: e.date ? new Date(e.date).toISOString().slice(0,16) : '' });

  const save = async () => {
    setSaving(true);
    try {
      const payload = { ...editing, date: editing.date ? new Date(editing.date).toISOString() : null };
      delete payload.__new;
      const url = editing.__new ? '/api/admin/events' : `/api/admin/events/${editing.id}`;
      const method = editing.__new ? 'POST' : 'PATCH';
      const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!r.ok) throw new Error('Failed');
      toast.success(editing.__new ? 'Event created' : 'Event updated');
      setEditing(null); await load();
    } catch (e) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  const remove = async (id) => {
    if (!confirm('Delete this event?')) return;
    await fetch(`/api/admin/events/${id}`, { method: 'DELETE' });
    toast.success('Deleted'); await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <div className="text-xs uppercase tracking-widest text-muted-foreground">Events</div>
          <h1 className="text-3xl font-semibold tracking-tight mt-1">Cities, dates & seats</h1>
        </div>
        <Button onClick={openNew} className="rounded-full"><Plus className="w-4 h-4 mr-1.5" />New event</Button>
      </div>

      {events === null && <div className="text-muted-foreground text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin"/>Loading…</div>}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
        {events && events.length === 0 && <div className="text-muted-foreground text-sm col-span-full text-center py-12">No events yet. Create the first one.</div>}
        {events && events.map(e => (
          <Card key={e.id} className="p-5 glass">
            <div className="flex items-center justify-between">
              <Badge variant="outline" className={`rounded-full text-[10px] ${e.status === 'published' ? 'text-emerald-400 border-emerald-500/40' : 'text-amber-400 border-amber-500/40'}`}>{e.status}</Badge>
              <div className="flex gap-1">
                <Button size="sm" variant="ghost" onClick={() => openEdit(e)}>Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => remove(e.id)} className="text-red-400 hover:text-red-400"><Trash2 className="w-3.5 h-3.5" /></Button>
              </div>
            </div>
            <div className="mt-3 font-semibold leading-tight">{e.title}</div>
            <div className="mt-2 text-xs text-muted-foreground space-y-1">
              <div className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {e.city} · {e.venue || '—'}</div>
              <div className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {e.date ? new Date(e.date).toLocaleString() : 'TBD'}</div>
              <div className="flex items-center gap-1"><Users className="w-3 h-3" /> {e.seats} seats</div>
            </div>
          </Card>
        ))}
      </div>

      <Dialog open={!!editing} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent className="sm:max-w-lg glass-strong">
          {editing && (
            <>
              <DialogHeader>
                <DialogTitle>{editing.__new ? 'New event' : 'Edit event'}</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div><Label className="text-xs">Title</Label><Input value={editing.title} onChange={e => setEditing({ ...editing, title: e.target.value })} className="h-10 mt-1" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs">City</Label><Input value={editing.city} onChange={e => setEditing({ ...editing, city: e.target.value })} className="h-10 mt-1" /></div>
                  <div><Label className="text-xs">Seats</Label><Input type="number" value={editing.seats} onChange={e => setEditing({ ...editing, seats: Number(e.target.value) })} className="h-10 mt-1" /></div>
                </div>
                <div><Label className="text-xs">Venue</Label><Input value={editing.venue} onChange={e => setEditing({ ...editing, venue: e.target.value })} className="h-10 mt-1" /></div>
                <div><Label className="text-xs">Date & time</Label><Input type="datetime-local" value={editing.date} onChange={e => setEditing({ ...editing, date: e.target.value })} className="h-10 mt-1" /></div>
                <div><Label className="text-xs">Image URL</Label><Input value={editing.image} onChange={e => setEditing({ ...editing, image: e.target.value })} className="h-10 mt-1" placeholder="https://…" /></div>
                <div><Label className="text-xs">Description</Label><Textarea rows={3} value={editing.description} onChange={e => setEditing({ ...editing, description: e.target.value })} className="mt-1 resize-none" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-2"><Switch checked={editing.waitlistEnabled} onCheckedChange={v => setEditing({ ...editing, waitlistEnabled: v })} /><span className="text-xs text-muted-foreground">Waitlist enabled</span></div>
                  <div className="flex items-center gap-2"><Switch checked={editing.status === 'published'} onCheckedChange={v => setEditing({ ...editing, status: v ? 'published' : 'draft' })} /><span className="text-xs text-muted-foreground">Published</span></div>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t hairline">
                <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
                <Button onClick={save} disabled={saving}>{saving ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5"/> : <Save className="w-3.5 h-3.5 mr-1.5"/>}Save</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
