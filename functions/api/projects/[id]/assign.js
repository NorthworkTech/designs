import { neon } from '@neondatabase/serverless';
import { currentUser } from '../../../_shared/auth.js';

// POST /api/projects/:id/assign { designer_email } — admin assigns a designer.
export async function onRequestPost({ request, env, params }) {
  const u = await currentUser(env, request);
  if (!u || u.role !== 'admin') return j(403);
  const body = await request.json().catch(() => ({}));
  const email = (body.designer_email || '').toString().toLowerCase().trim();
  if (!email) return j(400);
  const sql = neon(env.DATABASE_URL);
  const d = (await sql`SELECT id, role FROM users WHERE lower(email) = ${email} LIMIT 1`)[0];
  if (!d) return new Response(JSON.stringify({ error: 'designer_not_found', hint: 'They must sign in once before being assigned.' }), { status: 404, headers: { 'content-type': 'application/json' } });
  // Promote to designer if they aren't admin already.
  if (d.role === 'client') await sql`UPDATE users SET role = 'designer' WHERE id = ${d.id}`;
  await sql`UPDATE projects SET designer_user_id = ${d.id}, updated_at = now() WHERE id = ${params.id}`;
  return Response.json({ ok: true });
}
const j = (s) => new Response(JSON.stringify({ error: s }), { status: s, headers: { 'content-type': 'application/json' } });
