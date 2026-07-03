'use client';
import Link from 'next/link';
import { SiteNav, SiteFooter, PageHero } from '@/components/site-chrome';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';

const SECTIONS = [
  {
    title: 'General',
    items: [
      { q: 'How is FounderMatch different from a networking meetup?', a: 'Every attendee is screened, every founder pitches on stage, and every conversation is pre-suggested by our AI matcher. It’s structured, high-signal, and invite-only.' },
      { q: 'Who is behind FounderMatch?', a: 'FounderMatch is a product by Deserta Lab. Founded by Kabir Bishnoi, with co-founders Suman Bishnoi and Ananya Bishnoi.' },
      { q: 'Which cities do you run events in?', a: 'Currently Bengaluru, Delhi NCR, and Mumbai. Expanding to Hyderabad and Singapore in 2025.' },
    ],
  },
  {
    title: 'Application & Screening',
    items: [
      { q: 'Who reviews applications?', a: 'The Deserta Lab team plus a rotating panel of past FounderMatch alumni who’ve raised or shipped.' },
      { q: 'How long does screening take?', a: 'You will hear back within 48 hours in most cases. Complex cases (e.g. investor pass) may take up to 5 business days.' },
      { q: 'What do I need to bring to an event?', a: 'Founders: a 10-slide pitch deck. Technical / design co-founders: resume, GitHub, or portfolio. That’s it.' },
    ],
  },
  {
    title: 'Payments & Refunds',
    items: [
      { q: 'Is the application fee refundable if rejected?', a: 'Yes — if your application is rejected during screening, the full fee is refunded within 5 business days.' },
      { q: 'Approved but I can’t attend — what happens?', a: 'We roll your ticket to the next event in the same city at no extra cost. One roll-over is included per applicant per year.' },
      { q: 'What payment methods are accepted?', a: 'UPI (GPay, PhonePe, Paytm, BHIM), credit/debit cards, net banking, and popular wallets — all via Razorpay. Sponsor invoices are supported.' },
      { q: 'Do you provide invoices with GST?', a: 'Yes. Every paid ticket generates a downloadable invoice with GST (18%) breakdown, transaction ID, and customer details.' },
    ],
  },
  {
    title: 'At the event',
    items: [
      { q: 'How long is the pitch slot?', a: '10-minute pitch + 5-minute Q&A per approved founder. Timekeeping is enforced.' },
      { q: 'How does the AI matcher work at the event?', a: 'The day before the event, our AI generates a personalised shortlist of the 5 people you should meet. During the coffee networking round, we route those introductions in structured 1:1s.' },
      { q: 'Can I bring a co-founder / plus-one?', a: 'Each ticket admits one person. If both of you want to attend, both must apply and get approved.' },
    ],
  },
];

export default function FAQPage() {
  return (
    <div className="min-h-screen">
      <SiteNav />
      <PageHero
        eyebrow="FAQ"
        title={<>Questions <span className="font-serif italic text-gradient">founders ask.</span></>}
        subtitle="Can’t find your answer here? Reach out at hello@desertalab.com."
      />

      <section className="pb-24">
        <div className="container max-w-3xl">
          {SECTIONS.map((s) => (
            <div key={s.title} className="mb-10">
              <div className="text-xs uppercase tracking-widest text-muted-foreground mb-3">{s.title}</div>
              <Accordion type="single" collapsible>
                {s.items.map((it, i) => (
                  <AccordionItem key={i} value={`${s.title}-${i}`} className="border-b hairline">
                    <AccordionTrigger className="text-left hover:no-underline">
                      <span className="font-medium">{it.q}</span>
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground leading-relaxed">{it.a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          ))}

          <div className="mt-12 rounded-2xl glass p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <div className="font-semibold">Still curious?</div>
              <div className="text-sm text-muted-foreground">Send us a note — we usually reply within a day.</div>
            </div>
            <Link href="/contact"><Button className="rounded-full">Contact the team <ArrowRight className="w-3.5 h-3.5 ml-1.5" /></Button></Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
