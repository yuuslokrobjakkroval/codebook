import { Binary } from 'mongodb';
import { authConfigured, authOrigin, getAuth, getMongoDb } from '@/lib/auth.mjs';
import { avatarCollection, MAX_AVATAR_BYTES, sniffImageType } from '@/lib/avatar';

export const runtime = 'nodejs';

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

/** Shared checks for writes: accounts on, same-origin request, signed in. */
async function guard(request: Request) {
  if (!authConfigured()) return { error: json({ error: 'Accounts are not configured.' }, 503) };
  if (request.headers.get('origin') !== authOrigin()) return { error: json({ error: 'Invalid origin.' }, 403) };
  const session = await getAuth().api.getSession({ headers: request.headers });
  if (!session) return { error: json({ error: 'Sign in to change your photo.' }, 401) };
  return { userId: session.user.id };
}

async function readBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return undefined;
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_AVATAR_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

/** Upload a new profile photo. The body is the raw image (already resized in the browser). */
export async function POST(request: Request) {
  const { userId, error } = await guard(request);
  if (error) return error;

  const body = await readBody(request);
  if (body === null) return json({ error: 'Image is too large.' }, 413);
  if (!body?.length) return json({ error: 'Missing image.' }, 400);

  // Trust the bytes, not the header.
  const contentType = sniffImageType(body);
  if (!contentType) return json({ error: 'Use a PNG, JPEG or WebP image.' }, 415);

  const updatedAt = new Date();
  await avatarCollection(getMongoDb()).updateOne(
    { _id: userId },
    { $set: { data: new Binary(body), contentType, updatedAt } },
    { upsert: true },
  );

  // Versioned URL so browsers can cache each photo forever.
  const image = `/api/avatar/${encodeURIComponent(userId)}?v=${updatedAt.getTime()}`;
  await getAuth().api.updateUser({ headers: request.headers, body: { image } });
  return json({ image });
}

/** Remove the profile photo and fall back to initials. */
export async function DELETE(request: Request) {
  const { userId, error } = await guard(request);
  if (error) return error;

  await avatarCollection(getMongoDb()).deleteOne({ _id: userId });
  await getAuth().api.updateUser({ headers: request.headers, body: { image: null } });
  return json({ image: null });
}
