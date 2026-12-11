import { neon } from '@neondatabase/serverless';
import { currentUser } from '../../../_shared/auth.js';

const j = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json' } });

// POST /api/projects/:id/claim { release? }
// Self-claim model: any designer (or admin) claims an unassigned project; first to claim takes it.
// release: the assigned designer or an admin unclaims it, reopening it for others.
export async function onRequestPost({ request, env, params }) {
  const u = await currentUser(env, request);
  if (!u) return j({ error: 'unauthorized' }, 401);
  if (!(u.role === 'admin' || u.role === 'designer')) return j({ error: 'forbidden' }, 403);
  const sql = neon(env.DATABASE_URL);
  const p = (await sql`SELECT designer_user_id FROM projects WHERE id = ${params.id}`)[0];
  if (!p) return j({ error: 'not_found' }, 404);

  const b = await request.json().catch(() => ({}));

  if (b.release) {
    if (!(u.role === 'admin' || p.designer_user_id === u.id)) return j({ error: 'forbidden' }, 403);
    await sql`UPDATE projects SET designer_user_id = NULL, updated_at = now() WHERE id = ${params.id}`;
    return j({ ok: true, released: true });
  }

  if (p.designer_user_id && p.designer_user_id !== u.id) {
    const who = (await sql`SELECT name FROM users WHERE id = ${p.designer_user_id}`)[0];
    return j({ ok: false, already_claimed: true, designer_name: who ? who.name : null }, 409);
  }
  // Atomic claim: only succeeds if still unassigned.
  const done = await sql`UPDATE projects SET designer_user_id = ${u.id}, updated_at = now()
    WHERE id = ${params.id} AND designer_user_id IS NULL RETURNING id`;
  if (done.length === 0 && p.designer_user_id !== u.id) {
    return j({ ok: false, already_claimed: true }, 409);
  }
  return j({ ok: true, claimed: true, designer_name: u.name });
}
