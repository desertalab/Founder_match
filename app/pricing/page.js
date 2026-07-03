'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { SiteNav, SiteFooter, PageHero } from '@/components/site-chrome';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Check, Loader2, Sparkles } from 'lucide-react';

export default function PricingPage() {
  const [data, setData] = useState(null);
  useEffect(() => {
    fetch('/api/pricing').then(r => r.json()).then(setData).catch(()=>{});
  }, []);

  const includes = [
    'AI matching + top-5 people to meet',
    'Screened admission only',
    'QR ticket & structured check-in',
    'Post-event dashboard follow-up',
    'Full refund if rejected',
  ];

  return (
    <div className="min-h-screen">
      <SiteNav />
      <PageHero
        eyebrow="Pricing"
        title={<>Priced by intent. <span className="font-serif italic text-gradient">Founders pay to be found.</span></>}
        subtitle="All fees include 18% GST. Full refund if your application is rejected during screening."
      />

      <section className="pb-24">
        <div className="container">
          {!data ? (
            <div className="flex justify-center py-24"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {data.pricing.map((c, i) => {
                const isSpecial = c.inviteOnly || c.custom;
                const priceLabel = c.inviteOnly ? 'By invite' : c.custom ? 'Custom' : `₹${c.price.toLocaleString('en-IN')}`;
                return (
                  <motion.div key={c.categoryId}
                    initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.04 }}>
                    <Card className={`p-6 h-full glass relative overflow-hidden group hover:-translate-y-1 transition-transform ${c.popular ? 'ring-1 ring-primary/50' : ''}`}>
                      {c.popular && (
                        <Badge className="absolute top-3 right-3 rounded-full bg-primary text-primary-foreground">Popular</Badge>
                      )}
                      <div className="text-xs text-muted-foreground uppercase tracking-wider">{c.tier}</div>
                      <div className="font-semibold mt-1 leading-tight min-h-[3rem]">{c.name}</div>
                      <div className="mt-4 flex items-baseline gap-1">
                        <span className="text-3xl font-semibold tracking-tight">{priceLabel}</span>
                        {!isSpecial && <span className="text-xs text-muted-foreground">+ GST</span>}
                      </div>
                      <div className="text-sm text-muted-foreground mt-3 leading-relaxed min-h-[3rem]">{c.description}</div>
                      <Link href={isSpecial ? '/contact' : `/apply?category=${c.categoryId}`}>
                        <Button className="w-full mt-6 rounded-full h-10" variant={c.popular ? 'default' : 'outline'}>
                          {isSpecial ? 'Request access' : 'Apply as this'} <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                        </Button>
                      </Link>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          )}

          <div className="mt-16 max-w-3xl mx-auto">
            <h2 className="text-2xl font-semibold">Every ticket includes</h2>
            <div className="mt-6 grid sm:grid-cols-2 gap-2">
              {includes.map((it, i) => (
                <div key={i} className="flex items-start gap-2 text-sm">
                  <div className="w-5 h-5 rounded-full bg-primary/20 grid place-items-center shrink-0 mt-0.5"><Check className="w-3 h-3 text-primary" /></div>
                  <span>{it}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-20 rounded-2xl glass p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-widest text-muted-foreground">Student / early-bird / referral discounts</div>
              <div className="font-semibold mt-1">Reach out with your context — we honour verified student IDs, early-bird windows, and community referrals.</div>
            </div>
            <Link href="/contact"><Button className="rounded-full">Get a discount code <Sparkles className="w-3.5 h-3.5 ml-1.5" /></Button></Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
