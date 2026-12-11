import { neon } from '@neondatabase/serverless';
import { currentUser } from '../../_shared/auth.js';

// GET /api/admin/requests — admin-only inbox of submitted requests.
export async function onRequestGet({ request, env }) {
  const u = await currentUser(env, request);
  if (!u || u.role !== 'admin') {
    return new Response(JSON.stringify({ error: 'forbidden' }), { status: 403, headers: { 'content-type': 'application/json' } });
  }
  const sql = neon(env.DATABASE_URL);
  const rows = await sql`
    SELECT id, name, email, service, source, estimate, details, status, project_id, created_at
    FROM requests ORDER BY created_at DESC LIMIT 200`;
  return Response.json({ requests: rows });
}

// POST /api/admin/requests { id, status } — archive or reopen a request (admin only).
export async function onRequestPost({ request, env }) {
  const u = await currentUser(env, request);
  if (!u || u.role !== 'admin') {
    return new Response(JSON.stringify({ error: 'forbidden' }), { status: 403, headers: { 'content-type': 'application/json' } });
  }
  const b = await request.json().catch(() => ({}));
  if (!b.id || !['new', 'archived'].includes(b.status)) {
    return new Response(JSON.stringify({ error: 'bad_request' }), { status: 400, headers: { 'content-type': 'application/json' } });
  }
  const sql = neon(env.DATABASE_URL);
  // Never un-convert a converted request; only toggle between new and archived.
  await sql`UPDATE requests SET status = ${b.status} WHERE id = ${b.id} AND status IN ('new', 'archived')`;
  return Response.json({ ok: true });
}
