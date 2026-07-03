'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { SiteNav, SiteFooter, PageHero } from '@/components/site-chrome';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowRight, MapPin, Calendar, Users, Presentation, Coffee, Loader2 } from 'lucide-react';

export default function EventsPage() {
  const [events, setEvents] = useState(null);
  useEffect(() => { fetch('/api/events').then(r => r.json()).then(d => setEvents(d.events || [])); }, []);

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
          {events === null ? (
            <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
          ) : events.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground text-sm">No events published yet. Check back soon.</div>
          ) : (
            <div className="grid md:grid-cols-3 gap-4">
              {events.map((e, i) => (
                <motion.div key={e.id} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}>
                  <Card className="overflow-hidden glass group hover:-translate-y-1 transition-transform">
                    <div className="relative h-48">
                      {e.image ? <img src={e.image} alt={e.title} className="w-full h-full object-cover" /> : <div className="w-full h-full gradient-mesh" />}
                      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
                      <div className="absolute top-3 left-3">
                        <Badge className="rounded-full bg-emerald-500/20 text-emerald-400 border-emerald-500/40 border">Applications open</Badge>
                      </div>
                      <div className="absolute bottom-3 left-4 right-4">
                        <div className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="w-3 h-3" /> {e.city}</div>
                        <div className="text-lg font-semibold mt-1 leading-tight">{e.title}</div>
                      </div>
                    </div>
                    <div className="p-5">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {e.date ? new Date(e.date).toLocaleDateString() : 'TBD'}</span>
                        <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {e.seats} seats</span>
                      </div>
                      {e.description && <div className="text-xs text-muted-foreground mt-3 line-clamp-2">{e.description}</div>}
                      <Link href="/apply"><Button className="w-full mt-4 rounded-full h-10">Apply to attend <ArrowRight className="w-3.5 h-3.5 ml-1.5" /></Button></Link>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="py-24 border-t hairline">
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
