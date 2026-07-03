'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useTheme } from 'next-themes';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight, Sparkles, Sun, Moon, Check, Zap, Users, Rocket,
  QrCode, Brain, Coffee, Presentation, ShieldCheck, Star, Github,
  Linkedin, Twitter, Loader2, MapPin, ChevronDown, Building2, GraduationCap,
  Wallet, HeartHandshake, Palette, Code2, Briefcase, TrendingUp, Trophy
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { toast } from 'sonner';

const HERO_IMG = 'https://images.pexels.com/photos/7130491/pexels-photo-7130491.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940';
const AI_IMG = 'https://images.unsplash.com/photo-1663630487197-8fc4cff14bd2';
const PORTRAIT_1 = 'https://images.pexels.com/photos/27086922/pexels-photo-27086922.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940';
const PORTRAIT_2 = 'https://images.unsplash.com/photo-1507679799987-c73779587ccf';

const CATEGORIES = [
  { id: 'founder-tech', name: 'Founder Pass — Looking for Technical Co-founder', tier: 'Highest', price: '₹2,999', desc: 'For domain founders seeking a CTO / founding engineer.', icon: Rocket, popular: true },
  { id: 'founder-biz',  name: 'Founder Pass — Looking for Business/Product Co-founder', tier: 'High', price: '₹2,499', desc: 'For technical founders seeking a CEO / growth partner.', icon: TrendingUp },
  { id: 'tech-cofounder', name: 'Technical Co-founder Pass', tier: 'Low', price: '₹999', desc: 'Engineers open to joining ambitious 0→1 teams.', icon: Code2 },
  { id: 'design-cofounder', name: 'Product & Design Co-founder Pass', tier: 'Low', price: '₹999', desc: 'Product-minded designers ready to shape a brand from scratch.', icon: Palette },
  { id: 'student', name: 'Student Founder Pass', tier: 'Discounted', price: '₹499', desc: 'Verified student builders with a working prototype.', icon: GraduationCap },
  { id: 'community', name: 'Community Pass', tier: 'Entry', price: '₹299', desc: 'Curious operators, angels-in-training, ecosystem folks.', icon: HeartHandshake },
  { id: 'investor', name: 'Investor Pass', tier: 'Invite Only', price: 'By invite', desc: 'Angels, syndicate leads, and micro-VCs. Screened admission.', icon: Wallet },
  { id: 'sponsor', name: 'Sponsor', tier: 'Custom', price: 'Bronze → Title', desc: 'Put your brand in front of India\'s next Series-A cohort.', icon: Trophy },
];

const ROLE_OPTIONS = [
  'Founder (Technical Co-founder Needed)',
  'Founder (Business Co-founder Needed)',
  'Technical Co-founder',
  'Product/Design Co-founder',
  'Student Founder',
  'Community Pass',
  'Investor Pass',
];

const FEATURES = [
  { icon: Brain, title: 'AI Matching Engine', body: 'Compatibility scored on skills, domain, vision, commitment, location, stack, and availability — before you even shake hands.' },
  { icon: Presentation, title: '10-min Pitch + 5-min Q&A', body: 'Every approved founder pitches on stage. Sharp, structured, high-signal — no elevator small talk.' },
  { icon: Coffee, title: 'Curated Coffee Networking', body: 'AI recommends the 5 people you *must* meet at each event. Warm intros, not cold DMs.' },
  { icon: QrCode, title: 'QR Tickets & Check-in', body: 'Screening → payment → QR ticket → attendance. Zero-friction, invite-only feel.' },
];

const WORKFLOW = [
  { n: '01', t: 'Apply', d: 'Pick your category and share your context.' },
  { n: '02', t: 'Screen', d: 'Documents, interview, and admin review.' },
  { n: '03', t: 'Pay & Confirm', d: 'Pay category fee, receive QR ticket.' },
  { n: '04', t: 'Pitch & Match', d: 'Pitch on stage, meet AI-recommended founders.' },
  { n: '05', t: 'Follow Up', d: 'Track match requests and conversations in your dashboard.' },
];

const FAQS = [
  { q: 'How is FounderMatch different from a networking meetup?', a: 'Every attendee is screened, every founder pitches on stage, and every conversation is pre-suggested by our AI matcher. It\'s structured, high-signal, and invite-only.' },
  { q: 'Is the application fee refundable if rejected?', a: 'Yes — if your application is rejected during screening, the full fee is refunded within 5 business days. Approved but can\'t attend? We roll it to the next event.' },
  { q: 'Who reviews applications?', a: 'The Deserta Lab team plus a rotating panel of past FounderMatch alumni who\'ve raised or shipped.' },
  { q: 'What do I need to bring?', a: 'Founders: a 10-slide pitch deck. Technical / design co-founders: resume, GitHub, or portfolio. That\'s it.' },
  { q: 'Which cities do you run events in?', a: 'Currently Bengaluru, Delhi NCR, and Mumbai. Expanding to Bangalore, Hyderabad, and Singapore in 2025.' },
];

function useCountUp(target, dur = 1400, start = false) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!start) return;
    let raf; const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      setV(Math.floor(p * target));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, dur, start]);
  return v;
}

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="w-9 h-9" />;
  return (
    <button
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      className="w-9 h-9 rounded-full glass flex items-center justify-center hover:scale-105 transition-transform"
      aria-label="Toggle theme"
    >
      {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
}

function Nav({ onApply }) {
  const [scrolled, setScrolled] = useState(false);
  const [user, setUser] = useState(null);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on(); window.addEventListener('scroll', on);
    fetch('/api/auth/me').then(r => r.ok ? r.json() : null).then(u => u && !u.error && setUser(u)).catch(()=>{});
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <div className={`fixed top-0 inset-x-0 z-50 transition-all ${scrolled ? 'py-2' : 'py-4'}`}>
      <div className="container">
        <div className={`flex items-center justify-between rounded-full px-4 py-2.5 transition-all ${scrolled ? 'glass-strong shadow-lg shadow-black/5' : ''}`}>
          <a href="#top" className="flex items-center gap-2 group">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary via-fuchsia-500 to-blue-500 grid place-items-center shadow-lg shadow-primary/30">
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-semibold tracking-tight">FounderMatch</span>
            <span className="hidden sm:inline text-[10px] text-muted-foreground uppercase tracking-widest ml-1 border-l hairline pl-2">Deserta Lab</span>
          </a>
          <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#matcher" className="hover:text-foreground transition-colors">AI Matcher</a>
            <a href="#how" className="hover:text-foreground transition-colors">How it works</a>
            <a href="#categories" className="hover:text-foreground transition-colors">Categories</a>
            <a href="#events" className="hover:text-foreground transition-colors">Events</a>
            <a href="#faq" className="hover:text-foreground transition-colors">FAQ</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <a href="/dashboard" className="flex items-center gap-2 rounded-full glass px-2 py-1 hover:bg-card/70 transition-colors">
                {user.picture ? <img src={user.picture} className="w-7 h-7 rounded-full" alt={user.name} /> : <div className="w-7 h-7 rounded-full bg-secondary" />}
                <span className="hidden sm:inline text-sm pr-1">Dashboard</span>
              </a>
            ) : (
              <a href="/login" className="hidden sm:inline text-sm text-muted-foreground hover:text-foreground px-3">Sign in</a>
            )}
            <Button size="sm" onClick={onApply} className="rounded-full h-9 px-4 shadow-lg shadow-primary/20">
              Apply <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Hero({ onApply, onDemo }) {
  return (
    <section id="top" className="relative pt-40 pb-24 overflow-hidden grain">
      <div className="absolute inset-0 gradient-mesh pointer-events-none" />
      <div
        className="absolute inset-0 opacity-40 dark:opacity-30 mix-blend-overlay pointer-events-none"
        style={{ backgroundImage: `url(${HERO_IMG})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/50 to-background pointer-events-none" />
      <div className="container relative">
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
          className="flex justify-center mb-6"
        >
          <div className="glass rounded-full px-3 py-1 text-xs text-muted-foreground flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Applications open · FM · Bengaluru — Aug 2025
          </div>
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.05 }}
          className="text-center mx-auto max-w-4xl text-[44px] sm:text-6xl lg:text-7xl leading-[1.03] tracking-tight font-semibold"
        >
          <span className="font-serif italic text-gradient">Pitch.</span>{' '}
          <span className="font-serif italic text-gradient">Match.</span>{' '}
          <span className="font-serif italic text-gradient">Build.</span>
          <br />
          <span className="text-foreground">Find your co-founder<br className="hidden sm:block" /> before you find your investor.</span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-6 max-w-2xl mx-auto text-center text-muted-foreground text-lg leading-relaxed"
        >
          FounderMatch pairs technical co-founders, business co-founders, designers, and early team members through AI-powered matching — and brings them together at invite-only, curated founder events.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3"
        >
          <Button size="lg" onClick={onApply} className="rounded-full h-12 px-6 text-sm shadow-xl shadow-primary/25">
            Apply for the next event <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
          <Button size="lg" variant="outline" onClick={onDemo} className="rounded-full h-12 px-6 text-sm glass hover:bg-card/70">
            <Sparkles className="w-4 h-4 mr-2" /> Try the AI matcher
          </Button>
        </motion.div>

        {/* Stats */}
        <Stats />
      </div>
    </section>
  );
}

function Stats() {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setInView(true), { threshold: 0.3 });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  const a = useCountUp(1240, 1500, inView);
  const b = useCountUp(87, 1500, inView);
  const c = useCountUp(46, 1500, inView);
  const d = useCountUp(12, 1500, inView);
  return (
    <div ref={ref} className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl mx-auto">
      {[
        { k: `${a}+`, v: 'Founders applied' },
        { k: `${b}%`, v: 'Match satisfaction' },
        { k: `${c}`,  v: 'Co-founder duos formed' },
        { k: `${d}`,  v: 'Cities on the map' },
      ].map((s, i) => (
        <motion.div key={i}
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.08 }}
          className="glass rounded-2xl p-4 text-center">
          <div className="text-2xl sm:text-3xl font-semibold tracking-tight">{s.k}</div>
          <div className="text-xs text-muted-foreground mt-1">{s.v}</div>
        </motion.div>
      ))}
    </div>
  );
}

function LogoRow() {
  const logos = ['Y Combinator', 'Sequoia', 'Antler', 'Peak XV', 'Lightspeed', 'Accel', 'Blume', 'Nexus', 'Kalaari'];
  const list = [...logos, ...logos];
  return (
    <section className="py-12 border-y hairline overflow-hidden">
      <div className="container mb-6 text-center text-xs uppercase tracking-widest text-muted-foreground">
        Alumni founders backed by
      </div>
      <div className="relative overflow-hidden">
        <div className="flex gap-14 whitespace-nowrap marquee w-max">
          {list.map((l, i) => (
            <span key={i} className="text-xl sm:text-2xl font-serif italic text-muted-foreground/70">{l}</span>
          ))}
        </div>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section className="py-24">
      <div className="container">
        <div className="max-w-2xl">
          <Badge variant="secondary" className="rounded-full mb-4">The Product</Badge>
          <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.05]">
            Not another meetup. <span className="text-muted-foreground">A structured, AI-guided path to your co-founder.</span>
          </h2>
        </div>
        <div className="mt-14 grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map((f, i) => (
            <motion.div key={i}
              initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07 }}>
              <Card className="p-6 h-full glass hover:-translate-y-1 transition-transform group">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-fuchsia-500/20 grid place-items-center border hairline mb-4 group-hover:scale-110 transition-transform">
                  <f.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.body}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function AIMatchDemo({ demoRef }) {
  const [role, setRole] = useState('Founder (Technical Co-founder Needed)');
  const [ctx, setCtx] = useState('Building an AI voice agent for healthcare clinics in India. I have strong distribution and clinical partnerships. Need a senior engineer to lead LLM infra and audio pipelines.');
  const [loc, setLoc] = useState('Bengaluru, India');
  const [stage, setStage] = useState('Pre-seed');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const run = async () => {
    if (!ctx.trim()) { toast.error('Add a short context so the AI can match you well.'); return; }
    setLoading(true); setResult(null);
    try {
      const r = await fetch('/api/ai/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, context: ctx, location: loc, stage }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Failed');
      setResult(data);
    } catch (e) {
      toast.error(e.message || 'Something went wrong');
    } finally { setLoading(false); }
  };

  return (
    <section id="matcher" ref={demoRef} className="py-24 relative">
      <div className="absolute inset-0 pointer-events-none opacity-70">
        <div className="absolute top-20 -left-20 w-96 h-96 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute bottom-20 -right-20 w-96 h-96 rounded-full bg-fuchsia-500/20 blur-3xl" />
      </div>
      <div className="container relative">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <Badge variant="secondary" className="rounded-full mb-4">
            <Sparkles className="w-3 h-3 mr-1.5" /> The Aha Moment · Live AI
          </Badge>
          <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.05]">
            See who you'd meet at the <span className="font-serif italic text-gradient">next event.</span>
          </h2>
          <p className="mt-4 text-muted-foreground">
            Tell us who you are and what you're building. Our matcher will name 3 people you should talk to — with reasons.
          </p>
        </div>

        <Card className="glass-strong p-6 sm:p-8 rounded-2xl max-w-5xl mx-auto">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">I'm applying as</Label>
                <Select value={role} onValueChange={setRole}>
                  <SelectTrigger className="mt-2 h-11"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ROLE_OPTIONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground">Location</Label>
                  <Input value={loc} onChange={e => setLoc(e.target.value)} className="mt-2 h-11" />
                </div>
                <div>
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground">Stage</Label>
                  <Select value={stage} onValueChange={setStage}>
                    <SelectTrigger className="mt-2 h-11"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {['Idea', 'Pre-seed', 'Seed', 'Post-seed', 'Series A'].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">What are you building / your edge</Label>
                <Textarea value={ctx} onChange={e => setCtx(e.target.value)} rows={6} className="mt-2 resize-none" />
              </div>
              <Button onClick={run} disabled={loading} className="w-full h-12 rounded-xl shadow-lg shadow-primary/20">
                {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Finding your matches...</> : <><Sparkles className="w-4 h-4 mr-2" /> Find my 3 best matches</>}
              </Button>
            </div>

            <div className="min-h-[420px]">
              {!result && !loading && (
                <div className="h-full rounded-xl border hairline border-dashed flex flex-col items-center justify-center text-center p-8">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/20 to-fuchsia-500/20 grid place-items-center mb-4">
                    <Brain className="w-6 h-6 text-primary" />
                  </div>
                  <p className="text-sm text-muted-foreground max-w-xs">Your 3 AI-recommended matches will appear here in a few seconds.</p>
                </div>
              )}
              {loading && (
                <div className="space-y-3">
                  {[0,1,2].map(i => (
                    <div key={i} className="rounded-xl border hairline p-4 overflow-hidden">
                      <div className="h-4 w-1/3 rounded shimmer mb-3" />
                      <div className="h-3 w-2/3 rounded shimmer mb-2" />
                      <div className="h-3 w-1/2 rounded shimmer" />
                    </div>
                  ))}
                </div>
              )}
              <AnimatePresence>
                {result?.matches && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                    {result.matches.map((m, i) => (
                      <motion.div key={i}
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                        <Card className="p-4 hover:border-primary/40 transition-colors">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary via-fuchsia-500 to-blue-500 grid place-items-center text-white font-semibold shrink-0">
                                {m.name?.split(' ').map(x=>x[0]).slice(0,2).join('')}
                              </div>
                              <div className="min-w-0">
                                <div className="font-semibold truncate">{m.name}</div>
                                <div className="text-xs text-muted-foreground truncate">{m.role}</div>
                                <div className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                                  <MapPin className="w-3 h-3" /> {m.location}
                                </div>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-lg font-semibold text-gradient">{m.compatibility}%</div>
                              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">match</div>
                            </div>
                          </div>
                          <p className="text-xs mt-3 text-foreground/80 leading-relaxed">{m.whyMatch}</p>
                          {m.signal && (
                            <div className="mt-2 text-[11px] text-muted-foreground italic border-l-2 border-primary/40 pl-2">{m.signal}</div>
                          )}
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {(m.tags || []).map((t, ti) => (
                              <span key={ti} className="text-[10px] px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">{t}</span>
                            ))}
                          </div>
                        </Card>
                      </motion.div>
                    ))}
                    {result.summary && (
                      <div className="text-xs text-muted-foreground italic text-center pt-2">
                        {result.summary}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
          <div className="mt-6 pt-6 border-t hairline flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center gap-2"><ShieldCheck className="w-3.5 h-3.5" /> These are AI-suggested profiles. Real matches come after your application is approved.</div>
            <div className="hidden sm:block">Powered by FounderMatch AI · gpt-4o</div>
          </div>
        </Card>
      </div>
    </section>
  );
}

function Workflow() {
  return (
    <section id="how" className="py-24 border-t hairline">
      <div className="container">
        <div className="max-w-2xl mb-14">
          <Badge variant="secondary" className="rounded-full mb-4">How it works</Badge>
          <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.05]">
            From application to co-founder <span className="text-muted-foreground">— in five focused steps.</span>
          </h2>
        </div>
        <div className="grid md:grid-cols-5 gap-4">
          {WORKFLOW.map((s, i) => (
            <motion.div key={i}
              initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}
              className="relative">
              <Card className="p-5 h-full glass">
                <div className="text-xs font-mono text-primary mb-3">{s.n}</div>
                <div className="font-semibold mb-1.5">{s.t}</div>
                <div className="text-sm text-muted-foreground">{s.d}</div>
              </Card>
              {i < WORKFLOW.length - 1 && (
                <div className="hidden md:block absolute top-1/2 -right-2 w-4 h-px bg-border" />
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Categories({ onApply }) {
  return (
    <section id="categories" className="py-24">
      <div className="container">
        <div className="max-w-2xl mb-12">
          <Badge variant="secondary" className="rounded-full mb-4">Categories & Pricing</Badge>
          <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.05]">
            Priced by intent. <span className="text-muted-foreground">Founders pay to be found, builders pay to be seen.</span>
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {CATEGORIES.map((c, i) => (
            <motion.div key={c.id}
              initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.04 }}>
              <Card className={`p-5 h-full glass relative overflow-hidden group hover:-translate-y-1 transition-transform ${c.popular ? 'ring-1 ring-primary/50' : ''}`}>
                {c.popular && (
                  <div className="absolute top-3 right-3 text-[10px] px-2 py-0.5 rounded-full bg-primary text-primary-foreground uppercase tracking-wider">Popular</div>
                )}
                <c.icon className="w-5 h-5 text-primary mb-4" />
                <div className="text-xs text-muted-foreground uppercase tracking-wider">{c.tier}</div>
                <div className="font-semibold mt-1 leading-tight">{c.name}</div>
                <div className="text-2xl font-semibold mt-3 tracking-tight">{c.price}</div>
                <div className="text-sm text-muted-foreground mt-2 leading-relaxed">{c.desc}</div>
                <button onClick={onApply} className="mt-5 text-xs font-medium text-primary hover:underline inline-flex items-center gap-1">
                  Apply as this <ArrowRight className="w-3 h-3" />
                </button>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function EventCard({ onApply }) {
  return (
    <section id="events" className="py-24 border-t hairline">
      <div className="container grid lg:grid-cols-2 gap-10 items-center">
        <div>
          <Badge variant="secondary" className="rounded-full mb-4">Upcoming Event</Badge>
          <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.05]">
            FounderMatch <span className="font-serif italic text-gradient">Bengaluru</span>
          </h2>
          <p className="mt-4 text-muted-foreground text-lg">
            60 hand-picked founders. 20 stage pitches. 4 hours of AI-guided coffee networking. One invite-only afterparty.
          </p>
          <div className="mt-6 grid grid-cols-2 gap-3 max-w-md">
            {[
              { k: 'Date', v: 'Aug 23, 2025' },
              { k: 'City', v: 'Bengaluru, IN' },
              { k: 'Seats', v: '60 · Invite only' },
              { k: 'Format', v: 'Pitch + Coffee' },
            ].map((s, i) => (
              <div key={i} className="glass rounded-xl p-3">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.k}</div>
                <div className="font-medium mt-0.5">{s.v}</div>
              </div>
            ))}
          </div>
          <div className="mt-8 flex gap-3">
            <Button onClick={onApply} size="lg" className="rounded-full h-12 px-6 shadow-lg shadow-primary/20">
              Apply now <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
            <Button variant="outline" size="lg" className="rounded-full h-12 px-6 glass">See past events</Button>
          </div>
        </div>
        <div className="relative">
          <div className="absolute -inset-6 bg-gradient-to-br from-primary/20 via-fuchsia-500/10 to-blue-500/20 rounded-3xl blur-2xl" />
          <div className="relative rounded-3xl overflow-hidden glass-strong">
            <img src={AI_IMG} alt="Founder event" className="w-full h-[420px] object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6">
              <div className="flex items-center gap-2 text-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-emerald-400">42 applications this week</span>
              </div>
              <div className="mt-2 font-serif italic text-2xl">"The most efficient way to find a co-founder in India."</div>
              <div className="text-sm text-muted-foreground mt-1">— Alumni founder, cohort 03</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Testimonials() {
  const items = [
    { name: 'Nikhita Rao', role: 'Founder, Ledgerly (Fintech · Pre-seed)', img: PORTRAIT_1, quote: 'I walked in as a solo domain-expert and walked out with a CTO who\'d shipped payments infra at Razorpay. FounderMatch is the only place I\'ve seen this work.' },
    { name: 'Arjun Menon', role: 'Ex-Stripe Eng · Co-founder, Voxel', img: PORTRAIT_2, quote: 'The AI recommendations were unnervingly accurate. Three of the five people it suggested became long-term collaborators.' },
  ];
  return (
    <section className="py-24">
      <div className="container">
        <div className="max-w-2xl mb-12">
          <Badge variant="secondary" className="rounded-full mb-4"><Star className="w-3 h-3 mr-1.5 fill-current" /> Testimonials</Badge>
          <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.05]">
            Alumni who found their <span className="font-serif italic text-gradient">match.</span>
          </h2>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          {items.map((t, i) => (
            <Card key={i} className="p-6 glass">
              <div className="text-lg font-serif italic leading-relaxed">"{t.quote}"</div>
              <div className="mt-6 flex items-center gap-3 pt-6 border-t hairline">
                <img src={t.img} alt={t.name} className="w-11 h-11 rounded-full object-cover" />
                <div>
                  <div className="font-semibold text-sm">{t.name}</div>
                  <div className="text-xs text-muted-foreground">{t.role}</div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

function FAQ() {
  return (
    <section id="faq" className="py-24 border-t hairline">
      <div className="container grid lg:grid-cols-3 gap-12">
        <div>
          <Badge variant="secondary" className="rounded-full mb-4">FAQ</Badge>
          <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.05]">
            Questions <span className="text-muted-foreground">founders ask.</span>
          </h2>
          <p className="text-sm text-muted-foreground mt-4">Can't find your answer? Email <a className="underline underline-offset-4" href="mailto:hello@desertalab.com">hello@desertalab.com</a></p>
        </div>
        <div className="lg:col-span-2">
          <Accordion type="single" collapsible className="w-full">
            {FAQS.map((f, i) => (
              <AccordionItem key={i} value={`i${i}`} className="border-b hairline">
                <AccordionTrigger className="text-left hover:no-underline">
                  <span className="font-medium">{f.q}</span>
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}

function CTA({ onApply }) {
  return (
    <section className="py-24">
      <div className="container">
        <div className="relative rounded-3xl overflow-hidden p-10 sm:p-16 grain">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/30 via-fuchsia-500/20 to-blue-500/20" />
          <div className="absolute inset-0 gradient-mesh opacity-70" />
          <div className="relative text-center max-w-2xl mx-auto">
            <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.05]">
              Your co-founder is <span className="font-serif italic text-gradient">already applying.</span>
            </h2>
            <p className="mt-4 text-muted-foreground">
              Applications for the Bengaluru event close in 14 days. 60 seats. Screened admission.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button onClick={onApply} size="lg" className="rounded-full h-12 px-6 shadow-xl shadow-primary/25">
                Start your application <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <a href="#matcher" className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-4">Or try the AI matcher first</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t hairline pt-16 pb-10">
      <div className="container">
        <div className="grid md:grid-cols-4 gap-10">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary via-fuchsia-500 to-blue-500 grid place-items-center shadow-lg shadow-primary/30">
                <Sparkles className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="font-semibold">FounderMatch</span>
            </div>
            <p className="mt-4 text-sm text-muted-foreground max-w-sm leading-relaxed">
              FounderMatch — A <span className="text-foreground font-medium">Deserta Lab</span> Company.
              Pitch. Match. Build. Screened founder events across India.
            </p>
            <div className="mt-6 text-xs text-muted-foreground">
              <div className="uppercase tracking-widest text-[10px] mb-2">Founding team</div>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <span><span className="text-foreground">Kabir Bishnoi</span> — Founder</span>
                <span><span className="text-foreground">Suman Bishnoi</span> — Co-Founder</span>
                <span><span className="text-foreground">Ananya Bishnoi</span> — Co-Founder</span>
              </div>
            </div>
          </div>
          <div>
            <div className="uppercase tracking-widest text-[10px] text-muted-foreground mb-3">Product</div>
            <ul className="space-y-2 text-sm">
              <li><a href="#matcher" className="hover:text-primary">AI Matcher</a></li>
              <li><a href="#how" className="hover:text-primary">How it works</a></li>
              <li><a href="#categories" className="hover:text-primary">Pricing</a></li>
              <li><a href="#events" className="hover:text-primary">Events</a></li>
            </ul>
          </div>
          <div>
            <div className="uppercase tracking-widest text-[10px] text-muted-foreground mb-3">Company</div>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="hover:text-primary">About Deserta Lab</a></li>
              <li><a href="#faq" className="hover:text-primary">FAQ</a></li>
              <li><a href="mailto:hello@desertalab.com" className="hover:text-primary">Contact</a></li>
              <li><a href="#" className="hover:text-primary">Sponsors</a></li>
            </ul>
          </div>
        </div>
        <div className="mt-12 pt-6 border-t hairline flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <div>© 2025 Deserta Lab. All rights reserved.</div>
          <div className="flex items-center gap-4">
            <a href="#" aria-label="Twitter"><Twitter className="w-4 h-4 hover:text-primary" /></a>
            <a href="#" aria-label="LinkedIn"><Linkedin className="w-4 h-4 hover:text-primary" /></a>
            <a href="#" aria-label="GitHub"><Github className="w-4 h-4 hover:text-primary" /></a>
          </div>
        </div>
      </div>
    </footer>
  );
}

function ApplyDialog({ open, onOpenChange, defaultCategory }) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    category: defaultCategory || 'founder-tech',
    name: '', email: '', location: '',
    linkedin: '', github: '', pitch: '', stage: 'Pre-seed', deckUrl: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);

  useEffect(() => {
    if (defaultCategory) setForm(f => ({ ...f, category: defaultCategory }));
  }, [defaultCategory]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const catObj = CATEGORIES.find(c => c.id === form.category);

  const submit = async () => {
    if (!form.name || !form.email) { toast.error('Name and email are required'); return; }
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

  const reset = () => { setStep(1); setDone(null); setForm({ category: 'founder-tech', name:'', email:'', location:'', linkedin:'', github:'', pitch:'', stage:'Pre-seed', deckUrl:'' }); };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setTimeout(reset, 300); }}>
      <DialogContent className="sm:max-w-2xl glass-strong">
        {!done ? (
          <>
            <DialogHeader>
              <DialogTitle className="text-2xl font-semibold tracking-tight">Apply to FounderMatch</DialogTitle>
              <DialogDescription>Step {step} of 3 — Takes ~2 minutes.</DialogDescription>
            </DialogHeader>
            <div className="mt-2">
              <div className="h-1 rounded-full bg-secondary overflow-hidden">
                <motion.div initial={false} animate={{ width: `${(step/3)*100}%` }} className="h-full bg-gradient-to-r from-primary to-fuchsia-500" />
              </div>
            </div>
            <div className="mt-6 min-h-[320px]">
              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">Category</Label>
                    <Select value={form.category} onValueChange={v => set('category', v)}>
                      <SelectTrigger className="mt-2 h-11"><SelectValue /></SelectTrigger>
                      <SelectContent>{CATEGORIES.map(c => <SelectItem key={c.id} value={c.id}>{c.name} — {c.price}</SelectItem>)}</SelectContent>
                    </Select>
                    {catObj && (
                      <div className="mt-3 p-3 rounded-lg bg-secondary/50 text-sm text-muted-foreground">{catObj.desc}</div>
                    )}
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
                      placeholder="A short paragraph. What are you building, who is it for, and why are you the right person? If you're a co-founder candidate — what's your edge?" />
                  </div>
                  <div className="p-4 rounded-lg glass text-sm">
                    <div className="font-medium mb-1">You're applying as</div>
                    <div className="text-muted-foreground">{catObj?.name} · <span className="text-foreground">{catObj?.price}</span></div>
                    <div className="text-xs text-muted-foreground mt-2">Payment happens after your application is approved. Refunded fully if rejected.</div>
                  </div>
                </div>
              )}
            </div>
            <DialogFooter className="flex sm:justify-between gap-2">
              <div className="flex gap-2">
                {step > 1 && <Button variant="outline" onClick={() => setStep(s => s - 1)}>Back</Button>}
              </div>
              <div>
                {step < 3 ? (
                  <Button onClick={() => setStep(s => s + 1)} className="rounded-full px-6">Continue <ArrowRight className="w-4 h-4 ml-2" /></Button>
                ) : (
                  <Button onClick={submit} disabled={submitting} className="rounded-full px-6 shadow-lg shadow-primary/20">
                    {submitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin"/>Submitting</> : <>Submit application <Check className="w-4 h-4 ml-2" /></>}
                  </Button>
                )}
              </div>
            </DialogFooter>
          </>
        ) : (
          <div className="py-6 text-center">
            <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200 }}
              className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-primary via-fuchsia-500 to-blue-500 grid place-items-center shadow-2xl shadow-primary/40 mb-6">
              <Check className="w-8 h-8 text-white" />
            </motion.div>
            <h3 className="text-2xl font-semibold tracking-tight">Application received</h3>
            <p className="mt-2 text-muted-foreground text-sm">We've queued your application for review. You'll hear from the team within 48 hours.</p>
            <div className="mt-6 p-4 rounded-xl glass text-left max-w-sm mx-auto">
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Application code</div>
              <div className="text-2xl font-mono mt-1">{done.applicationCode}</div>
              <div className="text-xs text-muted-foreground mt-2">Save this. It's how we identify you.</div>
            </div>
            <Button className="mt-8 rounded-full px-6" onClick={() => onOpenChange(false)}>Done</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function App() {
  const [applyOpen, setApplyOpen] = useState(false);
  const [presetCat, setPresetCat] = useState(null);
  const demoRef = useRef(null);
  const openApply = (cat) => { setPresetCat(cat || null); setApplyOpen(true); };
  const scrollDemo = () => demoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <main className="relative min-h-screen">
      <Nav onApply={() => openApply()} />
      <Hero onApply={() => openApply()} onDemo={scrollDemo} />
      <LogoRow />
      <Features />
      <AIMatchDemo demoRef={demoRef} />
      <Workflow />
      <Categories onApply={() => openApply()} />
      <EventCard onApply={() => openApply()} />
      <Testimonials />
      <FAQ />
      <CTA onApply={() => openApply()} />
      <Footer />
      <ApplyDialog open={applyOpen} onOpenChange={setApplyOpen} defaultCategory={presetCat} />
    </main>
  );
}

export default App;
