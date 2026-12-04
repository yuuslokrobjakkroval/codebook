import { betterAuth } from 'better-auth';
import { Pool } from 'pg';

/** @type {Pool | undefined} */
let pool;
/** @type {ReturnType<typeof createAuth> | undefined} */
let auth;

export function authConfigured() {
  return Boolean(process.env.DATABASE_URL && process.env.BETTER_AUTH_URL && process.env.BETTER_AUTH_SECRET);
}

export function authOrigin() {
  const url = new URL(process.env.BETTER_AUTH_URL ?? '');
  if (!['http:', 'https:'].includes(url.protocol) || url.href !== url.origin + '/') {
    throw new Error('BETTER_AUTH_URL must be the Codebook site origin.');
  }
  return url.origin;
}

export function getPool() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required.');
  return (pool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5_000,
  }));
}

export function getAuth() {
  if (auth) return auth;
  if (!authConfigured() || process.env.BETTER_AUTH_SECRET.length < 32) {
    throw new Error('Codebook accounts require a database, site origin and a secret of at least 32 characters.');
  }
  return (auth = createAuth(process.env.BETTER_AUTH_SECRET));
}

/** @param {string} secret */
function createAuth(secret) {
  return betterAuth({
    appName: 'Code Book',
    baseURL: authOrigin(),
    secret,
    database: getPool(),
    emailAndPassword: { enabled: true, minPasswordLength: 12 },
    rateLimit: { enabled: true },
  });
}
