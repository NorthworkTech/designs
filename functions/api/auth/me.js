import { currentUser } from '../../_shared/auth.js';

// GET /api/auth/me — the signed-in user, or null.
export async function onRequestGet({ request, env }) {
  const u = await currentUser(env, request);
  if (!u) return Response.json({ user: null });
  return Response.json({ user: { id: u.id, name: u.name, email: u.email, role: u.role } });
}
