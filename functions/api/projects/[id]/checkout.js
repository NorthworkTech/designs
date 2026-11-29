import { neon } from '@neondatabase/serverless';
import { currentUser } from '../../../_shared/auth.js';

// POST /api/projects/:id/checkout — create a Stripe kickoff payment session.
// Inert until STRIPE_SECRET_KEY is configured (#16).
export async function onRequestPost({ request, env, params }) {
  const u = await currentUser(env, request);
  if (!u) return j(401);
  if (!env.STRIPE_SECRET_KEY) return Response.json({ configured: false });

  const sql = neon(env.DATABASE_URL);
  const p = (await sql`SELECT title, client_user_id, designer_user_id FROM projects WHERE id = ${params.id}`)[0];
  if (!p) return j(404);
  if (!(u.role === 'admin' || p.designer_user_id === u.id || p.client_user_id === u.id)) return j(403);

  const url = new URL(request.url);
  const amount = parseInt(env.STRIPE_KICKOFF_AMOUNT || '10000', 10);
  const form = new URLSearchParams();
  form.set('mode', 'payment');
  form.set('success_url', `${url.origin}/portal?paid=1`);
  form.set('cancel_url', `${url.origin}/portal`);
  form.set('line_items[0][quantity]', '1');
  form.set('line_items[0][price_data][currency]', env.STRIPE_CURRENCY || 'usd');
  form.set('line_items[0][price_data][unit_amount]', String(amount));
  form.set('line_items[0][price_data][product_data][name]', `Project kickoff — ${p.title}`);

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });
  const data = await res.json();
  if (!res.ok) return Response.json({ configured: true, error: (data.error && data.error.message) || 'stripe_error' }, { status: 500 });
  return Response.json({ configured: true, url: data.url });
}
const j = (s) => new Response(JSON.stringify({ error: s }), { status: s, headers: { 'content-type': 'application/json' } });
