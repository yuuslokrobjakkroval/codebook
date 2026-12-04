import { authConfigured, getAuth, getMongoDb } from '@/lib/auth.mjs';
import { avatarCollection } from '@/lib/avatar';

export const runtime = 'nodejs';

/** Serve a profile photo. Only its owner can load it. */
export async function GET(request: Request, { params }: RouteContext<'/api/avatar/[id]'>) {
  const { id } = await params;
  if (!authConfigured()) return new Response(null, { status: 404 });

  const session = await getAuth().api.getSession({ headers: request.headers });
  if (session?.user.id !== id) return new Response(null, { status: 404 });

  const avatar = await avatarCollection(getMongoDb()).findOne({ _id: id });
  if (!avatar) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(avatar.data.buffer), {
    headers: {
      'Content-Type': avatar.contentType,
      // The URL carries ?v=<timestamp>, so each version never changes.
      'Cache-Control': 'private, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'",
    },
  });
}
