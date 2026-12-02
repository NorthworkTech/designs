import { STATE_COOKIE, ACCOUNT_SSO, cookie, randomState } from '../../_shared/auth.js';

// GET /api/auth/login — start "Sign in with Northwork".
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  if (!env.NORTHDRAFT_SSO_SECRET) {
    return new Response('Sign in is not configured yet.', { status: 503 });
  }
  const state = randomState();
  const ret = `${url.origin}/api/auth/callback`;
  const target = `${ACCOUNT_SSO}?return=${encodeURIComponent(ret)}&state=${encodeURIComponent(state)}`;
  return new Response(null, {
    status: 302,
    headers: {
      Location: target,
      'Set-Cookie': cookie(STATE_COOKIE, state, 900, url.protocol === 'https:'),
    },
  });
}
