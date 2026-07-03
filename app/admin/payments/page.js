'use client';
import { useEffect, useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Loader2, Search, IndianRupee } from 'lucide-react';

const COLORS = {
  paid: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  created: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
  failed: 'text-red-400 bg-red-500/10 border-red-500/30',
};

export default function AdminPayments() {
  const [payments, setPayments] = useState(null);
  const [q, setQ] = useState('');
  useEffect(() => { fetch('/api/admin/payments').then(r => r.json()).then(d => setPayments(d.payments||[])); }, []);

  const filtered = useMemo(() => {
    if (!payments) return [];
    if (!q) return payments;
    const t = q.toLowerCase();
    return payments.filter(p => (p.email||'').toLowerCase().includes(t) || (p.razorpayOrderId||'').toLowerCase().includes(t) || (p.invoiceNumber||'').toLowerCase().includes(t));
  }, [payments, q]);

  const totalPaid = payments ? payments.filter(p => p.status === 'paid').reduce((s, p) => s + (p.amount || 0), 0) / 100 : 0;

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-widest text-muted-foreground">Payments</div>
        <h1 className="text-3xl font-semibold tracking-tight mt-1">Razorpay transactions</h1>
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        <Card className="p-5 glass"><div className="text-[10px] uppercase tracking-widest text-muted-foreground">Paid revenue</div><div className="text-3xl font-semibold mt-1">₹{totalPaid.toLocaleString('en-IN')}</div></Card>
        <Card className="p-5 glass"><div className="text-[10px] uppercase tracking-widest text-muted-foreground">Orders</div><div className="text-3xl font-semibold mt-1">{payments?.length || 0}</div></Card>
        <Card className="p-5 glass"><div className="text-[10px] uppercase tracking-widest text-muted-foreground">Successful</div><div className="text-3xl font-semibold mt-1">{payments?.filter(p => p.status === 'paid').length || 0}</div></Card>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search email, order id or invoice…" value={q} onChange={e => setQ(e.target.value)} className="pl-9 h-10" />
      </div>

      <Card className="glass overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-widest text-muted-foreground bg-secondary/40">
              <tr>
                <th className="text-left px-4 py-3">Invoice</th>
                <th className="text-left px-4 py-3">Order</th>
                <th className="text-left px-4 py-3">Email</th>
                <th className="text-left px-4 py-3">Category</th>
                <th className="text-right px-4 py-3">Amount</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-left px-4 py-3">Paid at</th>
              </tr>
            </thead>
            <tbody>
              {payments === null && <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2"/>Loading…</td></tr>}
              {payments && filtered.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">No payments.</td></tr>}
              {filtered.map((p) => (
                <tr key={p.id} className="border-t hairline hover:bg-secondary/20">
                  <td className="px-4 py-3 font-mono text-[11px]">{p.invoiceNumber || '—'}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground">{p.razorpayOrderId}</td>
                  <td className="px-4 py-3 text-xs">{p.email}</td>
                  <td className="px-4 py-3 text-xs max-w-[240px] truncate">{p.category}</td>
                  <td className="px-4 py-3 text-right font-mono">₹{((p.amount||0)/100).toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3"><Badge variant="outline" className={`${COLORS[p.status] || ''} border`}>{p.status}</Badge></td>
                  <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">{p.paidAt ? new Date(p.paidAt).toLocaleString() : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
