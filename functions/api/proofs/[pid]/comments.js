import { neon } from '@neondatabase/serverless';
import { currentUser } from '../../../_shared/auth.js';

async function loadProof(env, request, pid) {
  const u = await currentUser(env, request);
  if (!u) return { err: 401 };
  const sql = neon(env.DATABASE_URL);
  const pr = (await sql`
    SELECT pr.id, p.designer_user_id, p.client_user_id
    FROM proofs pr JOIN projects p ON p.id = pr.project_id WHERE pr.id = ${pid}`)[0];
  if (!pr) return { err: 404 };
  const participant = u.role === 'admin' || pr.designer_user_id === u.id || pr.client_user_id === u.id;
  return { u, sql, participant };
}
const clamp = (v) => { const n = Number(v); return isFinite(n) ? Math.max(0, Math.min(100, n)) : null; };

// GET pinned comments / POST a pin { x, y, body } (percentages 0–100).
export async function onRequestGet({ request, env, params }) {
  const c = await loadProof(env, request, params.pid);
  if (c.err) return j(c.err);
  if (!c.participant) return j(403);
  const comments = await c.sql`
    SELECT pc.id, pc.x, pc.y, pc.body, pc.resolved, pc.created_at, u.name AS author_name, u.role AS author_role
    FROM proof_comments pc LEFT JOIN users u ON u.id = pc.author_user_id
    WHERE pc.proof_id = ${params.pid} ORDER BY pc.created_at`;
  return Response.json({ comments });
}

export async function onRequestPost({ request, env, params }) {
  const c = await loadProof(env, request, params.pid);
  if (c.err) return j(c.err);
  if (!c.participant) return j(403);
  const body = await request.json().catch(() => ({}));
  const text = (body.body || '').toString().trim().slice(0, 1000);
  if (!text) return j(400);
  const row = (await c.sql`
    INSERT INTO proof_comments (proof_id, author_user_id, x, y, body)
    VALUES (${params.pid}, ${c.u.id}, ${clamp(body.x)}, ${clamp(body.y)}, ${text})
    RETURNING id, x, y, body, resolved, created_at`)[0];
  return Response.json({ ok: true, comment: { ...row, author_name: c.u.name, author_role: c.u.role } });
}
const j = (s) => new Response(JSON.stringify({ error: s }), { status: s, headers: { 'content-type': 'application/json' } });
