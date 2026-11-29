import { neon } from '@neondatabase/serverless';

// POST /api/requests — capture a brief, contact, or quote request into Neon.
export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const body = await request.json();
    const name = (body.name || '').toString().slice(0, 200);
    const email = (body.email || '').toString().slice(0, 200);
    const service = (body.service || '').toString().slice(0, 120);
    const source = ['brief', 'contact', 'quote'].includes(body.source) ? body.source : 'brief';
    const estimate = body.estimate ? body.estimate.toString().slice(0, 120) : null;
    const details = typeof body.details === 'object' && body.details ? body.details : {};

    if (!env.DATABASE_URL) {
      return json({ ok: false, error: 'not_configured' }, 503);
    }

    const sql = neon(env.DATABASE_URL);
    const rows = await sql`
      INSERT INTO requests (name, email, service, source, estimate, details)
      VALUES (${name}, ${email}, ${service}, ${source}, ${estimate}, ${JSON.stringify(details)}::jsonb)
      RETURNING id`;
    return json({ ok: true, id: rows[0].id });
  } catch (err) {
    return json({ ok: false, error: 'server_error' }, 500);
  }
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}
