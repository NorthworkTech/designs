// Sign in with Northwork — token verification + sessions for Northdraft.
// Matches NorthworkTech/bighappysmiley src/worker/auth.ts signing scheme.
import { neon } from '@neondatabase/serverless';

export const SESSION_COOKIE = 'nd_session';
export const STATE_COOKIE = 'nd_sso_state';
export const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
export const ACCOUNT_SSO = 'https://account.northwork.app/sso/northdraft';

function b64url(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64url(s) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
async function hmac(secret, data) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data))));
}
export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
export async function sign(secret, payload) {
  const body = b64url(new TextEncoder().encode(JSON.stringify(payload)));
  return `${body}.${await hmac(secret, body)}`;
}
export async function verify(secret, token) {
  if (!token) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig || !safeEqual(await hmac(secret, body), sig)) return null;
  try { return JSON.parse(new TextDecoder().decode(fromB64url(body))); } catch { return null; }
}

export function cookie(name, value, maxAgeSec, secure) {
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secure ? '; Secure' : ''}`;
}
export function readCookie(request, name) {
  const m = (request.headers.get('Cookie') || '').match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return m ? m[1] : null;
}
export function randomState() {
  const a = new Uint8Array(24);
  crypto.getRandomValues(a);
  return b64url(a);
}

// Admin is pinned to the owner's Northwork email(s) via config — never user-settable.
export function adminEmails(env) {
  return (env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
}

export async function issueSessionCookie(env, url, sub, role) {
  const value = await sign(env.NORTHDRAFT_SSO_SECRET, { u: sub, role, e: Date.now() + SESSION_MS });
  return cookie(SESSION_COOKIE, value, SESSION_MS / 1000, url.protocol === 'https:');
}

// The signed-in user for this request (role comes from the DB, the source of truth), or null.
export async function currentUser(env, request) {
  if (!env.NORTHDRAFT_SSO_SECRET || !env.DATABASE_URL) return null;
  const raw = readCookie(request, SESSION_COOKIE);
  if (!raw) return null;
  const data = await verify(env.NORTHDRAFT_SSO_SECRET, raw);
  if (!data || !data.u || (data.e || 0) < Date.now()) return null;
  const sql = neon(env.DATABASE_URL);
  const rows = await sql`SELECT id, northwork_sub, email, name, role FROM users WHERE northwork_sub = ${data.u}`;
  return rows[0] || null;
}
