'use client';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { SiteNav, SiteFooter, PageHero } from '@/components/site-chrome';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, ClipboardList, ShieldCheck, CreditCard, QrCode, Presentation, Coffee, MessageSquare, Sparkles } from 'lucide-react';

const STEPS = [
  { n: '01', icon: ClipboardList, t: 'Apply', d: 'Pick your category (Founder, Technical, Design, Student, Community, Investor, Sponsor). Fill a short profile in ~2 minutes.', color: 'from-primary/30 to-fuchsia-500/20' },
  { n: '02', icon: ShieldCheck,   t: 'Screening', d: 'The Deserta Lab team reviews your application, portfolio, and deck. Approved-only from here on.', color: 'from-fuchsia-500/30 to-pink-500/20' },
  { n: '03', icon: CreditCard,   t: 'Payment', d: 'Pay your category fee via UPI, GPay, PhonePe, Paytm, cards, net banking, or wallets. GST + invoice included.', color: 'from-blue-500/30 to-cyan-500/20' },
  { n: '04', icon: Sparkles,     t: 'AI Match Prep', d: 'A day before the event our AI generates your personalised list of the 5 people to meet.', color: 'from-emerald-500/30 to-teal-500/20' },
  { n: '05', icon: QrCode,       t: 'QR Ticket & Check-in', d: 'Show your QR at the venue. No duplicates, no gate-crashing.', color: 'from-amber-500/30 to-orange-500/20' },
  { n: '06', icon: Presentation, t: '10-min Pitch + 5-min Q&A', d: 'Every approved founder pitches. Investors and technical co-founders listen actively.', color: 'from-primary/30 to-blue-500/20' },
  { n: '07', icon: Coffee,       t: 'Curated Coffee', d: 'Structured 1:1 rounds with your AI-suggested matches. No name-tag chaos.', color: 'from-fuchsia-500/30 to-purple-500/20' },
  { n: '08', icon: MessageSquare,t: 'Follow up', d: 'Dashboard shows match requests, messaging, and next-step nudges the week after.', color: 'from-cyan-500/30 to-blue-500/20' },
];

const FOR_ROLES = [
  { role: 'Founders', bring: 'A 10-slide pitch deck', get: 'Vetted technical / business co-founder candidates + investor visibility.' },
  { role: 'Technical co-founders', bring: 'Resume / GitHub / portfolio', get: 'Access to pre-screened founders who need your exact skill stack.' },
  { role: 'Designers', bring: 'Portfolio (Behance/Dribbble)', get: 'First-mover access to founding-design roles with equity.' },
  { role: 'Investors', bring: 'Nothing — invite-only', get: 'A tight, curated funnel of pre-vetted founders across cities.' },
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen">
      <SiteNav />
      <PageHero
        eyebrow="How it works"
        title={<>The path <span className="font-serif italic text-gradient">from application</span> to co-founder.</>}
        subtitle="Not a networking meetup. A structured, AI-guided funnel with screening, pitching, and follow-up."
      >
        <Link href="/apply"><Button size="lg" className="rounded-full h-12 px-6 shadow-lg shadow-primary/20">Start your application <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
      </PageHero>

      <section className="py-16">
        <div className="container">
          <div className="grid md:grid-cols-2 gap-4">
            {STEPS.map((s, i) => (
              <motion.div key={s.n} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.04 }}>
                <Card className="p-6 glass h-full relative overflow-hidden">
                  <div className={`absolute -top-10 -right-10 w-40 h-40 rounded-full blur-3xl bg-gradient-to-br ${s.color}`} />
                  <div className="relative">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-fuchsia-500/20 grid place-items-center border hairline">
                        <s.icon className="w-5 h-5 text-primary" />
                      </div>
                      <div className="text-xs font-mono text-primary">{s.n}</div>
                    </div>
                    <div className="mt-4 font-semibold text-lg">{s.t}</div>
                    <div className="text-sm text-muted-foreground mt-2 leading-relaxed">{s.d}</div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 border-t hairline">
        <div className="container">
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight mb-10">What each role brings & gets</h2>
          <div className="grid md:grid-cols-2 gap-3">
            {FOR_ROLES.map((r, i) => (
              <Card key={i} className="p-6 glass">
                <div className="font-semibold text-lg">{r.role}</div>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-[100px_1fr] gap-2 text-sm">
                  <div className="text-muted-foreground uppercase tracking-widest text-[10px] pt-1">Bring</div><div>{r.bring}</div>
                  <div className="text-muted-foreground uppercase tracking-widest text-[10px] pt-1">Get</div><div>{r.get}</div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
