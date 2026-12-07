import { authConfigured, authOrigin, getAuth, getMongoDb } from '@/lib/auth.mjs';
import { validLessonIds } from '@/lib/study-catalog';
import type { Collection } from 'mongodb';

export const runtime = 'nodejs';

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

async function sessionUser(request: Request) {
  if (!authConfigured()) return undefined;
  const session = await getAuth().api.getSession({ headers: request.headers });
  return session?.user.id;
}

async function listProgress(userId: string) {
  const collection = getMongoDb().collection<LessonProgress>('lessonProgress');
  await ensureProgressIndex(collection);
  const result = await collection.find({ userId }).sort({ completedAt: 1, lessonId: 1 })
    .project<{ lessonId: string }>({ _id: 0, lessonId: 1 }).toArray();
  return result.map(({ lessonId }) => lessonId);
}

type LessonProgress = { userId: string; lessonId: string; completedAt: Date };
let progressIndex: Promise<string> | undefined;
async function ensureProgressIndex(collection: Collection<LessonProgress>) {
  progressIndex ??= collection.createIndex({ userId: 1, lessonId: 1 }, { unique: true });
  try {
    await progressIndex;
  } catch (error) {
    progressIndex = undefined;
    throw error;
  }
}

export async function GET(request: Request) {
  const userId = await sessionUser(request);
  if (!userId) return json({ error: 'Sign in to view saved progress.' }, 401);
  return json({ userId, lessonIds: await listProgress(userId) });
}

export async function POST(request: Request) {
  if (!authConfigured()) return json({ error: 'Accounts are not configured.' }, 503);
  if (request.headers.get('origin') !== authOrigin()) return json({ error: 'Invalid origin.' }, 403);
  const userId = await sessionUser(request);
  if (!userId) return json({ error: 'Sign in to save progress.' }, 401);

  // Bound request bodies even when the proxy does not supply Content-Length.
  const reader = request.body?.getReader();
  if (!reader) return json({ error: 'Missing request body.' }, 400);
  const decoder = new TextDecoder();
  let bytes = 0;
  let raw = '';
  let input: unknown;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 65_536) {
        await reader.cancel();
        return json({ error: 'Request too large.' }, 413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    input = JSON.parse(raw + decoder.decode());
  } catch {
    return json({ error: 'Invalid JSON.' }, 400);
  }
  if (!input || typeof input !== 'object' || !('userId' in input)) {
    return json({ error: 'Invalid request.' }, 400);
  }
  // A stale tab must not write to a different account after a session change.
  if (input.userId !== userId) return json({ error: 'Your session has changed.' }, 409);

  const knownIds = validLessonIds();
  if ('lessonIds' in input && Array.isArray(input.lessonIds)) {
    if (input.lessonIds.length > 1000 || input.lessonIds.some((id) => typeof id !== 'string')) {
      return json({ error: 'Invalid lesson list.' }, 400);
    }
    const ids = [...new Set<string>(input.lessonIds)].filter((id) => knownIds.has(id));
    await addProgress(userId, ids);
    // Report only imported IDs so the browser retains any unrecognized guest entries.
    return json({ userId, lessonIds: await listProgress(userId), importedIds: ids });
  }
  if (!('lessonId' in input) || typeof input.lessonId !== 'string' ||
      !knownIds.has(input.lessonId) || !('completed' in input) || typeof input.completed !== 'boolean') {
    return json({ error: 'Invalid lesson or completion value.' }, 400);
  }
  if (input.completed) {
    await addProgress(userId, [input.lessonId]);
  } else {
    const collection = getMongoDb().collection<LessonProgress>('lessonProgress');
    await ensureProgressIndex(collection);
    await collection.deleteOne({ userId, lessonId: input.lessonId });
  }
  return json({ userId, lessonIds: await listProgress(userId) });
}

async function addProgress(userId: string, lessonIds: string[]) {
  if (!lessonIds.length) return;
  const collection = getMongoDb().collection<LessonProgress>('lessonProgress');
  await ensureProgressIndex(collection);
  await collection.bulkWrite(lessonIds.map((lessonId) => ({
    updateOne: {
      filter: { userId, lessonId },
      update: { $setOnInsert: { userId, lessonId, completedAt: new Date() } },
      upsert: true,
    },
  })), { ordered: false });
}
