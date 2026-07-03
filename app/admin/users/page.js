'use client';
import { useEffect, useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Loader2, Search, ShieldCheck, Ban, User as UserIcon } from 'lucide-react';

export default function AdminUsers() {
  const [users, setUsers] = useState(null);
  const [q, setQ] = useState('');
  const [saving, setSaving] = useState({});

  const load = async () => {
    const r = await fetch('/api/admin/users');
    const d = await r.json();
    setUsers(d.users || []);
  };
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    if (!users) return [];
    if (!q) return users;
    const t = q.toLowerCase();
    return users.filter(u => (u.name||'').toLowerCase().includes(t) || (u.email||'').toLowerCase().includes(t));
  }, [users, q]);

  const update = async (id, patch) => {
    setSaving(s => ({ ...s, [id]: true }));
    try {
      const r = await fetch(`/api/admin/users/${id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!r.ok) throw new Error('Failed');
      toast.success('User updated');
      await load();
    } catch (e) { toast.error(e.message); }
    finally { setSaving(s => ({ ...s, [id]: false })); }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-widest text-muted-foreground">Users</div>
        <h1 className="text-3xl font-semibold tracking-tight mt-1">Manage members</h1>
      </div>
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search name or email…" value={q} onChange={e => setQ(e.target.value)} className="pl-9 h-10" />
      </div>

      <Card className="glass overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-widest text-muted-foreground bg-secondary/40">
              <tr>
                <th className="text-left px-4 py-3">User</th>
                <th className="text-left px-4 py-3">Role</th>
                <th className="text-left px-4 py-3">Last login</th>
                <th className="text-left px-4 py-3">Joined</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {users === null && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin inline mr-2"/>Loading…</td></tr>}
              {users && filtered.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">No users.</td></tr>}
              {filtered.map((u) => (
                <tr key={u.id} className="border-t hairline hover:bg-secondary/20">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {u.picture ? <img src={u.picture} className="w-8 h-8 rounded-full" alt={u.name} /> : <div className="w-8 h-8 rounded-full bg-secondary grid place-items-center"><UserIcon className="w-4 h-4" /></div>}
                      <div>
                        <div className="font-medium">{u.name}</div>
                        <div className="text-xs text-muted-foreground">{u.email}</div>
                      </div>
                      {u.banned && <Badge variant="outline" className="text-red-400 border-red-400/40 text-[10px]"><Ban className="w-3 h-3 mr-1" />Banned</Badge>}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Select value={u.role || 'user'} onValueChange={(v) => update(u.id, { role: v })}>
                      <SelectTrigger className="h-8 w-32 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="user">User</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                        <SelectItem value="superadmin">Super Admin</SelectItem>
                        <SelectItem value="interviewer">Interviewer</SelectItem>
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">{u.lastLogin ? new Date(u.lastLogin).toLocaleString() : '—'}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="outline" disabled={saving[u.id]}
                      onClick={() => update(u.id, { banned: !u.banned })}
                      className={u.banned ? '' : 'text-red-400 hover:text-red-400'}>
                      {u.banned ? 'Unban' : <><Ban className="w-3.5 h-3.5 mr-1.5" />Ban</>}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
