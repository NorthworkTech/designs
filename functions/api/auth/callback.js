import { neon } from '@neondatabase/serverless';
import { STATE_COOKIE, verify, cookie, readCookie, safeEqual, adminEmails, issueSessionCookie } from '../../_shared/auth.js';

// GET /api/auth/callback?token=... — verify the Northwork token, upsert the user, start a session.
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const secure = url.protocol === 'https:';
  const fail = (reason) =>
    new Response(null, { status: 302, headers: { Location: `/portal?error=${reason}`, 'Set-Cookie': cookie(STATE_COOKIE, '', 0, secure) } });

  if (!env.NORTHDRAFT_SSO_SECRET || !env.DATABASE_URL) return fail('setup');

  const stateCookie = readCookie(request, STATE_COOKIE);
  const tok = await verify(env.NORTHDRAFT_SSO_SECRET, url.searchParams.get('token') || '');
  if (!tok || tok.aud !== 'northdraft' || (tok.exp || 0) < Date.now()) return fail('expired');
  if (!stateCookie || !safeEqual(String(tok.state || ''), stateCookie)) return fail('state');

  const sub = String(tok.sub);
  const email = tok.email ? String(tok.email).toLowerCase().slice(0, 254) : null;
  const name = (tok.display_name || tok.name || tok.handle || 'Member').toString().slice(0, 120);
  const realName = (tok.real_name || tok.name || name).toString().slice(0, 120);

  const sql = neon(env.DATABASE_URL);
  const existing = (await sql`SELECT role FROM users WHERE northwork_sub = ${sub}`)[0];
  // Admin pinned by email config; existing designers keep their role; everyone else is a client.
  let role = 'client';
  if (email && adminEmails(env).includes(email)) role = 'admin';
  else if (existing && existing.role !== 'client') role = existing.role;

  await sql`
    INSERT INTO users (northwork_sub, email, name, role)
    VALUES (${sub}, ${email}, ${name}, ${role})
    ON CONFLICT (northwork_sub) DO UPDATE SET email = excluded.email, name = excluded.name, role = ${role}`;

  // Attach any earlier requests that match this email to the client's account.
  if (email) {
    await sql`
      UPDATE requests SET client_user_id = (SELECT id FROM users WHERE northwork_sub = ${sub})
      WHERE client_user_id IS NULL AND lower(email) = ${email}`;
  }

  const dest = role === 'admin' ? '/admin' : role === 'designer' ? '/designer' : '/portal';
  const headers = new Headers({ Location: dest });
  headers.append('Set-Cookie', await issueSessionCookie(env, url, sub, role));
  headers.append('Set-Cookie', cookie(STATE_COOKIE, '', 0, secure));
  return new Response(null, { status: 302, headers });
}
