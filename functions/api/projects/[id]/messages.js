import { neon } from '@neondatabase/serverless';
import { currentUser } from '../../../_shared/auth.js';

// POST /api/projects/:id/messages { body } — any participant (admin, assigned designer, owning client).
export async function onRequestPost({ request, env, params }) {
  const u = await currentUser(env, request);
  if (!u) return j(401);
  const body = await request.json().catch(() => ({}));
  const text = (body.body || '').toString().trim().slice(0, 4000);
  if (!text) return j(400);
  const sql = neon(env.DATABASE_URL);
  const p = (await sql`SELECT designer_user_id, client_user_id FROM projects WHERE id = ${params.id}`)[0];
  if (!p) return j(404);
  if (!(u.role === 'admin' || p.designer_user_id === u.id || p.client_user_id === u.id)) return j(403);
  const row = (await sql`
    INSERT INTO messages (project_id, author_user_id, body) VALUES (${params.id}, ${u.id}, ${text})
    RETURNING id, body, created_at`)[0];
  await sql`UPDATE projects SET updated_at = now() WHERE id = ${params.id}`;
  return Response.json({ ok: true, message: { ...row, author_name: u.name, author_role: u.role } });
}
const j = (s) => new Response(JSON.stringify({ error: s }), { status: s, headers: { 'content-type': 'application/json' } });
