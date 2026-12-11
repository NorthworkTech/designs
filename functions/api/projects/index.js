import { neon } from '@neondatabase/serverless';
import { currentUser } from '../../_shared/auth.js';

const j = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json' } });

// GET /api/projects — role-aware list with activity counts.
export async function onRequestGet({ request, env }) {
  const u = await currentUser(env, request);
  if (!u) return j({ error: 'unauthorized' }, 401);
  const sql = neon(env.DATABASE_URL);
  let rows;
  if (u.role === 'admin') {
    rows = await sql`
      SELECT p.*, c.name AS client_name, c.email AS client_email, d.name AS designer_name,
        (SELECT count(*) FROM messages m WHERE m.project_id = p.id) AS message_count,
        (SELECT max(created_at) FROM messages m WHERE m.project_id = p.id) AS last_message_at,
        (SELECT count(*) FROM proofs pr WHERE pr.project_id = p.id) AS proofs_count,
        (SELECT count(*) FROM proof_comments pc JOIN proofs pr ON pr.id = pc.proof_id
           WHERE pr.project_id = p.id AND pc.resolved = false) AS open_comments,
        (SELECT count(*) FROM proofs pr WHERE pr.project_id = p.id AND pr.approved_at IS NULL) AS unapproved_proofs
      FROM projects p
      LEFT JOIN users c ON c.id = p.client_user_id
      LEFT JOIN users d ON d.id = p.designer_user_id
      ORDER BY p.updated_at DESC NULLS LAST, p.created_at DESC`;
  } else if (u.role === 'designer') {
    rows = await sql`
      SELECT p.*, c.name AS client_name,
        (SELECT count(*) FROM messages m WHERE m.project_id = p.id) AS message_count,
        (SELECT max(created_at) FROM messages m WHERE m.project_id = p.id) AS last_message_at,
        (SELECT count(*) FROM proofs pr WHERE pr.project_id = p.id) AS proofs_count,
        (SELECT count(*) FROM proof_comments pc JOIN proofs pr ON pr.id = pc.proof_id
           WHERE pr.project_id = p.id AND pc.resolved = false) AS open_comments,
        (SELECT count(*) FROM proofs pr WHERE pr.project_id = p.id AND pr.approved_at IS NULL) AS unapproved_proofs
      FROM projects p
      LEFT JOIN users c ON c.id = p.client_user_id
      WHERE p.designer_user_id = ${u.id} OR p.designer_user_id IS NULL
      ORDER BY p.updated_at DESC NULLS LAST, p.created_at DESC`;
  } else {
    rows = await sql`
      SELECT p.*,
        (SELECT count(*) FROM messages m WHERE m.project_id = p.id) AS message_count
      FROM projects p WHERE p.client_user_id = ${u.id}
      ORDER BY p.updated_at DESC NULLS LAST, p.created_at DESC`;
  }
  return j({ projects: rows });
}

// POST /api/projects — admin creates a project directly.
export async function onRequestPost({ request, env }) {
  const u = await currentUser(env, request);
  if (!u || u.role !== 'admin') return j({ error: 'forbidden' }, 403);
  const b = await request.json().catch(() => ({}));
  const title = (b.title || '').toString().trim().slice(0, 160);
  if (!title) return j({ error: 'title_required' }, 400);
  const sql = neon(env.DATABASE_URL);

  let clientId = null;
  if (b.client_email) {
    const cu = (await sql`SELECT id FROM users WHERE lower(email) = ${b.client_email.toLowerCase().trim()} LIMIT 1`)[0];
    clientId = cu ? cu.id : null;
  }
  let designerId = null;
  if (b.designer_email) {
    const du = (await sql`SELECT id FROM users WHERE lower(email) = ${b.designer_email.toLowerCase().trim()} LIMIT 1`)[0];
    designerId = du ? du.id : null;
  }
  const priority = ['low', 'normal', 'high'].includes(b.priority) ? b.priority : 'normal';
  const valueCents = Number.isFinite(+b.value) && +b.value > 0 ? Math.round(+b.value * 100) : null;
  const due = b.due_date ? b.due_date : null;

  const proj = (await sql`
    INSERT INTO projects (client_user_id, designer_user_id, title, service, status, priority, value_cents, due_date)
    VALUES (${clientId}, ${designerId}, ${title}, ${b.service || null}, 'brief', ${priority}, ${valueCents}, ${due})
    RETURNING id`)[0];
  return j({ ok: true, project_id: proj.id });
}
