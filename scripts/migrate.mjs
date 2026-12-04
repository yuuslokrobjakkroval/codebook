import { readFile } from 'node:fs/promises';
import { getMigrations } from 'better-auth/db/migration';
import { getAuth, getPool } from '../lib/auth.mjs';

const auth = getAuth();
const pool = getPool();

try {
  const migration = await getMigrations(auth.options);
  await migration.runMigrations();
  await pool.query(await readFile(new URL('../db/001-lesson-progress.sql', import.meta.url), 'utf8'));
  console.log('Codebook account and lesson progress tables are ready.');
} finally {
  await pool.end();
}
