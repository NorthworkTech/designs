import { neon } from '@neondatabase/serverless';
import { currentUser } from '../_shared/auth.js';

// GET /api/reviews — public, approved reviews (for the website).
// POST /api/reviews { rating, body, project_id? } — a signed-in client submits a review (pending).
export async function onRequestGet({ env }) {
  if (!env.DATABASE_URL) return Response.json({ reviews: [] });
  const sql = neon(env.DATABASE_URL);
  const rows = await sql`
    SELECT author_name, rating, body, created_at FROM reviews
    WHERE status = 'approved' ORDER BY created_at DESC LIMIT 12`;
  return Response.json({ reviews: rows });
}

export async function onRequestPost({ request, env }) {
  const u = await currentUser(env, request);
  if (!u) return j(401);
  const body = await request.json().catch(() => ({}));
  const rating = Math.max(1, Math.min(5, parseInt(body.rating, 10) || 5));
  const text = (body.body || '').toString().trim().slice(0, 2000);
  if (!text) return j(400);
  const sql = neon(env.DATABASE_URL);
  let projectId = null;
  if (body.project_id) {
    const p = (await sql`SELECT id FROM projects WHERE id = ${body.project_id} AND client_user_id = ${u.id}`)[0];
    projectId = p ? p.id : null;
  }
  await sql`
    INSERT INTO reviews (project_id, client_user_id, author_name, rating, body)
    VALUES (${projectId}, ${u.id}, ${u.name}, ${rating}, ${text})`;
  return Response.json({ ok: true });
}
const j = (s) => new Response(JSON.stringify({ error: s }), { status: s, headers: { 'content-type': 'application/json' } });
