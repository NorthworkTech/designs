import { neon } from '@neondatabase/serverless';
import { currentUser } from '../../../_shared/auth.js';

const MAX_BYTES = 50 * 1024 * 1024; // 50 MB per upload
const j = (s) => new Response(JSON.stringify({ error: s }), { status: s, headers: { 'content-type': 'application/json' } });

function guessKind(name = '', type = '') {
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (['svg', 'ai', 'eps', 'pdf'].includes(ext)) return ext;
  if (['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext)) return 'image';
  if (['zip', 'rar', '7z'].includes(ext)) return 'zip';
  if (type.startsWith('image/')) return 'image';
  return ext || 'file';
}

async function load(env, request, id) {
  const u = await currentUser(env, request);
  if (!u) return { err: 401 };
  const sql = neon(env.DATABASE_URL);
  const p = (await sql`SELECT designer_user_id, client_user_id FROM projects WHERE id = ${id}`)[0];
  if (!p) return { err: 404 };
  const participant = u.role === 'admin' || p.designer_user_id === u.id || p.client_user_id === u.id;
  return { u, sql, p, participant, manage: u.role === 'admin' || p.designer_user_id === u.id };
}

export async function onRequestGet({ request, env, params }) {
  const c = await load(env, request, params.id);
  if (c.err) return j(c.err);
  if (!c.participant) return j(403);
  const files = await c.sql`
    SELECT id, name, url, kind, size, r2_key, created_at
    FROM files WHERE project_id = ${params.id} AND (url IS NOT NULL OR r2_key IS NOT NULL)
    ORDER BY created_at DESC`;
  return Response.json({ files });
}

export async function onRequestPost({ request, env, params }) {
  const c = await load(env, request, params.id);
  if (c.err) return j(c.err);
  if (!c.manage) return j(403);

  const ct = request.headers.get('content-type') || '';

  // Real file upload → R2.
  if (ct.includes('multipart/form-data')) {
    if (!env.FILES_BUCKET) return new Response(JSON.stringify({ error: 'storage_not_configured' }), { status: 503, headers: { 'content-type': 'application/json' } });
    const form = await request.formData().catch(() => null);
    const file = form && form.get('file');
    if (!file || typeof file === 'string') return j(400);
    if (file.size > MAX_BYTES) return new Response(JSON.stringify({ error: 'too_large', max_mb: 50 }), { status: 413, headers: { 'content-type': 'application/json' } });
    const rawName = (form.get('name') || file.name || 'file').toString().trim().slice(0, 200) || 'file';
    const kind = (form.get('kind') || guessKind(file.name, file.type)).toString().trim().slice(0, 40);
    const safe = (file.name || 'file').replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 100);
    const key = `${params.id}/${crypto.randomUUID()}-${safe}`;
    await env.FILES_BUCKET.put(key, file.stream(), {
      httpMetadata: { contentType: file.type || 'application/octet-stream' },
    });
    const row = (await c.sql`
      INSERT INTO files (project_id, name, kind, r2_key, size, uploaded_by)
      VALUES (${params.id}, ${rawName}, ${kind}, ${key}, ${file.size}, ${c.u.id})
      RETURNING id`)[0];
    return Response.json({ ok: true, id: row.id });
  }

  // Add by URL (link to an externally hosted file).
  const body = await request.json().catch(() => ({}));
  const name = (body.name || '').toString().trim().slice(0, 200);
  const url = (body.url || '').toString().trim().slice(0, 2000);
  const kind = (body.kind || 'file').toString().trim().slice(0, 40);
  if (!name || !/^https?:\/\//i.test(url)) return j(400);
  await c.sql`INSERT INTO files (project_id, name, url, kind, uploaded_by) VALUES (${params.id}, ${name}, ${url}, ${kind}, ${c.u.id})`;
  return Response.json({ ok: true });
}
