import { mongodbAdapter } from '@better-auth/mongo-adapter';
import { betterAuth } from 'better-auth';
import { emailOTP } from 'better-auth/plugins';
import { MongoClient } from 'mongodb';
import { emailDeliveryConfigured, sendVerificationCode } from './auth-email.mjs';

/** @type {MongoClient | undefined} */
let client;
/** @type {ReturnType<typeof createAuth> | undefined} */
let auth;

export function authConfigured() {
  return Boolean(
    process.env.MONGODB_URI && process.env.BETTER_AUTH_URL && process.env.BETTER_AUTH_SECRET &&
    emailDeliveryConfigured(),
  );
}

export function authOrigin() {
  const url = new URL(process.env.BETTER_AUTH_URL ?? '');
  if (!['http:', 'https:'].includes(url.protocol) || url.href !== url.origin + '/') {
    throw new Error('BETTER_AUTH_URL must be the Codebook site origin.');
  }
  return url.origin;
}

export function getMongoClient() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required.');
  return (client ??= new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5_000 }));
}

export function getMongoDb() {
  return getMongoClient().db(process.env.MONGODB_DB || undefined);
}

export function getAuth() {
  if (auth) return auth;
  if (!authConfigured() || process.env.BETTER_AUTH_SECRET.length < 32) {
    throw new Error('Codebook accounts require MongoDB, Resend email delivery, a site origin and a secret of at least 32 characters.');
  }
  return (auth = createAuth(process.env.BETTER_AUTH_SECRET));
}

/** @param {string} secret */
function createAuth(secret) {
  return betterAuth({
    appName: 'Code Book',
    baseURL: authOrigin(),
    secret,
    database: mongodbAdapter(getMongoDb()),
    emailAndPassword: { enabled: true, minPasswordLength: 12, requireEmailVerification: true },
    emailVerification: { sendOnSignIn: true, autoSignInAfterVerification: true },
    plugins: [emailOTP({
      overrideDefaultEmailVerification: true,
      sendVerificationOnSignUp: true,
      expiresIn: 300,
      allowedAttempts: 5,
      sendVerificationOTP: sendVerificationCode,
    })],
    rateLimit: { enabled: true },
  });
}
