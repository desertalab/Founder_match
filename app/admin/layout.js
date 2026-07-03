'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { Sparkles, LayoutDashboard, FileText, Users, IndianRupee, Ticket, Tag, Mail, LogOut, Loader2, ExternalLink, ShieldCheck, Calendar, Video, ScrollText, BadgePercent } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

const NAV = [
  { href: '/admin',              label: 'Overview',      icon: LayoutDashboard },
  { href: '/admin/applications', label: 'Applications',  icon: FileText },
  { href: '/admin/interviews',   label: 'Interviews',    icon: Video },
  { href: '/admin/events',       label: 'Events',        icon: Calendar },
  { href: '/admin/attendance',   label: 'Live attendance', icon: Ticket },
  { href: '/admin/pricing',      label: 'Pricing',       icon: Tag },
  { href: '/admin/coupons',      label: 'Coupons',       icon: BadgePercent },
  { href: '/admin/payments',     label: 'Payments',      icon: IndianRupee },
  { href: '/admin/tickets',      label: 'Tickets',       icon: Ticket },
  { href: '/admin/users',        label: 'Users',         icon: Users },
  { href: '/admin/waitlist',     label: 'Waitlist',      icon: Mail },
  { href: '/admin/audit',        label: 'Audit log',     icon: ScrollText },
  { href: '/admin/security',     label: 'Security',      icon: ShieldCheck },
];

export default function AdminLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch('/api/auth/me');
        if (!r.ok) { router.replace('/login'); return; }
        const u = await r.json();
        if (!u.isAdmin) { toast.error('Admin access only'); router.replace('/dashboard'); return; }
        setUser(u);
      } catch { router.replace('/login'); }
      finally { setLoading(false); }
    })();
  }, [router]);

  const logout = async () => { await fetch('/api/auth/logout', { method: 'POST' }); router.push('/'); };

  if (loading) return <div className="min-h-screen grid place-items-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;
  if (!user) return null;

  return (
    <div className="min-h-screen flex">
      <aside className="w-64 border-r hairline hidden md:flex flex-col fixed top-0 bottom-0 left-0 bg-card/40 backdrop-blur">
        <Link href="/" className="flex items-center gap-2 px-5 h-16 border-b hairline">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary via-fuchsia-500 to-blue-500 grid place-items-center">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
          <div>
            <div className="font-semibold text-sm leading-tight">FounderMatch</div>
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Super Admin</div>
          </div>
        </Link>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV.map((n) => {
            const active = pathname === n.href;
            return (
              <Link key={n.href} href={n.href}
                className={`flex items-center gap-3 px-3 h-9 rounded-lg text-sm transition-colors ${active ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/40'}`}>
                <n.icon className="w-4 h-4" />
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t hairline">
          <div className="flex items-center gap-2 px-2 py-2">
            {user.picture ? <img src={user.picture} className="w-8 h-8 rounded-full" alt={user.name} /> : <div className="w-8 h-8 rounded-full bg-secondary" />}
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium truncate">{user.name}</div>
              <div className="text-[10px] text-muted-foreground truncate flex items-center gap-1"><ShieldCheck className="w-2.5 h-2.5" /> {user.role || 'admin'}</div>
            </div>
          </div>
          <Link href="/dashboard" className="flex items-center gap-2 px-2 py-1.5 text-xs text-muted-foreground hover:text-foreground"><ExternalLink className="w-3 h-3" /> My dashboard</Link>
          <button onClick={logout} className="flex items-center gap-2 px-2 py-1.5 text-xs text-muted-foreground hover:text-foreground"><LogOut className="w-3 h-3" /> Sign out</button>
        </div>
      </aside>

      <main className="flex-1 md:ml-64 min-w-0">
        <header className="md:hidden border-b hairline sticky top-0 z-30 bg-background/80 backdrop-blur">
          <div className="flex items-center justify-between h-14 px-4">
            <Link href="/admin" className="font-semibold text-sm">Admin</Link>
            <Button size="sm" variant="outline" onClick={logout}><LogOut className="w-3.5 h-3.5" /></Button>
          </div>
        </header>
        <div className="p-6 sm:p-10 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
