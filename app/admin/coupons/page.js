'use client';
import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Loader2, Plus, Trash2, BadgePercent, Copy } from 'lucide-react';

const empty = { code: '', type: 'percent', value: 10, active: true, expiresAt: '', usageLimit: '', description: '', appliesTo: [] };

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState(null);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => { const r = await fetch('/api/admin/coupons'); const d = await r.json(); setCoupons(d.coupons || []); };
  useEffect(() => { load(); }, []);

  const openNew = () => setEditing({ ...empty, __new: true });
  const openEdit = (c) => setEditing({ ...c, expiresAt: c.expiresAt ? new Date(c.expiresAt).toISOString().slice(0,10) : '' });

  const save = async () => {
    setSaving(true);
    try {
      const payload = { ...editing, expiresAt: editing.expiresAt ? new Date(editing.expiresAt).toISOString() : null };
      delete payload.__new;
      const url = editing.__new ? '/api/admin/coupons' : `/api/admin/coupons/${editing.id}`;
      const method = editing.__new ? 'POST' : 'PATCH';
      const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!r.ok) throw new Error('Failed');
      toast.success(editing.__new ? 'Coupon created' : 'Coupon updated');
      setEditing(null); await load();
    } catch (e) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  const remove = async (id) => {
    if (!confirm('Delete this coupon?')) return;
    await fetch(`/api/admin/coupons/${id}`, { method: 'DELETE' });
    toast.success('Deleted'); await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <div className="text-xs uppercase tracking-widest text-muted-foreground">Coupons</div>
          <h1 className="text-3xl font-semibold tracking-tight mt-1">Promo codes & discounts</h1>
        </div>
        <Button onClick={openNew} className="rounded-full"><Plus className="w-4 h-4 mr-1.5"/>New coupon</Button>
      </div>

      <Card className="glass overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-widest text-muted-foreground bg-secondary/40">
              <tr>
                <th className="text-left px-4 py-3">Code</th>
                <th className="text-left px-4 py-3">Discount</th>
                <th className="text-left px-4 py-3">Usage</th>
                <th className="text-left px-4 py-3">Expires</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {coupons === null && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2"/>Loading…</td></tr>}
              {coupons && coupons.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">No coupons.</td></tr>}
              {coupons && coupons.map(c => (
                <tr key={c.id} className="border-t hairline hover:bg-secondary/20">
                  <td className="px-4 py-3">
                    <div className="font-mono font-semibold flex items-center gap-2">{c.code}
                      <button onClick={() => { navigator.clipboard.writeText(c.code); toast.success('Copied'); }} className="opacity-60 hover:opacity-100"><Copy className="w-3 h-3" /></button>
                    </div>
                    {c.description && <div className="text-xs text-muted-foreground">{c.description}</div>}
                  </td>
                  <td className="px-4 py-3"><Badge variant="outline" className="text-[10px]">{c.type === 'percent' ? `${c.value}% off` : `₹${c.value} off`}</Badge></td>
                  <td className="px-4 py-3 text-xs">{c.usedCount || 0}{c.usageLimit ? ` / ${c.usageLimit}` : ''}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">{c.expiresAt ? new Date(c.expiresAt).toLocaleDateString() : 'Never'}</td>
                  <td className="px-4 py-3"><Badge variant="outline" className={`text-[10px] border ${c.active ? 'text-emerald-400 border-emerald-500/40' : 'text-muted-foreground'}`}>{c.active ? 'Active' : 'Inactive'}</Badge></td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="ghost" onClick={() => openEdit(c)}>Edit</Button>
                    <Button size="sm" variant="ghost" onClick={() => remove(c.id)} className="text-red-400 hover:text-red-400"><Trash2 className="w-3.5 h-3.5" /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={!!editing} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent className="sm:max-w-md glass-strong">
          {editing && (
            <>
              <DialogHeader><DialogTitle>{editing.__new ? 'New coupon' : `Edit ${editing.code}`}</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div><Label className="text-xs">Code (uppercase)</Label><Input value={editing.code} onChange={e => setEditing({ ...editing, code: e.target.value.toUpperCase() })} disabled={!editing.__new} className="h-10 mt-1 font-mono" placeholder="EARLYBIRD25" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs">Type</Label>
                    <Select value={editing.type} onValueChange={v => setEditing({ ...editing, type: v })}>
                      <SelectTrigger className="h-10 mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percent">Percentage %</SelectItem>
                        <SelectItem value="fixed">Fixed ₹</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div><Label className="text-xs">Value {editing.type === 'percent' ? '(%)' : '(₹)'}</Label><Input type="number" value={editing.value} onChange={e => setEditing({ ...editing, value: e.target.value })} className="h-10 mt-1" /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs">Usage limit</Label><Input type="number" value={editing.usageLimit || ''} onChange={e => setEditing({ ...editing, usageLimit: e.target.value })} placeholder="unlimited" className="h-10 mt-1" /></div>
                  <div><Label className="text-xs">Expires</Label><Input type="date" value={editing.expiresAt || ''} onChange={e => setEditing({ ...editing, expiresAt: e.target.value })} className="h-10 mt-1" /></div>
                </div>
                <div><Label className="text-xs">Description</Label><Input value={editing.description || ''} onChange={e => setEditing({ ...editing, description: e.target.value })} className="h-10 mt-1" /></div>
                <div className="flex items-center gap-2"><Switch checked={!!editing.active} onCheckedChange={v => setEditing({ ...editing, active: v })} /><span className="text-xs text-muted-foreground">Active</span></div>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t hairline">
                <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
                <Button onClick={save} disabled={saving}>{saving ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5"/> : <BadgePercent className="w-3.5 h-3.5 mr-1.5"/>}Save</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
