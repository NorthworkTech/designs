import { neon } from '@neondatabase/serverless';
import { currentUser } from '../../../_shared/auth.js';

const STATUSES = ['brief', 'concepts', 'revisions', 'final', 'delivered'];

// POST /api/projects/:id/status { status } — admin or the assigned designer.
export async function onRequestPost({ request, env, params }) {
  const u = await currentUser(env, request);
  if (!u) return j(401);
  const body = await request.json().catch(() => ({}));
  if (!STATUSES.includes(body.status)) return j(400);
  const sql = neon(env.DATABASE_URL);
  const p = (await sql`SELECT designer_user_id FROM projects WHERE id = ${params.id}`)[0];
  if (!p) return j(404);
  if (!(u.role === 'admin' || p.designer_user_id === u.id)) return j(403);
  await sql`UPDATE projects SET status = ${body.status}, updated_at = now() WHERE id = ${params.id}`;
  return Response.json({ ok: true, status: body.status });
}
const j = (s) => new Response(JSON.stringify({ error: s }), { status: s, headers: { 'content-type': 'application/json' } });
