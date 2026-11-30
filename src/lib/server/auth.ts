import { NextRequest } from 'next/server';
import { User } from '@supabase/supabase-js';
import { createAnonOrUserClient, createServiceRoleClient } from './supabaseAdmin';

export function extractBearerToken(req: NextRequest): string | null {
  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

export async function getAuthenticatedUser(req: NextRequest): Promise<{
  user: User | null;
  token: string | null;
  error?: string;
}> {
  const token = extractBearerToken(req);
  if (!token) {
    return { user: null, token: null, error: 'Missing Authorization bearer token' };
  }

  const client = createServiceRoleClient() || createAnonOrUserClient();
  if (!client) {
    return { user: null, token, error: 'Supabase is not configured on the server' };
  }

  const { data, error } = await client.auth.getUser(token);
  if (error || !data?.user) {
    return { user: null, token, error: error?.message || 'Invalid or expired session token' };
  }

  return { user: data.user, token };
}

/**
 * Verifies admin authorization strictly on the server via verified Supabase Auth JWT
 * checked against `admin_users` table and configured admin email env.
 */
export async function requireAdminUser(req: NextRequest): Promise<{
  ok: boolean;
  user?: User;
  status: number;
  error?: string;
}> {
  const { user, error } = await getAuthenticatedUser(req);
  if (!user) {
    return { ok: false, status: 401, error: error || 'Authentication required' };
  }

  const configuredAdminEmail = (
    process.env.ADMIN_EMAIL ||
    process.env.NEXT_PUBLIC_ADMIN_EMAIL ||
    'b2bmenswear0001@gmail.com'
  )
    .trim()
    .toLowerCase();

  const userEmail = (user.email || '').trim().toLowerCase();
  const serviceClient = createServiceRoleClient();

  if (serviceClient) {
    const { data: adminRow, error: adminErr } = await serviceClient
      .from('admin_users')
      .select('id, user_id, email, is_active')
      .or(`user_id.eq.${user.id},email.eq.${userEmail}`)
      .maybeSingle();

    if (!adminErr && adminRow) {
      if (!adminRow.is_active) {
        return { ok: false, status: 403, error: 'Admin account is deactivated' };
      }
      // Link user_id automatically on first verified admin request if still null
      if (!adminRow.user_id && adminRow.email === userEmail) {
        await serviceClient.from('admin_users').update({ user_id: user.id }).eq('id', adminRow.id);
      }
      return { ok: true, user, status: 200 };
    }
  }

  if (configuredAdminEmail && userEmail === configuredAdminEmail && Boolean(user.email_confirmed_at || user.confirmed_at)) {
    return { ok: true, user, status: 200 };
  }

  return { ok: false, status: 403, error: 'Administrator privileges required' };
}
