import { toNextJsHandler } from 'better-auth/next-js';
import { authConfigured, getAuth } from '@/lib/auth.mjs';

export const runtime = 'nodejs';

const unavailable = () =>
  Response.json({ message: 'Codebook accounts are not configured.' }, { status: 503 });

export async function GET(request: Request) {
  if (!authConfigured()) {
    // Keep lessons and guest progress usable on deployments without a database.
    if (new URL(request.url).pathname === '/api/auth/get-session') {
      return Response.json(null, { headers: { 'Cache-Control': 'private, no-store' } });
    }
    return unavailable();
  }
  return toNextJsHandler(getAuth()).GET(request);
}

export async function POST(request: Request) {
  if (!authConfigured()) return unavailable();
  return toNextJsHandler(getAuth()).POST(request);
}
