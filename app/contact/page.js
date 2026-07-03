'use client';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { SiteNav, SiteFooter, PageHero } from '@/components/site-chrome';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Mail, MessageSquare, Building2, Users, Loader2, Check, MapPin, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

function ContactInner() {
  const params = useSearchParams();
  const initial = params.get('topic') || 'general';
  const [topic, setTopic] = useState(initial);
  const [form, setForm] = useState({ name: '', email: '', company: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) { toast.error('Name, email and message are required'); return; }
    setSubmitting(true);
    try {
      // Contact submissions land in the waitlist collection (repurposed) with source=contact.<topic>
      const r = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, source: `contact.${topic}` }),
      });
      if (!r.ok) throw new Error('failed');
      setDone(true);
    } catch (err) {
      toast.error('Could not send. Try emailing hello@desertalab.com');
    } finally { setSubmitting(false); }
  };

  return (
    <div className="min-h-screen">
      <SiteNav />
      <PageHero
        eyebrow="Contact"
        title={<>Say hi. <span className="font-serif italic text-gradient">We reply within a day.</span></>}
        subtitle="Whether it’s a sponsor conversation, an investor invite request, or a partnership pitch — we’re listening."
      />

      <section className="pb-24">
        <div className="container grid lg:grid-cols-3 gap-8">
          <div className="space-y-4">
            {[
              { icon: Mail,        t: 'Email',      d: 'hello@desertalab.com', href: 'mailto:hello@desertalab.com' },
              { icon: MessageSquare,t: 'Support',    d: 'support@foundermatch.in', href: 'mailto:support@foundermatch.in' },
              { icon: Building2,   t: 'Sponsorships',d: 'sponsors@desertalab.com', href: 'mailto:sponsors@desertalab.com' },
              { icon: Users,       t: 'Investor invites',d: 'invest@desertalab.com', href: 'mailto:invest@desertalab.com' },
              { icon: MapPin,      t: 'HQ',         d: 'Deserta Lab, Bengaluru, IN' },
            ].map((c, i) => (
              <a key={i} href={c.href} className="block">
                <Card className="p-4 glass hover:-translate-y-0.5 transition-transform">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary/20 to-fuchsia-500/20 grid place-items-center shrink-0"><c.icon className="w-4 h-4 text-primary" /></div>
                    <div>
                      <div className="text-xs uppercase tracking-widest text-muted-foreground">{c.t}</div>
                      <div className="font-medium text-sm mt-0.5">{c.d}</div>
                    </div>
                  </div>
                </Card>
              </a>
            ))}
          </div>

          <div className="lg:col-span-2">
            <Card className="p-8 glass-strong">
              {done ? (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-8 text-center">
                  <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-primary via-fuchsia-500 to-blue-500 grid place-items-center shadow-2xl shadow-primary/40 mb-4">
                    <Check className="w-7 h-7 text-white" />
                  </div>
                  <div className="text-xl font-semibold">Thanks — got it.</div>
                  <div className="text-sm text-muted-foreground mt-2">We’ll get back within one business day.</div>
                </motion.div>
              ) : (
                <form onSubmit={submit} className="space-y-4">
                  <div>
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">I’m reaching out about</Label>
                    <Select value={topic} onValueChange={setTopic}>
                      <SelectTrigger className="mt-2 h-11"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="general">General question</SelectItem>
                        <SelectItem value="sponsor">Sponsorship</SelectItem>
                        <SelectItem value="investor">Investor invite</SelectItem>
                        <SelectItem value="press">Press</SelectItem>
                        <SelectItem value="partnership">Partnership</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs uppercase tracking-wider text-muted-foreground">Name</Label>
                      <Input value={form.name} onChange={e => setForm(f=>({...f, name: e.target.value}))} className="mt-2 h-11" />
                    </div>
                    <div>
                      <Label className="text-xs uppercase tracking-wider text-muted-foreground">Email</Label>
                      <Input type="email" value={form.email} onChange={e => setForm(f=>({...f, email: e.target.value}))} className="mt-2 h-11" />
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">Company (optional)</Label>
                    <Input value={form.company} onChange={e => setForm(f=>({...f, company: e.target.value}))} className="mt-2 h-11" />
                  </div>
                  <div>
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">Message</Label>
                    <Textarea rows={6} value={form.message} onChange={e => setForm(f=>({...f, message: e.target.value}))} className="mt-2 resize-none" />
                  </div>
                  <Button type="submit" disabled={submitting} className="w-full h-12 rounded-xl shadow-lg shadow-primary/20">
                    {submitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin"/>Sending</> : <>Send message <ArrowRight className="w-4 h-4 ml-2" /></>}
                  </Button>
                </form>
              )}
            </Card>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

export default function ContactPage() {
  return <Suspense fallback={<div className="min-h-screen grid place-items-center text-muted-foreground text-sm">Loading…</div>}><ContactInner /></Suspense>;
}
