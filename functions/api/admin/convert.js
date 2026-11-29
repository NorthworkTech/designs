import { neon } from '@neondatabase/serverless';
import { currentUser } from '../../_shared/auth.js';

// POST /api/admin/convert { request_id, title? } — turn a request into a project (admin only).
export async function onRequestPost({ request, env }) {
  const u = await currentUser(env, request);
  if (!u || u.role !== 'admin') return deny(403);
  const body = await request.json().catch(() => ({}));
  if (!body.request_id) return deny(400);

  const sql = neon(env.DATABASE_URL);
  const req = (await sql`SELECT * FROM requests WHERE id = ${body.request_id}`)[0];
  if (!req) return deny(404);

  let clientId = null;
  if (req.email) {
    const cu = (await sql`SELECT id FROM users WHERE lower(email) = ${req.email.toLowerCase()} LIMIT 1`)[0];
    clientId = cu ? cu.id : null;
  }
  const title = (body.title || req.service || 'New project').toString().slice(0, 160);
  const proj = (await sql`
    INSERT INTO projects (client_user_id, title, service, status)
    VALUES (${clientId}, ${title}, ${req.service}, 'brief') RETURNING id`)[0];
  await sql`UPDATE requests SET status = 'converted', project_id = ${proj.id}, client_user_id = ${clientId} WHERE id = ${body.request_id}`;
  return Response.json({ ok: true, project_id: proj.id });
}

const deny = (s) => new Response(JSON.stringify({ error: s === 403 ? 'forbidden' : s === 404 ? 'not_found' : 'bad_request' }), { status: s, headers: { 'content-type': 'application/json' } });
