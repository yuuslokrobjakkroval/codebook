import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

// Creates users and writes progress. Only run against a disposable local MongoDB database.
const origin = process.env.BETTER_AUTH_URL ?? 'http://localhost:3000';
assert.ok(['localhost', '127.0.0.1'].includes(new URL(origin).hostname));
const email = () => `test-${randomUUID()}@example.test`;
const emailA = email();
const emailB = email();
const password = 'Test-only-password-2026';
const lessonId = 'html/forms';

async function request(path, { cookie, body, status = 200, includeOrigin = true } = {}) {
  const headers = new Headers();
  if (cookie) headers.set('Cookie', cookie);
  if (includeOrigin) headers.set('Origin', origin);
  if (body !== undefined) headers.set('Content-Type', 'application/json');
  const result = await fetch(new URL(path, origin), {
    method: body === undefined ? 'GET' : 'POST',
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await result.json();
  assert.equal(result.status, status, `${path}: ${JSON.stringify(data)}`);
  return { data, cookie: result.headers.getSetCookie().map((item) => item.split(';', 1)[0]).join('; ') };
}

const auth = (path, options) => request('/api/auth/' + path, options);
const progress = (options) => request('/api/progress', options);
await progress({ status: 401 });
const a = await auth('sign-up/email', { body: { name: 'Learner A', email: emailA, password } });
const b = await auth('sign-up/email', { body: { name: 'Learner B', email: emailB, password } });
assert.ok(a.cookie && b.cookie);
const userId = a.data.user.id;
assert.deepEqual((await progress({ cookie: a.cookie })).data.lessonIds, []);
await progress({ cookie: a.cookie, body: { userId, lessonId, completed: true }, includeOrigin: false, status: 403 });
await progress({ cookie: b.cookie, body: { userId, lessonId, completed: true }, status: 409 });
await progress({ cookie: a.cookie, body: { userId, lessonId: 'html/no-such-lesson', completed: true }, status: 400 });
await progress({ cookie: a.cookie, body: { userId, lessonId, completed: true } });
const imported = await progress({ cookie: a.cookie, body: { userId, lessonIds: [lessonId, 'no-such-course/example'] } });
assert.deepEqual(imported.data.importedIds, [lessonId]);
assert.deepEqual(imported.data.lessonIds, [lessonId]);
assert.deepEqual((await progress({ cookie: b.cookie })).data.lessonIds, []);

await auth('sign-out', { cookie: a.cookie, body: {} });
await progress({ cookie: a.cookie, status: 401 });
const login = await auth('sign-in/email', { body: { email: emailA, password } });
assert.deepEqual((await progress({ cookie: login.cookie })).data.lessonIds, [lessonId]);
await progress({ cookie: login.cookie, body: { userId, lessonId, completed: false } });
assert.deepEqual((await progress({ cookie: login.cookie })).data.lessonIds, []);
console.log('Passed: sign up, login, logout, per-account isolation, import, persistence and undo.');
