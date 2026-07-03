import { cookies } from 'next/headers';
import { getDb } from '@/lib/mongo';

// Emergent Managed Auth
export const AUTH_REDIRECT = 'https://auth.emergentagent.com/';
export const AUTH_SESSION_ENDPOINT = 'https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data';

export function getAdminEmails() {
  return (process.env.ADMIN_EMAILS || '')
    .split(',').map(e => e.trim().toLowerCase()).filter(Boolean);
}

export function isAdminEmail(email) {
  if (!email) return false;
  return getAdminEmails().includes(email.toLowerCase());
}

export async function getSessionToken() {
  const c = await cookies();
  return c.get('fm_session')?.value || null;
}

export async function getCurrentUser() {
  const token = await getSessionToken();
  if (!token) return null;
  try {
    const db = await getDb();
    const user = await db.collection('users').findOne({ sessionToken: token });
    if (!user) return null;
    const { _id, sessionToken, ...safe } = user;
    // Attach isAdmin computed field
    safe.isAdmin = safe.role === 'admin' || safe.role === 'superadmin' || isAdminEmail(safe.email);
    return safe;
  } catch {
    return null;
  }
}

export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) return null;
  return user;
}

export async function setSessionCookie(token) {
  const c = await cookies();
  c.set('fm_session', token, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  });
}

export async function clearSessionCookie() {
  const c = await cookies();
  c.delete('fm_session');
}
