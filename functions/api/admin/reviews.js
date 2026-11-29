import { neon } from '@neondatabase/serverless';
import { currentUser } from '../../_shared/auth.js';

// GET /api/admin/reviews — all reviews (admin). POST { id, status } — moderate.
export async function onRequestGet({ request, env }) {
  const u = await currentUser(env, request);
  if (!u || u.role !== 'admin') return j(403);
  const sql = neon(env.DATABASE_URL);
  const rows = await sql`SELECT id, author_name, rating, body, status, created_at FROM reviews ORDER BY created_at DESC LIMIT 200`;
  return Response.json({ reviews: rows });
}

export async function onRequestPost({ request, env }) {
  const u = await currentUser(env, request);
  if (!u || u.role !== 'admin') return j(403);
  const body = await request.json().catch(() => ({}));
  if (!body.id || !['pending', 'approved', 'hidden'].includes(body.status)) return j(400);
  const sql = neon(env.DATABASE_URL);
  await sql`UPDATE reviews SET status = ${body.status} WHERE id = ${body.id}`;
  return Response.json({ ok: true });
}
const j = (s) => new Response(JSON.stringify({ error: s }), { status: s, headers: { 'content-type': 'application/json' } });
