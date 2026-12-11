import { neon } from '@neondatabase/serverless';
import { currentUser } from '../../../_shared/auth.js';

// POST /api/projects/:id/revision { delta? } — admin or assigned designer logs a major revision.
// (Interim: counted in Northdraft's DB. Will sync with the Designer Portal revision log when its API exists.)
export async function onRequestPost({ request, env, params }) {
  const u = await currentUser(env, request);
  if (!u) return j(401);
  const body = await request.json().catch(() => ({}));
  const delta = body.delta === -1 ? -1 : 1;
  const sql = neon(env.DATABASE_URL);
  const p = (await sql`SELECT designer_user_id, revisions_used, revisions_included FROM projects WHERE id = ${params.id}`)[0];
  if (!p) return j(404);
  if (!(u.role === 'admin' || p.designer_user_id === u.id)) return j(403);
  const next = Math.max(0, (p.revisions_used || 0) + delta);
  await sql`UPDATE projects SET revisions_used = ${next}, updated_at = now() WHERE id = ${params.id}`;
  return Response.json({ ok: true, revisions_used: next, revisions_included: p.revisions_included });
}
const j = (s) => new Response(JSON.stringify({ error: s }), { status: s, headers: { 'content-type': 'application/json' } });
