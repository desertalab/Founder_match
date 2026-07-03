'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { SiteNav, SiteFooter, PageHero } from '@/components/site-chrome';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowRight, Loader2, Check, ShieldCheck, Copy } from 'lucide-react';
import { toast } from 'sonner';

function priceOf(cat) {
  if (!cat) return '';
  if (cat.inviteOnly) return 'By invite';
  if (cat.custom) return 'Custom';
  return '₹' + (cat.price?.toLocaleString('en-IN') ?? cat.price);
}

function ApplyInner() {
  const params = useSearchParams();
  const router = useRouter();
  const initialCat = params.get('category') || 'founder-tech';

  const [pricing, setPricing] = useState([]);
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);
  const [form, setForm] = useState({
    category: initialCat, name: '', email: '', location: '',
    linkedin: '', github: '', pitch: '', stage: 'Pre-seed', deckUrl: '',
  });

  useEffect(() => {
    fetch('/api/pricing').then(r => r.json()).then(d => setPricing(d.pricing || [])).catch(()=>{});
  }, []);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const catObj = pricing.find(p => p.categoryId === form.category);
  const priceLabel = priceOf(catObj);

  const submit = async () => {
    if (!form.name || !form.email) { toast.error('Name and email are required'); return; }
    if (catObj?.inviteOnly) { toast.error('This category is invite-only. Please contact the team.'); return; }
    setSubmitting(true);
    try {
      const r = await fetch('/api/applications', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, categoryId: form.category, category: catObj?.name || form.category }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Failed');
      setDone(data);
    } catch (e) {
      toast.error(e.message || 'Something went wrong');
    } finally { setSubmitting(false); }
  };

  return (
    <div className="min-h-screen">
      <SiteNav />
      <PageHero
        eyebrow="Apply · Takes ~2 minutes"
        title={<>Apply to <span className="font-serif italic text-gradient">FounderMatch.</span></>}
        subtitle="Pick your category, share a short profile, tell us what you're building. Screened admission only."
      />

      <section className="pb-24">
        <div className="container max-w-3xl">
          {done ? (
            <Card className="p-10 glass-strong text-center">
              <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200 }}
                className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-primary via-fuchsia-500 to-blue-500 grid place-items-center shadow-2xl shadow-primary/40 mb-6">
                <Check className="w-8 h-8 text-white" />
              </motion.div>
              <h2 className="text-2xl font-semibold tracking-tight">Application received</h2>
              <p className="mt-2 text-muted-foreground text-sm">We'll get back within 48 hours. Save your code below — it's how we identify you.</p>
              <div className="mt-6 max-w-xs mx-auto p-4 rounded-xl glass">
                <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Application code</div>
                <div className="text-2xl font-mono mt-1 flex items-center justify-center gap-2">
                  {done.applicationCode}
                  <button onClick={() => { navigator.clipboard.writeText(done.applicationCode); toast.success('Copied'); }} className="opacity-60 hover:opacity-100"><Copy className="w-4 h-4" /></button>
                </div>
              </div>
              <div className="mt-8 flex justify-center gap-2">
                <Link href="/dashboard"><Button className="rounded-full">Go to dashboard <ArrowRight className="w-3.5 h-3.5 ml-1.5" /></Button></Link>
                <Link href="/"><Button variant="outline" className="rounded-full">Back home</Button></Link>
              </div>
            </Card>
          ) : (
            <Card className="p-8 glass-strong">
              <div className="flex items-center justify-between mb-6">
                <div className="text-xs uppercase tracking-widest text-muted-foreground">Step {step} of 3</div>
                <div className="text-sm font-semibold">{catObj?.name || '—'} · {priceLabel}</div>
              </div>
              <div className="h-1 rounded-full bg-secondary overflow-hidden mb-8">
                <motion.div initial={false} animate={{ width: `${(step/3)*100}%` }} className="h-full bg-gradient-to-r from-primary to-fuchsia-500" />
              </div>

              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">Category</Label>
                    <Select value={form.category} onValueChange={v => set('category', v)}>
                      <SelectTrigger className="mt-2 h-11"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {pricing.map(p => <SelectItem key={p.categoryId} value={p.categoryId}>{p.name} — {priceOf(p)}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    {catObj && <div className="mt-3 p-3 rounded-lg bg-secondary/50 text-sm text-muted-foreground">{catObj.description}</div>}
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs uppercase tracking-wider text-muted-foreground">Full name</Label>
                      <Input value={form.name} onChange={e => set('name', e.target.value)} className="mt-2 h-11" placeholder="Kabir Bishnoi" />
                    </div>
                    <div>
                      <Label className="text-xs uppercase tracking-wider text-muted-foreground">Email</Label>
                      <Input type="email" value={form.email} onChange={e => set('email', e.target.value)} className="mt-2 h-11" placeholder="you@startup.com" />
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">Location</Label>
                    <Input value={form.location} onChange={e => set('location', e.target.value)} className="mt-2 h-11" placeholder="Bengaluru, India" />
                  </div>
                </div>
              )}
              {step === 2 && (
                <div className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs uppercase tracking-wider text-muted-foreground">LinkedIn</Label>
                      <Input value={form.linkedin} onChange={e => set('linkedin', e.target.value)} className="mt-2 h-11" placeholder="linkedin.com/in/..." />
                    </div>
                    <div>
                      <Label className="text-xs uppercase tracking-wider text-muted-foreground">GitHub / Portfolio</Label>
                      <Input value={form.github} onChange={e => set('github', e.target.value)} className="mt-2 h-11" placeholder="github.com/..." />
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">Stage</Label>
                    <Select value={form.stage} onValueChange={v => set('stage', v)}>
                      <SelectTrigger className="mt-2 h-11"><SelectValue /></SelectTrigger>
                      <SelectContent>{['Idea','Pre-seed','Seed','Post-seed','Series A'].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">Pitch deck link (optional)</Label>
                    <Input value={form.deckUrl} onChange={e => set('deckUrl', e.target.value)} className="mt-2 h-11" placeholder="drive.google.com/..." />
                  </div>
                </div>
              )}
              {step === 3 && (
                <div className="space-y-4">
                  <div>
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">What are you building / what edge do you bring?</Label>
                    <Textarea value={form.pitch} onChange={e => set('pitch', e.target.value)} rows={7} className="mt-2 resize-none"
                      placeholder="A short paragraph. What are you building, who is it for, and why are you the right person?" />
                  </div>
                  <div className="p-4 rounded-lg glass text-sm">
                    <div className="font-medium mb-1">You&apos;re applying as</div>
                    <div className="text-muted-foreground">{catObj?.name} · <span className="text-foreground">{priceLabel}</span></div>
                    <div className="text-xs text-muted-foreground mt-2">Payment happens after your application is approved. Refunded fully if rejected.</div>
                  </div>
                </div>
              )}

              <div className="mt-8 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="w-3.5 h-3.5" /> Your info is only shared with the review panel.</div>
                <div className="flex gap-2">
                  {step > 1 && <Button variant="outline" onClick={() => setStep(s => s - 1)} className="rounded-full">Back</Button>}
                  {step < 3 ? (
                    <Button onClick={() => setStep(s => s + 1)} className="rounded-full px-6">Continue <ArrowRight className="w-4 h-4 ml-2" /></Button>
                  ) : (
                    <Button onClick={submit} disabled={submitting} className="rounded-full px-6 shadow-lg shadow-primary/20">
                      {submitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin"/>Submitting</> : <>Submit application <Check className="w-4 h-4 ml-2" /></>}
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          )}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

export default function ApplyPage() {
  return <Suspense fallback={<div className="min-h-screen grid place-items-center text-muted-foreground text-sm">Loading...</div>}><ApplyInner /></Suspense>;
}
