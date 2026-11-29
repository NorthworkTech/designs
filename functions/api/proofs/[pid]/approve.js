import { neon } from '@neondatabase/serverless';
import { currentUser } from '../../../_shared/auth.js';

// POST /api/proofs/:pid/approve — the client (owner) or an admin approves a proof version.
export async function onRequestPost({ request, env, params }) {
  const u = await currentUser(env, request);
  if (!u) return j(401);
  const sql = neon(env.DATABASE_URL);
  const pr = (await sql`
    SELECT pr.id, p.id AS project_id, p.client_user_id
    FROM proofs pr JOIN projects p ON p.id = pr.project_id WHERE pr.id = ${params.pid}`)[0];
  if (!pr) return j(404);
  if (!(u.role === 'admin' || pr.client_user_id === u.id)) return j(403);
  await sql`UPDATE proofs SET approved_at = now() WHERE id = ${params.pid}`;
  return Response.json({ ok: true });
}
const j = (s) => new Response(JSON.stringify({ error: s }), { status: s, headers: { 'content-type': 'application/json' } });
