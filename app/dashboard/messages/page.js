'use client';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Loader2, Send, Users, User as UserIcon } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

function MessagesInner() {
  const router = useRouter();
  const params = useSearchParams();
  const initialTo = params.get('to') || null;
  const [me, setMe] = useState(null);
  const [threads, setThreads] = useState(null);
  const [active, setActive] = useState(initialTo);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  const loadThreads = async () => {
    const t = await fetch('/api/messages/threads').then(r => r.json());
    setThreads(t.threads || []);
  };
  const loadMessages = async (email) => {
    if (!email) return;
    const t = await fetch(`/api/messages/thread/${encodeURIComponent(email)}`).then(r => r.json());
    setMessages(t.messages || []);
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
  };

  useEffect(() => {
    (async () => {
      const r = await fetch('/api/auth/me');
      if (!r.ok) { router.replace('/login'); return; }
      setMe(await r.json());
      await loadThreads();
    })();
  }, [router]);

  useEffect(() => { if (active) loadMessages(active); }, [active]);

  // Poll every 5s
  useEffect(() => {
    if (!me) return;
    const iv = setInterval(async () => {
      await loadThreads();
      if (active) await loadMessages(active);
    }, 5000);
    return () => clearInterval(iv);
  }, [me, active]);

  const activeThread = useMemo(() => threads?.find(t => t.otherEmail === active), [threads, active]);

  const send = async () => {
    if (!text.trim() || !active) return;
    setSending(true);
    try {
      await fetch('/api/messages', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toEmail: active, text: text.trim() }),
      });
      setText('');
      await loadMessages(active);
      await loadThreads();
    } finally { setSending(false); }
  };

  const initials = (n) => (n||'').split(' ').map(x=>x[0]).slice(0,2).join('');

  if (!me) return <div className="min-h-screen grid place-items-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b hairline">
        <div className="container flex items-center justify-between h-16">
          <Link href="/dashboard" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="w-4 h-4" /> Dashboard</Link>
          <Link href="/dashboard/matches" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><Users className="w-4 h-4" /> Matches</Link>
        </div>
      </header>

      <main className="container flex-1 py-6 grid md:grid-cols-[300px_1fr] gap-4 min-h-0">
        <aside className="border hairline rounded-2xl overflow-hidden">
          <div className="p-4 border-b hairline">
            <div className="text-xs uppercase tracking-widest text-muted-foreground">Messages</div>
          </div>
          <div className="divide-y divide-border/60 max-h-[70vh] overflow-y-auto">
            {threads === null && <div className="p-6 text-sm text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Loading</div>}
            {threads && threads.length === 0 && <div className="p-8 text-center text-sm text-muted-foreground">No conversations yet. <Link href="/dashboard/matches" className="text-primary underline">Find matches</Link>.</div>}
            {threads && threads.map((t) => (
              <button key={t.otherEmail} onClick={() => setActive(t.otherEmail)} className={`w-full text-left p-4 hover:bg-secondary/40 flex items-start gap-3 ${active === t.otherEmail ? 'bg-primary/10' : ''}`}>
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary via-fuchsia-500 to-blue-500 grid place-items-center text-white text-sm font-semibold shrink-0">{initials(t.otherName)}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="font-medium text-sm truncate">{t.otherName || t.otherEmail}</div>
                    <div className="text-[10px] text-muted-foreground whitespace-nowrap">{new Date(t.lastAt).toLocaleDateString()}</div>
                  </div>
                  <div className="text-xs text-muted-foreground truncate flex items-center gap-2">
                    <span className="truncate">{t.lastMessage}</span>
                    {t.unread > 0 && <Badge className="bg-primary text-primary-foreground text-[9px] px-1.5 h-4">{t.unread}</Badge>}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </aside>

        <section className="border hairline rounded-2xl overflow-hidden flex flex-col min-h-0">
          {!active ? (
            <div className="flex-1 grid place-items-center text-sm text-muted-foreground">Select a conversation to start chatting.</div>
          ) : (
            <>
              <div className="p-4 border-b hairline flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary via-fuchsia-500 to-blue-500 grid place-items-center text-white text-sm font-semibold">{initials(activeThread?.otherName || active)}</div>
                <div>
                  <div className="font-medium">{activeThread?.otherName || active}</div>
                  <div className="text-xs text-muted-foreground">{active}</div>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-2 min-h-0">
                <AnimatePresence>
                  {messages.map((m) => {
                    const mine = m.fromEmail === me.email;
                    return (
                      <motion.div key={m.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-md rounded-2xl px-4 py-2 text-sm ${mine ? 'bg-gradient-to-br from-primary to-fuchsia-500 text-white' : 'bg-secondary'}`}>
                          <div className="whitespace-pre-wrap break-words">{m.text}</div>
                          <div className={`text-[10px] mt-0.5 ${mine ? 'text-white/70' : 'text-muted-foreground'}`}>{new Date(m.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
                <div ref={bottomRef} />
              </div>
              <form onSubmit={(e) => { e.preventDefault(); send(); }} className="p-3 border-t hairline flex gap-2">
                <Input value={text} onChange={e => setText(e.target.value)} placeholder="Write a message..." className="h-11" />
                <Button type="submit" disabled={sending || !text.trim()} className="rounded-full">{sending ? <Loader2 className="w-4 h-4 animate-spin"/> : <Send className="w-4 h-4" />}</Button>
              </form>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

export default function MessagesPage() {
  return <Suspense fallback={<div className="min-h-screen grid place-items-center text-muted-foreground text-sm">Loading...</div>}><MessagesInner /></Suspense>;
}
