'use client';
import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, Loader2, Send, Sparkles, MessageSquare, Check, X, MapPin, ExternalLink, User as UserIcon } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';

export default function MatchesPage() {
  const router = useRouter();
  const [me, setMe] = useState(null);
  const [people, setPeople] = useState(null);
  const [matches, setMatches] = useState({ incoming: [], outgoing: [] });
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('discover'); // discover | incoming | outgoing
  const [target, setTarget] = useState(null);
  const [msg, setMsg] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    (async () => {
      const r = await fetch('/api/auth/me');
      if (!r.ok) { router.replace('/login'); return; }
      setMe(await r.json());
      const [p, m] = await Promise.all([
        fetch('/api/discover').then(x => x.json()),
        fetch('/api/matches/mine').then(x => x.json()),
      ]);
      setPeople(p.people || []);
      setMatches({ incoming: m.incoming || [], outgoing: m.outgoing || [] });
    })();
  }, [router]);

  const filtered = useMemo(() => {
    if (!people) return [];
    if (!q) return people;
    const t = q.toLowerCase();
    return people.filter(p => (p.name||'').toLowerCase().includes(t) || (p.category||'').toLowerCase().includes(t) || (p.pitch||'').toLowerCase().includes(t) || (p.location||'').toLowerCase().includes(t));
  }, [people, q]);

  const sendRequest = async () => {
    if (!target) return;
    setSending(true);
    try {
      const r = await fetch('/api/matches/request', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toApplicationId: target.applicationId, message: msg }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Failed');
      toast.success(`Request sent to ${target.name}`);
      setTarget(null); setMsg('');
      const m = await fetch('/api/matches/mine').then(x => x.json());
      setMatches({ incoming: m.incoming || [], outgoing: m.outgoing || [] });
    } catch (e) { toast.error(e.message); }
    finally { setSending(false); }
  };

  const respond = async (id, status, otherEmail, otherName) => {
    await fetch(`/api/matches/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
    toast.success(status === 'accepted' ? `Matched with ${otherName}` : 'Declined');
    const m = await fetch('/api/matches/mine').then(x => x.json());
    setMatches({ incoming: m.incoming || [], outgoing: m.outgoing || [] });
    if (status === 'accepted') {
      // Send greeting message
      await fetch('/api/messages', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toEmail: otherEmail, text: `Hi ${otherName?.split(' ')[0]}! Excited to connect via FounderMatch.` }),
      });
      router.push(`/dashboard/messages?to=${encodeURIComponent(otherEmail)}`);
    }
  };

  const initials = (n) => (n||'').split(' ').map(x=>x[0]).slice(0,2).join('');

  if (!me) return <div className="min-h-screen grid place-items-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;

  return (
    <div className="min-h-screen">
      <header className="border-b hairline sticky top-0 z-40 backdrop-blur bg-background/70">
        <div className="container flex items-center justify-between h-16">
          <Link href="/dashboard" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="w-4 h-4" /> Dashboard</Link>
          <Link href="/dashboard/messages" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><MessageSquare className="w-4 h-4" /> Messages</Link>
        </div>
      </header>

      <main className="container py-10">
        <div>
          <div className="text-xs uppercase tracking-widest text-muted-foreground">Matches</div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight mt-1">Discover & connect with <span className="font-serif italic text-gradient">approved founders.</span></h1>
        </div>

        <div className="mt-8 flex flex-wrap gap-1">
          {[
            { k: 'discover',  l: `Discover (${people?.length || 0})` },
            { k: 'incoming',  l: `Incoming (${matches.incoming.filter(m => m.status === 'pending').length})` },
            { k: 'outgoing',  l: `Sent (${matches.outgoing.length})` },
          ].map((t) => (
            <button key={t.k} onClick={() => setTab(t.k)} className={`px-4 h-9 rounded-full text-sm transition-colors ${tab === t.k ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:text-foreground'}`}>{t.l}</button>
          ))}
        </div>

        {tab === 'discover' && (
          <div className="mt-6 space-y-6">
            <Input placeholder="Search name, category, pitch, or city..." value={q} onChange={e => setQ(e.target.value)} className="h-11" />
            {people === null ? (
              <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
            ) : filtered.length === 0 ? (
              <Card className="p-10 text-center glass text-sm text-muted-foreground">No approved profiles yet. Once applicants are approved, they show up here.</Card>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filtered.map((p) => (
                  <motion.div key={p.applicationId} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                    <Card className="p-5 glass h-full flex flex-col">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary via-fuchsia-500 to-blue-500 grid place-items-center text-white font-semibold shrink-0">{initials(p.name)}</div>
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold truncate">{p.name}</div>
                          <div className="text-xs text-muted-foreground truncate">{p.category}</div>
                          <div className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-2">
                            {p.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{p.location}</span>}
                            {p.stage && <Badge variant="outline" className="text-[9px]">{p.stage}</Badge>}
                          </div>
                        </div>
                      </div>
                      {p.pitch && <div className="text-xs text-muted-foreground mt-3 line-clamp-3 flex-1">{p.pitch}</div>}
                      <div className="mt-4 flex gap-2">
                        <Button size="sm" className="rounded-full flex-1" onClick={() => setTarget(p)}><Sparkles className="w-3.5 h-3.5 mr-1.5" />Request match</Button>
                        {p.linkedin && <a href={p.linkedin} target="_blank" rel="noreferrer"><Button size="sm" variant="outline" className="rounded-full px-3"><ExternalLink className="w-3.5 h-3.5" /></Button></a>}
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'incoming' && (
          <div className="mt-6 space-y-3">
            {matches.incoming.length === 0 && <Card className="p-10 text-center glass text-sm text-muted-foreground">No incoming requests yet.</Card>}
            {matches.incoming.map((r) => (
              <Card key={r.id} className="p-5 glass">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary via-fuchsia-500 to-blue-500 grid place-items-center text-white font-semibold shrink-0">{initials(r.fromName)}</div>
                    <div className="min-w-0">
                      <div className="font-semibold">{r.fromName}</div>
                      <div className="text-xs text-muted-foreground">{r.fromEmail}</div>
                      {r.message && <div className="mt-2 text-sm p-3 rounded-lg bg-secondary/40 max-w-lg">&quot;{r.message}&quot;</div>}
                      <div className="text-[11px] text-muted-foreground mt-2">{new Date(r.createdAt).toLocaleString()}</div>
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    {r.status === 'pending' ? (
                      <>
                        <Button size="sm" className="rounded-full" onClick={() => respond(r.id, 'accepted', r.fromEmail, r.fromName)}><Check className="w-3.5 h-3.5 mr-1.5" />Accept & chat</Button>
                        <Button size="sm" variant="outline" className="rounded-full" onClick={() => respond(r.id, 'declined')}><X className="w-3.5 h-3.5 mr-1.5" />Decline</Button>
                      </>
                    ) : (
                      <Badge variant="outline" className={`text-xs ${r.status === 'accepted' ? 'text-emerald-400 border-emerald-500/40' : 'text-muted-foreground'}`}>{r.status}</Badge>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {tab === 'outgoing' && (
          <div className="mt-6 space-y-3">
            {matches.outgoing.length === 0 && <Card className="p-10 text-center glass text-sm text-muted-foreground">No requests sent yet.</Card>}
            {matches.outgoing.map((r) => (
              <Card key={r.id} className="p-5 glass flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary via-fuchsia-500 to-blue-500 grid place-items-center text-white font-semibold shrink-0">{initials(r.toName)}</div>
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{r.toName}</div>
                    <div className="text-xs text-muted-foreground truncate">{r.toCategory}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="outline" className={`text-xs ${r.status === 'accepted' ? 'text-emerald-400 border-emerald-500/40' : r.status === 'declined' ? 'text-red-400 border-red-500/40' : 'text-amber-400 border-amber-500/40'}`}>{r.status}</Badge>
                  {r.status === 'accepted' && (
                    <Link href={`/dashboard/messages?to=${encodeURIComponent(r.toEmail)}`}><Button size="sm" className="rounded-full"><MessageSquare className="w-3.5 h-3.5 mr-1.5" />Message</Button></Link>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>

      <Dialog open={!!target} onOpenChange={(v) => !v && setTarget(null)}>
        <DialogContent className="sm:max-w-md glass-strong">
          {target && (
            <>
              <DialogHeader><DialogTitle>Request match with {target.name}</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div className="text-sm text-muted-foreground">{target.category}{target.location ? ` · ${target.location}` : ''}</div>
                <Label className="text-xs">Personal note (optional)</Label>
                <Textarea rows={4} value={msg} onChange={e => setMsg(e.target.value)} placeholder={`Hi ${target.name?.split(' ')[0]}, I saw your profile and would love to explore...`} className="resize-none" />
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t hairline">
                <Button variant="outline" onClick={() => setTarget(null)}>Cancel</Button>
                <Button onClick={sendRequest} disabled={sending}>{sending ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5"/> : <Sparkles className="w-3.5 h-3.5 mr-1.5"/>}Send request</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
