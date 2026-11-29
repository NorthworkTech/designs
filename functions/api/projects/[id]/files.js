import { neon } from '@neondatabase/serverless';
import { currentUser } from '../../../_shared/auth.js';

// GET list (participants) / POST add (admin or designer) — final deliverables for a project.
async function load(env, request, id) {
  const u = await currentUser(env, request);
  if (!u) return { err: 401 };
  const sql = neon(env.DATABASE_URL);
  const p = (await sql`SELECT designer_user_id, client_user_id FROM projects WHERE id = ${id}`)[0];
  if (!p) return { err: 404 };
  const participant = u.role === 'admin' || p.designer_user_id === u.id || p.client_user_id === u.id;
  return { u, sql, p, participant, manage: u.role === 'admin' || p.designer_user_id === u.id };
}

export async function onRequestGet({ request, env, params }) {
  const c = await load(env, request, params.id);
  if (c.err) return j(c.err);
  if (!c.participant) return j(403);
  const files = await c.sql`SELECT id, name, url, kind, created_at FROM files WHERE project_id = ${params.id} AND url IS NOT NULL ORDER BY created_at DESC`;
  return Response.json({ files });
}

export async function onRequestPost({ request, env, params }) {
  const c = await load(env, request, params.id);
  if (c.err) return j(c.err);
  if (!c.manage) return j(403);
  const body = await request.json().catch(() => ({}));
  const name = (body.name || '').toString().trim().slice(0, 200);
  const url = (body.url || '').toString().trim().slice(0, 2000);
  const kind = (body.kind || 'file').toString().trim().slice(0, 40);
  if (!name || !/^https?:\/\//i.test(url)) return j(400);
  await c.sql`INSERT INTO files (project_id, name, url, kind, uploaded_by) VALUES (${params.id}, ${name}, ${url}, ${kind}, ${c.u.id})`;
  return Response.json({ ok: true });
}
const j = (s) => new Response(JSON.stringify({ error: s }), { status: s, headers: { 'content-type': 'application/json' } });
