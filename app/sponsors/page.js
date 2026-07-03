'use client';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { SiteNav, SiteFooter, PageHero } from '@/components/site-chrome';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Award, Building2, Sparkles, Users, Presentation, Check } from 'lucide-react';

const TIERS = [
  { name: 'Bronze', price: '₹50,000', color: 'from-amber-700 to-yellow-500', perks: ['Logo on event page', 'Logo on stage backdrop', '2 complimentary passes', 'Post-event attendee report'] },
  { name: 'Silver', price: '₹1,50,000', color: 'from-slate-400 to-slate-200', perks: ['Everything in Bronze', '5-min stage introduction', '5 complimentary passes', 'Social media shoutout series'] },
  { name: 'Gold',   price: '₹3,50,000', color: 'from-yellow-500 to-amber-300', perks: ['Everything in Silver', 'Curated 1:1 investor meetings', '10 complimentary passes', 'Booth at event', 'Dedicated newsletter feature'] },
  { name: 'Title Partner', price: 'Custom',   color: 'from-primary to-fuchsia-500', perks: ['Co-branded event name', 'Keynote slot', 'Unlimited passes', 'Year-long partnership across cities', 'Dedicated concierge'] },
];

const PAST_SPONSORS = ['AWS', 'Notion', 'Vercel', 'Razorpay', 'MongoDB', 'Sequoia', 'Peak XV', 'Antler', 'Blume', 'Nexus'];

export default function SponsorsPage() {
  return (
    <div className="min-h-screen">
      <SiteNav />
      <PageHero
        eyebrow="Sponsorship packages"
        title={<>Put your brand in front of India&apos;s <span className="font-serif italic text-gradient">next Series-A cohort.</span></>}
        subtitle="Every FounderMatch event is a room of 60 pre-screened, ambitious founders. Sponsors get access, visibility, and warm intros — not just a logo."
      >
        <Link href="/contact?topic=sponsor"><Button size="lg" className="rounded-full h-12 px-6 shadow-lg shadow-primary/20">Talk to our team <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
      </PageHero>

      <section className="py-16">
        <div className="container">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {TIERS.map((t, i) => (
              <motion.div key={t.name} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}>
                <Card className={`p-6 glass h-full relative overflow-hidden ${t.name==='Title Partner' ? 'ring-1 ring-primary/50' : ''}`}>
                  <div className={`absolute -top-12 -right-12 w-48 h-48 rounded-full blur-3xl bg-gradient-to-br ${t.color} opacity-30`} />
                  <div className="relative">
                    <div className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-primary" />
                      <div className="font-semibold">{t.name}</div>
                    </div>
                    <div className="mt-4 text-2xl font-semibold tracking-tight">{t.price}</div>
                    <div className="text-xs text-muted-foreground">per event</div>
                    <ul className="mt-6 space-y-2">
                      {t.perks.map((p, pi) => (
                        <li key={pi} className="flex items-start gap-2 text-sm">
                          <div className="w-4 h-4 rounded-full bg-primary/20 grid place-items-center shrink-0 mt-0.5"><Check className="w-2.5 h-2.5 text-primary" /></div>
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                    <Link href="/contact?topic=sponsor"><Button className="w-full mt-6 rounded-full h-10" variant={t.name==='Title Partner' ? 'default' : 'outline'}>Choose {t.name} <ArrowRight className="w-3.5 h-3.5 ml-1.5" /></Button></Link>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 border-t hairline">
        <div className="container">
          <div className="grid md:grid-cols-3 gap-4">
            {[
              { icon: Users, k: '3,000+', v: 'Founder + operator eyeballs per event cycle' },
              { icon: Presentation, k: '60 seats', v: 'Every event, hand-picked audience' },
              { icon: Sparkles, k: '3 cities', v: 'Bengaluru, Delhi NCR, Mumbai (Hyderabad + SG next)' },
            ].map((s, i) => (
              <Card key={i} className="p-6 glass">
                <s.icon className="w-5 h-5 text-primary" />
                <div className="text-3xl font-semibold mt-3 tracking-tight">{s.k}</div>
                <div className="text-sm text-muted-foreground mt-1">{s.v}</div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 border-t hairline">
        <div className="container text-center">
          <div className="text-xs uppercase tracking-widest text-muted-foreground mb-6">Past sponsors & partners</div>
          <div className="flex flex-wrap justify-center gap-x-10 gap-y-4">
            {PAST_SPONSORS.map(s => <span key={s} className="text-xl sm:text-2xl font-serif italic text-muted-foreground/70">{s}</span>)}
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
