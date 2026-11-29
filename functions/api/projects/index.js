import { neon } from '@neondatabase/serverless';
import { currentUser } from '../../_shared/auth.js';

// GET /api/projects — role-aware list.
export async function onRequestGet({ request, env }) {
  const u = await currentUser(env, request);
  if (!u) return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: { 'content-type': 'application/json' } });
  const sql = neon(env.DATABASE_URL);
  let rows;
  if (u.role === 'admin') {
    rows = await sql`
      SELECT p.*, c.name AS client_name, d.name AS designer_name
      FROM projects p LEFT JOIN users c ON c.id = p.client_user_id LEFT JOIN users d ON d.id = p.designer_user_id
      ORDER BY p.created_at DESC`;
  } else if (u.role === 'designer') {
    rows = await sql`
      SELECT p.*, c.name AS client_name
      FROM projects p LEFT JOIN users c ON c.id = p.client_user_id
      WHERE p.designer_user_id = ${u.id} ORDER BY p.created_at DESC`;
  } else {
    rows = await sql`SELECT p.* FROM projects p WHERE p.client_user_id = ${u.id} ORDER BY p.created_at DESC`;
  }
  return Response.json({ projects: rows });
}
