import { neon } from '@neondatabase/serverless';
import { currentUser } from '../../_shared/auth.js';

// GET /api/files/:id — stream a deliverable from R2 (or redirect to an external URL),
// access-controlled to the project's participants. ?dl=1 forces a download.
export async function onRequestGet({ request, env, params }) {
  const u = await currentUser(env, request);
  if (!u) return new Response('Unauthorized', { status: 401 });
  const sql = neon(env.DATABASE_URL);
  const f = (await sql`
    SELECT f.name, f.url, f.r2_key, p.designer_user_id, p.client_user_id
    FROM files f JOIN projects p ON p.id = f.project_id
    WHERE f.id = ${params.id}`)[0];
  if (!f) return new Response('Not found', { status: 404 });
  const ok = u.role === 'admin' || f.designer_user_id === u.id || f.client_user_id === u.id;
  if (!ok) return new Response('Forbidden', { status: 403 });

  if (!f.r2_key) {
    if (f.url) return Response.redirect(f.url, 302);
    return new Response('Not found', { status: 404 });
  }
  if (!env.FILES_BUCKET) return new Response('Storage not configured', { status: 503 });
  const obj = await env.FILES_BUCKET.get(f.r2_key);
  if (!obj) return new Response('Not found', { status: 404 });

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('etag', obj.httpEtag);
  headers.set('cache-control', 'private, max-age=300');
  const dl = new URL(request.url).searchParams.get('dl');
  const fname = (f.name || 'file').replace(/["\\\r\n]/g, '_');
  headers.set('content-disposition', `${dl ? 'attachment' : 'inline'}; filename="${fname}"`);
  return new Response(obj.body, { headers });
}

// DELETE /api/files/:id — remove a deliverable (admin or the assigned designer).
export async function onRequestDelete({ request, env, params }) {
  const u = await currentUser(env, request);
  if (!u) return new Response('Unauthorized', { status: 401 });
  const sql = neon(env.DATABASE_URL);
  const f = (await sql`
    SELECT f.r2_key, p.designer_user_id
    FROM files f JOIN projects p ON p.id = f.project_id
    WHERE f.id = ${params.id}`)[0];
  if (!f) return new Response('Not found', { status: 404 });
  if (!(u.role === 'admin' || f.designer_user_id === u.id)) return new Response('Forbidden', { status: 403 });
  if (f.r2_key && env.FILES_BUCKET) { try { await env.FILES_BUCKET.delete(f.r2_key); } catch { /* ignore */ } }
  await sql`DELETE FROM files WHERE id = ${params.id}`;
  return Response.json({ ok: true });
}
