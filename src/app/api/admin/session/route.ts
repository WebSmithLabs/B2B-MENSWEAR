import { NextRequest, NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

/**
 * Verifies whether the current Supabase bearer session belongs to an active
 * server-authorized administrator. Always returns HTTP 200 `{ isAdmin: false }`
 * for non-admin sessions to avoid noisy client console errors while never leaking
 * admin details or emails to unauthorized users.
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireAdminUser(req);
    if (!auth.ok || !auth.user) {
      return NextResponse.json(
        { isAdmin: false },
        {
          status: 200,
          headers: { 'Cache-Control': 'no-store, max-age=0' },
        }
      );
    }

    return NextResponse.json(
      {
        isAdmin: true,
        email: auth.user.email ?? null,
      },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store, max-age=0' },
      }
    );
  } catch (err) {
    console.error('GET /api/admin/session error:', err);
    return NextResponse.json(
      { isAdmin: false },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store, max-age=0' },
      }
    );
  }
}
