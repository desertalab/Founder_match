'use client';
import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Loader2, Save, Sparkles } from 'lucide-react';

export default function AdminPricing() {
  const [data, setData] = useState(null);
  const [saving, setSaving] = useState({});
  const [config, setConfig] = useState(null);

  const load = async () => {
    const r = await fetch('/api/admin/pricing');
    const d = await r.json();
    setData(d.pricing || []);
    setConfig(d.config || {});
  };
  useEffect(() => { load(); }, []);

  const update = (i, patch) => {
    setData(prev => prev.map((p, idx) => idx === i ? { ...p, ...patch } : p));
  };

  const save = async (row) => {
    setSaving(s => ({ ...s, [row.id]: true }));
    try {
      const r = await fetch(`/api/pricing/${row.id}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          price: Number(row.price) || 0,
          name: row.name,
          active: !!row.active,
          popular: !!row.popular,
          description: row.description || '',
        }),
      });
      if (!r.ok) throw new Error('Failed');
      toast.success('Price updated');
    } catch (e) { toast.error(e.message); }
    finally { setSaving(s => ({ ...s, [row.id]: false })); }
  };

  const saveConfig = async () => {
    setSaving(s => ({ ...s, config: true }));
    try {
      const r = await fetch('/api/admin/config', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gstPercent: Number(config.gstPercent),
          earlyBirdEnabled: !!config.earlyBirdEnabled,
          earlyBirdDiscountPercent: Number(config.earlyBirdDiscountPercent) || 0,
          studentDiscountPercent: Number(config.studentDiscountPercent) || 0,
        }),
      });
      if (!r.ok) throw new Error('Failed');
      toast.success('Global config saved');
    } catch (e) { toast.error(e.message); }
    finally { setSaving(s => ({ ...s, config: false })); }
  };

  return (
    <div className="space-y-8">
      <div>
        <div className="text-xs uppercase tracking-widest text-muted-foreground">Pricing engine</div>
        <h1 className="text-3xl font-semibold tracking-tight mt-1">Edit ticket pricing live</h1>
        <p className="text-sm text-muted-foreground mt-2">Any change here immediately reflects on <a className="text-primary underline" href="/pricing" target="_blank">/pricing</a> and in payment order amounts. No deploys required.</p>
      </div>

      {!data && <div className="text-muted-foreground text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</div>}

      {data && (
        <div className="space-y-3">
          {data.map((row, i) => (
            <Card key={row.id} className={`p-5 glass ${row.active ? '' : 'opacity-60'}`}>
              <div className="grid md:grid-cols-[2fr_1fr_auto_auto_auto] gap-4 items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="font-medium">{row.name}</div>
                    {row.inviteOnly && <Badge variant="outline" className="text-[10px]">Invite only</Badge>}
                    {row.custom && <Badge variant="outline" className="text-[10px]">Custom</Badge>}
                    {row.popular && <Badge className="text-[10px] bg-primary text-primary-foreground">Popular</Badge>}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">{row.tier} · <span className="font-mono">{row.categoryId}</span></div>
                </div>
                <div>
                  <Label className="text-[10px] uppercase tracking-widest text-muted-foreground">Price (₹)</Label>
                  <Input type="number" value={row.price} disabled={row.inviteOnly || row.custom}
                    onChange={e => update(i, { price: e.target.value })} className="h-9 mt-1" />
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={!!row.active} onCheckedChange={v => update(i, { active: v })} />
                  <span className="text-xs text-muted-foreground">Active</span>
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={!!row.popular} onCheckedChange={v => update(i, { popular: v })} />
                  <span className="text-xs text-muted-foreground">Popular</span>
                </div>
                <Button size="sm" onClick={() => save(row)} disabled={saving[row.id]} className="rounded-full">
                  {saving[row.id] ? <Loader2 className="w-3.5 h-3.5 animate-spin"/> : <><Save className="w-3.5 h-3.5 mr-1.5" />Save</>}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {config && (
        <Card className="p-6 glass">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-4 h-4 text-primary" />
            <h2 className="text-lg font-semibold">Global config</h2>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <Label className="text-[10px] uppercase tracking-widest text-muted-foreground">GST %</Label>
              <Input type="number" value={config.gstPercent || 0} onChange={e => setConfig({ ...config, gstPercent: e.target.value })} className="h-10 mt-1" />
            </div>
            <div>
              <Label className="text-[10px] uppercase tracking-widest text-muted-foreground">Early-bird discount %</Label>
              <Input type="number" value={config.earlyBirdDiscountPercent || 0} onChange={e => setConfig({ ...config, earlyBirdDiscountPercent: e.target.value })} className="h-10 mt-1" />
            </div>
            <div>
              <Label className="text-[10px] uppercase tracking-widest text-muted-foreground">Student discount %</Label>
              <Input type="number" value={config.studentDiscountPercent || 0} onChange={e => setConfig({ ...config, studentDiscountPercent: e.target.value })} className="h-10 mt-1" />
            </div>
            <div className="sm:col-span-3 flex items-center gap-3 pt-2">
              <Switch checked={!!config.earlyBirdEnabled} onCheckedChange={v => setConfig({ ...config, earlyBirdEnabled: v })} />
              <span className="text-sm">Enable early-bird pricing</span>
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <Button onClick={saveConfig} disabled={saving.config} className="rounded-full">
              {saving.config ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5"/> : <Save className="w-3.5 h-3.5 mr-1.5"/>}Save global
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
