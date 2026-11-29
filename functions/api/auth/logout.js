import { SESSION_COOKIE, cookie } from '../../_shared/auth.js';

// POST /api/auth/logout — clear the session cookie.
export async function onRequestPost({ request }) {
  const url = new URL(request.url);
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'content-type': 'application/json', 'Set-Cookie': cookie(SESSION_COOKIE, '', 0, url.protocol === 'https:') },
  });
}
