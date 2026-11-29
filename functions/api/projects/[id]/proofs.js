import { neon } from '@neondatabase/serverless';
import { currentUser } from '../../../_shared/auth.js';

// GET proofs for a project (participants) / POST a new proof version (admin or designer).
async function load(env, request, id) {
  const u = await currentUser(env, request);
  if (!u) return { err: 401 };
  const sql = neon(env.DATABASE_URL);
  const p = (await sql`SELECT designer_user_id, client_user_id FROM projects WHERE id = ${id}`)[0];
  if (!p) return { err: 404 };
  const participant = u.role === 'admin' || p.designer_user_id === u.id || p.client_user_id === u.id;
  return { u, sql, participant, manage: u.role === 'admin' || p.designer_user_id === u.id };
}

export async function onRequestGet({ request, env, params }) {
  const c = await load(env, request, params.id);
  if (c.err) return j(c.err);
  if (!c.participant) return j(403);
  const proofs = await c.sql`SELECT id, version, title, image_url, approved_at, created_at FROM proofs WHERE project_id = ${params.id} ORDER BY version DESC`;
  return Response.json({ proofs });
}

export async function onRequestPost({ request, env, params }) {
  const c = await load(env, request, params.id);
  if (c.err) return j(c.err);
  if (!c.manage) return j(403);
  const body = await request.json().catch(() => ({}));
  const url = (body.image_url || '').toString().trim().slice(0, 2000);
  const title = (body.title || '').toString().trim().slice(0, 160);
  if (!/^https?:\/\//i.test(url)) return j(400);
  const maxv = (await c.sql`SELECT COALESCE(MAX(version), 0) AS v FROM proofs WHERE project_id = ${params.id}`)[0].v;
  await c.sql`INSERT INTO proofs (project_id, version, title, image_url, created_by) VALUES (${params.id}, ${maxv + 1}, ${title}, ${url}, ${c.u.id})`;
  return Response.json({ ok: true, version: maxv + 1 });
}
const j = (s) => new Response(JSON.stringify({ error: s }), { status: s, headers: { 'content-type': 'application/json' } });
