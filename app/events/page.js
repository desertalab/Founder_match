'use client';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { SiteNav, SiteFooter, PageHero } from '@/components/site-chrome';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowRight, MapPin, Calendar, Users, Presentation, Coffee } from 'lucide-react';

const UPCOMING = [
  { id: 'fm-blr-01', city: 'Bengaluru', title: 'FounderMatch Bengaluru · Cohort 04', date: 'Aug 23, 2025', seats: '60 seats', status: 'Applications open', img: 'https://images.pexels.com/photos/7130491/pexels-photo-7130491.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940' },
  { id: 'fm-del-01', city: 'Delhi NCR', title: 'FounderMatch Delhi · Cohort 02', date: 'Sep 14, 2025', seats: '80 seats', status: 'Applications open', img: 'https://images.unsplash.com/photo-1663630487197-8fc4cff14bd2' },
  { id: 'fm-mum-01', city: 'Mumbai', title: 'FounderMatch Mumbai · Cohort 01', date: 'Oct 05, 2025', seats: '60 seats', status: 'Waitlist',        img: 'https://images.pexels.com/photos/27086922/pexels-photo-27086922.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940' },
];

const PAST = [
  { city: 'Bengaluru', title: 'Cohort 03', date: 'May 2025', attendees: 58, matches: 14 },
  { city: 'Delhi NCR', title: 'Cohort 01', date: 'Apr 2025', attendees: 72, matches: 19 },
  { city: 'Bengaluru', title: 'Cohort 02', date: 'Feb 2025', attendees: 52, matches: 11 },
  { city: 'Bengaluru', title: 'Cohort 01', date: 'Dec 2024', attendees: 40, matches: 8 },
];

export default function EventsPage() {
  return (
    <div className="min-h-screen">
      <SiteNav />
      <PageHero
        eyebrow="Events · 3 cities, more launching"
        title={<>Curated founder events, <span className="font-serif italic text-gradient">not meetups.</span></>}
        subtitle="Every FounderMatch event: 60 hand-picked founders, 20 stage pitches, 4 hours of AI-guided coffee networking, invite-only afterparty."
      >
        <Link href="/apply"><Button size="lg" className="rounded-full h-12 px-6 shadow-lg shadow-primary/20">Apply for the next event <ArrowRight className="w-4 h-4 ml-2" /></Button></Link>
        <Link href="/how-it-works"><Button size="lg" variant="outline" className="rounded-full h-12 px-6 glass">How events run</Button></Link>
      </PageHero>

      <section className="py-16">
        <div className="container">
          <div className="flex items-baseline justify-between mb-8">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">Upcoming</h2>
            <span className="text-xs text-muted-foreground">All times IST</span>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {UPCOMING.map((e, i) => (
              <motion.div key={e.id} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}>
                <Card className="overflow-hidden glass group hover:-translate-y-1 transition-transform">
                  <div className="relative h-48">
                    <img src={e.img} alt={e.title} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
                    <div className="absolute top-3 left-3">
                      <Badge className="rounded-full bg-emerald-500/20 text-emerald-400 border-emerald-500/40 border">{e.status}</Badge>
                    </div>
                    <div className="absolute bottom-3 left-4 right-4">
                      <div className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="w-3 h-3" /> {e.city}</div>
                      <div className="text-lg font-semibold mt-1 leading-tight">{e.title}</div>
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {e.date}</span>
                      <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {e.seats}</span>
                    </div>
                    <Link href="/apply"><Button className="w-full mt-4 rounded-full h-10">Apply to attend <ArrowRight className="w-3.5 h-3.5 ml-1.5" /></Button></Link>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 border-t hairline">
        <div className="container">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight mb-2">Past events</h2>
          <p className="text-muted-foreground text-sm mb-8">A short archive. Full recaps for approved applicants on request.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {PAST.map((e, i) => (
              <Card key={i} className="p-5 glass">
                <div className="text-xs text-muted-foreground">{e.city} · {e.date}</div>
                <div className="font-semibold mt-1">{e.title}</div>
                <div className="mt-4 grid grid-cols-2 gap-2 text-center">
                  <div className="rounded-lg bg-secondary/40 p-2"><div className="text-xl font-semibold">{e.attendees}</div><div className="text-[10px] uppercase tracking-widest text-muted-foreground">Attendees</div></div>
                  <div className="rounded-lg bg-secondary/40 p-2"><div className="text-xl font-semibold">{e.matches}</div><div className="text-[10px] uppercase tracking-widest text-muted-foreground">Matches</div></div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24">
        <div className="container">
          <div className="grid md:grid-cols-3 gap-4">
            {[
              { icon: Presentation, t: '10-min pitch', d: 'Every approved founder pitches on stage. Sharp, structured, high-signal.' },
              { icon: Coffee, t: 'Coffee networking', d: 'AI recommends the 5 people you must meet at each event.' },
              { icon: Users, t: 'Invite-only afterparty', d: 'Only alumni + this-cohort. Warm rooms, real conversations.' },
            ].map((f, i) => (
              <Card key={i} className="p-6 glass">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-fuchsia-500/20 grid place-items-center border hairline mb-3"><f.icon className="w-5 h-5 text-primary" /></div>
                <div className="font-semibold">{f.t}</div>
                <div className="text-sm text-muted-foreground mt-2 leading-relaxed">{f.d}</div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
