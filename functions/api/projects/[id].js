import { neon } from '@neondatabase/serverless';
import { currentUser } from '../../_shared/auth.js';

// GET /api/projects/:id — detail (project + messages), access-controlled.
export async function onRequestGet({ request, env, params }) {
  const u = await currentUser(env, request);
  if (!u) return err(401);
  const sql = neon(env.DATABASE_URL);
  const p = (await sql`
    SELECT p.*, c.name AS client_name, d.name AS designer_name
    FROM projects p LEFT JOIN users c ON c.id = p.client_user_id LEFT JOIN users d ON d.id = p.designer_user_id
    WHERE p.id = ${params.id}`)[0];
  if (!p) return err(404);
  if (!canAccess(u, p)) return err(403);
  const messages = await sql`
    SELECT m.id, m.body, m.created_at, u.name AS author_name, u.role AS author_role
    FROM messages m LEFT JOIN users u ON u.id = m.author_user_id
    WHERE m.project_id = ${params.id} ORDER BY m.created_at`;
  // The original request this project was converted from (the client's brief), if any.
  let brief = null;
  if (u.role === 'admin' || p.designer_user_id === u.id) {
    brief = (await sql`
      SELECT name, email, service, source, estimate, details, created_at
      FROM requests WHERE project_id = ${params.id} ORDER BY created_at LIMIT 1`)[0] || null;
  }
  return Response.json({ project: p, messages, brief });
}

export function canAccess(u, p) {
  return u.role === 'admin'
    || p.designer_user_id === u.id
    || p.client_user_id === u.id
    || (u.role === 'designer' && p.designer_user_id == null); // designers may view unclaimed projects to claim them
}
const err = (s) => new Response(JSON.stringify({ error: s }), { status: s, headers: { 'content-type': 'application/json' } });
