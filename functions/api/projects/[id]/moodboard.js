import { neon } from '@neondatabase/serverless';
import { currentUser } from '../../../_shared/auth.js';

// Shared moodboard between client and designer: GET list / POST add (any participant).
async function load(env, request, id) {
  const u = await currentUser(env, request);
  if (!u) return { err: 401 };
  const sql = neon(env.DATABASE_URL);
  const p = (await sql`SELECT designer_user_id, client_user_id FROM projects WHERE id = ${id}`)[0];
  if (!p) return { err: 404 };
  const participant = u.role === 'admin' || p.designer_user_id === u.id || p.client_user_id === u.id;
  return { u, sql, participant };
}

export async function onRequestGet({ request, env, params }) {
  const c = await load(env, request, params.id);
  if (c.err) return j(c.err);
  if (!c.participant) return j(403);
  const items = await c.sql`
    SELECT m.id, m.image_url, m.note, m.created_at, u.name AS added_name
    FROM moodboard_items m LEFT JOIN users u ON u.id = m.added_by
    WHERE m.project_id = ${params.id} ORDER BY m.created_at DESC`;
  return Response.json({ items });
}

export async function onRequestPost({ request, env, params }) {
  const c = await load(env, request, params.id);
  if (c.err) return j(c.err);
  if (!c.participant) return j(403);
  const body = await request.json().catch(() => ({}));
  const url = (body.image_url || '').toString().trim().slice(0, 2000);
  const note = (body.note || '').toString().trim().slice(0, 300);
  if (!/^https?:\/\//i.test(url)) return j(400);
  await c.sql`INSERT INTO moodboard_items (project_id, added_by, image_url, note) VALUES (${params.id}, ${c.u.id}, ${url}, ${note})`;
  return Response.json({ ok: true });
}
const j = (s) => new Response(JSON.stringify({ error: s }), { status: s, headers: { 'content-type': 'application/json' } });
