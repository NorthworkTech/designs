import { neon } from '@neondatabase/serverless';
import { currentUser } from '../../../_shared/auth.js';

const j = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json' } });
const PRIORITIES = ['low', 'normal', 'high'];

// POST /api/projects/:id/meta { due_date?, priority?, value?, notes? }
// Admin or the assigned designer updates project metadata. Only provided fields change.
export async function onRequestPost({ request, env, params }) {
  const u = await currentUser(env, request);
  if (!u) return j({ error: 'unauthorized' }, 401);
  const sql = neon(env.DATABASE_URL);
  const p = (await sql`SELECT designer_user_id FROM projects WHERE id = ${params.id}`)[0];
  if (!p) return j({ error: 'not_found' }, 404);
  if (!(u.role === 'admin' || p.designer_user_id === u.id)) return j({ error: 'forbidden' }, 403);

  const b = await request.json().catch(() => ({}));
  if ('due_date' in b) {
    const due = b.due_date ? String(b.due_date).slice(0, 10) : null;
    await sql`UPDATE projects SET due_date = ${due}, updated_at = now() WHERE id = ${params.id}`;
  }
  if ('priority' in b && PRIORITIES.includes(b.priority)) {
    await sql`UPDATE projects SET priority = ${b.priority}, updated_at = now() WHERE id = ${params.id}`;
  }
  if ('value' in b) {
    const cents = Number.isFinite(+b.value) && +b.value >= 0 ? Math.round(+b.value * 100) : null;
    await sql`UPDATE projects SET value_cents = ${cents}, updated_at = now() WHERE id = ${params.id}`;
  }
  if ('notes' in b) {
    const notes = b.notes ? String(b.notes).slice(0, 4000) : null;
    await sql`UPDATE projects SET notes = ${notes}, updated_at = now() WHERE id = ${params.id}`;
  }
  const row = (await sql`SELECT due_date, priority, value_cents, notes FROM projects WHERE id = ${params.id}`)[0];
  return j({ ok: true, project: row });
}
