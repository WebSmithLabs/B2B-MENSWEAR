import { NextRequest, NextResponse } from 'next/server';
import { extractBearerToken, requireAdminUser } from '@/lib/server/auth';
import { createAnonOrUserClient, createServiceRoleClient } from '@/lib/server/supabaseAdmin';
import { reviewFromRow } from '@/lib/supabaseMappers';
import { ReviewStatus } from '@/types';

export const dynamic = 'force-dynamic';

const ALLOWED_STATUSES: ReviewStatus[] = ['pending', 'approved', 'rejected'];

export async function GET(req: NextRequest) {
  const auth = await requireAdminUser(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const token = extractBearerToken(req) || undefined;
  const db = createServiceRoleClient() || createAnonOrUserClient(token);
  if (!db) {
    return NextResponse.json({ error: 'Database client not configured.' }, { status: 503 });
  }

  const { searchParams } = new URL(req.url);
  const status = (searchParams.get('status') || '').trim();
  const productId = (searchParams.get('productId') || '').trim();

  let query = db.from('reviews').select('*').order('created_at', { ascending: false });
  if (status && ALLOWED_STATUSES.includes(status as ReviewStatus)) {
    query = query.eq('status', status);
  }
  if (productId) {
    query = query.eq('product_id', productId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({
    reviews: (data || []).map(reviewFromRow),
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdminUser(req);
  if (!auth.ok || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const token = extractBearerToken(req) || undefined;
  const db = createServiceRoleClient() || createAnonOrUserClient(token);
  if (!db) {
    return NextResponse.json({ error: 'Database client not configured.' }, { status: 503 });
  }

  try {
    const body = await req.json();
    const reviewId = String(body.reviewId || '').trim();
    const status = String(body.status || '').trim() as ReviewStatus;
    const adminNote =
      typeof body.adminNote === 'string' ? body.adminNote.trim() || null : undefined;

    if (!reviewId) {
      return NextResponse.json({ error: 'Review ID is required.' }, { status: 400 });
    }
    if (!ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: 'Status must be pending, approved, or rejected.' },
        { status: 400 }
      );
    }

    const updateFields: Record<string, any> = {
      status,
      reviewed_at: status === 'pending' ? null : new Date().toISOString(),
      reviewed_by: status === 'pending' ? null : auth.user.id,
    };

    if (adminNote !== undefined) {
      updateFields.admin_note = adminNote;
    } else if (status === 'approved') {
      updateFields.admin_note = null;
    }

    const { data: updated, error } = await db
      .from('reviews')
      .update(updateFields)
      .eq('id', reviewId)
      .select('*')
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (!updated) {
      return NextResponse.json({ error: 'Review not found.' }, { status: 404 });
    }

    const { data: prod } = await db
      .from('products')
      .select('rating, review_count')
      .eq('id', updated.product_id)
      .maybeSingle();

    return NextResponse.json({
      review: reviewFromRow(updated),
      productStats: {
        productId: updated.product_id,
        rating: Number(prod?.rating ?? 0),
        reviewCount: Number(prod?.review_count ?? 0),
      },
    });
  } catch (err) {
    console.error('PATCH /api/admin/reviews error:', err);
    return NextResponse.json({ error: 'Failed to update review status.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdminUser(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const token = extractBearerToken(req) || undefined;
  const db = createServiceRoleClient() || createAnonOrUserClient(token);
  if (!db) {
    return NextResponse.json({ error: 'Database client not configured.' }, { status: 503 });
  }

  const { searchParams } = new URL(req.url);
  let reviewId = (searchParams.get('id') || '').trim();
  if (!reviewId) {
    try {
      const body = await req.json();
      reviewId = String(body?.reviewId || '').trim();
    } catch {
      reviewId = '';
    }
  }

  if (!reviewId) {
    return NextResponse.json({ error: 'Review ID is required.' }, { status: 400 });
  }

  const { data: existing, error: findErr } = await db
    .from('reviews')
    .select('id, product_id')
    .eq('id', reviewId)
    .maybeSingle();

  if (findErr) {
    return NextResponse.json({ error: findErr.message }, { status: 400 });
  }
  if (!existing) {
    return NextResponse.json({ error: 'Review not found.' }, { status: 404 });
  }

  const { error: deleteErr } = await db.from('reviews').delete().eq('id', reviewId);
  if (deleteErr) {
    return NextResponse.json({ error: deleteErr.message }, { status: 400 });
  }

  const { data: prod } = await db
    .from('products')
    .select('rating, review_count')
    .eq('id', existing.product_id)
    .maybeSingle();

  return NextResponse.json({
    deletedId: reviewId,
    productId: existing.product_id,
    productStats: {
      rating: Number(prod?.rating ?? 0),
      reviewCount: Number(prod?.review_count ?? 0),
    },
  });
}
