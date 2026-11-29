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
    SELECT id, name, email, service, source, estimate, details, status, created_at
    FROM requests ORDER BY created_at DESC LIMIT 200`;
  return Response.json({ requests: rows });
}
