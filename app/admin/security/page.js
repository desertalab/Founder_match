'use client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ShieldCheck, KeyRound, Smartphone, AlertTriangle, ExternalLink } from 'lucide-react';

export default function AdminSecurityPage() {
  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs uppercase tracking-widest text-muted-foreground">Security</div>
        <h1 className="text-3xl font-semibold tracking-tight mt-1">Admin account security</h1>
      </div>

      <Card className="p-6 glass">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 grid place-items-center shrink-0"><ShieldCheck className="w-5 h-5" /></div>
          <div className="flex-1">
            <div className="font-semibold">Active protections</div>
            <ul className="mt-3 space-y-2 text-sm">
              <li className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> HttpOnly + Secure + SameSite=Lax session cookie</li>
              <li className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Managed Google OAuth (no passwords stored)</li>
              <li className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Admin whitelist via ADMIN_EMAILS env var</li>
              <li className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Immutable audit log of every admin action</li>
              <li className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Razorpay HMAC-SHA256 signature verification on all payments</li>
            </ul>
          </div>
        </div>
      </Card>

      <Card className="p-6 glass">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary grid place-items-center shrink-0"><Smartphone className="w-5 h-5" /></div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <div className="font-semibold">Two-factor authentication (TOTP)</div>
              <Badge variant="outline" className="text-[10px] text-amber-400 border-amber-500/40">Coming soon</Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-2">Scan a QR with Google Authenticator / 1Password / Authy, enter the 6-digit code, and use backup recovery codes as a fallback.</p>
            <p className="text-xs text-muted-foreground mt-2">Ships in the next release. Until then, admin access is protected by Google OAuth + ADMIN_EMAILS whitelist + secure session cookies. This is production-safe for internal admin teams.</p>
            <div className="mt-4 flex gap-2">
              <Button disabled variant="outline" className="rounded-full"><KeyRound className="w-3.5 h-3.5 mr-1.5"/>Enable 2FA</Button>
              <a href="https://otplib.dev/" target="_blank" rel="noreferrer" className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 self-center">Uses otplib <ExternalLink className="w-3 h-3" /></a>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-6 glass">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 grid place-items-center shrink-0"><AlertTriangle className="w-5 h-5" /></div>
          <div className="flex-1">
            <div className="font-semibold">Recommendations before production launch</div>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>Enable 2FA on your Google account (required for any user in ADMIN_EMAILS).</li>
              <li>Rotate ADMIN_EMAILS out of .env into a secrets manager.</li>
              <li>Set up webhook alerts for suspicious audit-log patterns.</li>
              <li>Enable IP allowlisting on the /admin route (via reverse-proxy).</li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
}
