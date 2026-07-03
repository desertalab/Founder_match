'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { Sparkles, ArrowRight, Sun, Moon, Twitter, Linkedin, Github } from 'lucide-react';
import { Button } from '@/components/ui/button';

const NAV_LINKS = [
  { href: '/how-it-works', label: 'How it works' },
  { href: '/events', label: 'Events' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/sponsors', label: 'Sponsors' },
  { href: '/faq', label: 'FAQ' },
  { href: '/contact', label: 'Contact' },
];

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

export function SiteNav() {
  const [scrolled, setScrolled] = useState(false);
  const [user, setUser] = useState(null);
  const [open, setOpen] = useState(false);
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
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary via-fuchsia-500 to-blue-500 grid place-items-center shadow-lg shadow-primary/30">
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-semibold tracking-tight">FounderMatch</span>
            <span className="hidden sm:inline text-[10px] text-muted-foreground uppercase tracking-widest ml-1 border-l hairline pl-2">Deserta Lab</span>
          </Link>
          <nav className="hidden lg:flex items-center gap-6 text-sm text-muted-foreground">
            {NAV_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="hover:text-foreground transition-colors">{l.label}</Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <Link href="/dashboard" className="flex items-center gap-2 rounded-full glass px-2 py-1 hover:bg-card/70 transition-colors">
                {user.picture ? <img src={user.picture} className="w-7 h-7 rounded-full" alt={user.name} /> : <div className="w-7 h-7 rounded-full bg-secondary" />}
                <span className="hidden sm:inline text-sm pr-1">Dashboard</span>
              </Link>
            ) : (
              <Link href="/login" className="hidden sm:inline text-sm text-muted-foreground hover:text-foreground px-3">Sign in</Link>
            )}
            <Link href="/apply">
              <Button size="sm" className="rounded-full h-9 px-4 shadow-lg shadow-primary/20">
                Apply <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SiteFooter() {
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
              <li><Link href="/how-it-works" className="hover:text-primary">How it works</Link></li>
              <li><Link href="/events" className="hover:text-primary">Events</Link></li>
              <li><Link href="/pricing" className="hover:text-primary">Pricing</Link></li>
              <li><Link href="/apply" className="hover:text-primary">Apply</Link></li>
              <li><Link href="/dashboard" className="hover:text-primary">Dashboard</Link></li>
            </ul>
          </div>
          <div>
            <div className="uppercase tracking-widest text-[10px] text-muted-foreground mb-3">Company</div>
            <ul className="space-y-2 text-sm">
              <li><Link href="/sponsors" className="hover:text-primary">Sponsors</Link></li>
              <li><Link href="/faq" className="hover:text-primary">FAQ</Link></li>
              <li><Link href="/contact" className="hover:text-primary">Contact</Link></li>
              <li><a href="mailto:hello@desertalab.com" className="hover:text-primary">hello@desertalab.com</a></li>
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

export function PageHero({ eyebrow, title, subtitle, children }) {
  return (
    <section className="relative pt-40 pb-20 overflow-hidden grain">
      <div className="absolute inset-0 gradient-mesh opacity-70 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/40 to-background pointer-events-none" />
      <div className="container relative text-center">
        {eyebrow && (
          <div className="inline-flex items-center gap-2 glass rounded-full px-3 py-1 text-xs text-muted-foreground mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {eyebrow}
          </div>
        )}
        <h1 className="mx-auto max-w-4xl text-4xl sm:text-6xl leading-[1.05] tracking-tight font-semibold">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-6 max-w-2xl mx-auto text-muted-foreground text-lg leading-relaxed">{subtitle}</p>
        )}
        {children && <div className="mt-8 flex justify-center gap-3">{children}</div>}
      </div>
    </section>
  );
}
