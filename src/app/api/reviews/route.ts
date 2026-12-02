import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser, requireAdminUser } from '@/lib/server/auth';
import { createAnonOrUserClient, createServiceRoleClient } from '@/lib/server/supabaseAdmin';
import { sendNewReviewAlertEmail } from '@/lib/server/emailService';
import { reviewFromRow } from '@/lib/supabaseMappers';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const productId = (searchParams.get('productId') || '').trim();

  const auth = await getAuthenticatedUser(req);
  const client = createAnonOrUserClient(auth.token || undefined);
  if (!client) {
    return NextResponse.json({ error: 'Database is not configured.' }, { status: 503 });
  }

  let query = client
    .from('reviews')
    .select('*')
    .order('created_at', { ascending: false });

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

export async function POST(req: NextRequest) {
  const auth = await getAuthenticatedUser(req);
  if (!auth.user || !auth.token) {
    return NextResponse.json(
      { error: 'Please sign in to submit a customer review.' },
      { status: 401 }
    );
  }

  const serviceClient = createServiceRoleClient();
  const userClient = createAnonOrUserClient(auth.token);
  const db = serviceClient || userClient;

  if (!db) {
    return NextResponse.json({ error: 'Database is not configured.' }, { status: 503 });
  }

  try {
    const body = await req.json();
    const productId = String(body.productId || '').trim();
    const userName = String(body.userName || '').trim();
    const title = String(body.title || '').trim();
    const comment = String(body.comment || '').trim();
    const rawRating = Number(body.rating);
    const rating = Number.isFinite(rawRating)
      ? Math.min(5, Math.max(1, Math.round(rawRating)))
      : 5;

    if (!productId) {
      return NextResponse.json({ error: 'Product ID is required.' }, { status: 400 });
    }
    if (userName.length < 2 || userName.length > 80) {
      return NextResponse.json(
        { error: 'Please enter a valid display name (2–80 characters).' },
        { status: 400 }
      );
    }
    if (title.length < 3 || title.length > 120) {
      return NextResponse.json(
        { error: 'Please enter a review headline (3–120 characters).' },
        { status: 400 }
      );
    }
    if (comment.length < 5 || comment.length > 2000) {
      return NextResponse.json(
        { error: 'Please write a detailed review (5–2000 characters).' },
        { status: 400 }
      );
    }

    // Confirm target product exists
    const { data: productRow, error: prodErr } = await db
      .from('products')
      .select('id, name')
      .eq('id', productId)
      .maybeSingle();

    if (prodErr || !productRow) {
      return NextResponse.json({ error: 'Selected garment does not exist.' }, { status: 404 });
    }

    // Determine verified_purchase strictly from server order records when service role is available
    let verifiedPurchase = false;
    if (serviceClient) {
      const { data: orderRows } = await serviceClient
        .from('orders')
        .select('id, user_id, customer, items, order_status, payment_status')
        .eq('user_id', auth.user.id);

      const userEmail = (auth.user.email || '').trim().toLowerCase();
      let candidateOrders = orderRows || [];

      if (candidateOrders.length === 0 && userEmail) {
        const { data: allRecentOrders } = await serviceClient
          .from('orders')
          .select('id, user_id, customer, items, order_status, payment_status')
          .order('created_at', { ascending: false })
          .limit(200);
        candidateOrders = (allRecentOrders || []).filter(
          (o: any) => String(o.customer?.email || '').trim().toLowerCase() === userEmail
        );
      }

      verifiedPurchase = candidateOrders.some((order: any) => {
        if (order.order_status === 'Cancelled' || order.order_status === 'Returned') {
          return false;
        }
        const items = Array.isArray(order.items) ? order.items : [];
        return items.some(
          (item: any) => item?.productId === productId || item?.product_id === productId
        );
      });
    }

    const reviewId = `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const insertPayload = {
      id: reviewId,
      product_id: productId,
      user_id: auth.user.id,
      user_name: userName,
      rating,
      title,
      comment,
      verified_purchase: Boolean(serviceClient && verifiedPurchase),
      status: 'pending',
    };

    const { data: inserted, error: insertErr } = await db
      .from('reviews')
      .insert(insertPayload)
      .select('*')
      .single();

    if (insertErr || !inserted) {
      console.error('POST /api/reviews insert failed:', insertErr);
      return NextResponse.json(
        { error: insertErr?.message || 'Could not submit review.' },
        { status: 400 }
      );
    }

    const savedReview = reviewFromRow(inserted);
    await sendNewReviewAlertEmail({
      productId,
      productName: productRow.name,
      userName,
      rating,
      title,
      comment,
      verifiedPurchase: savedReview.verifiedPurchase,
    }).catch(() => {});

    return NextResponse.json(
      {
        review: savedReview,
        message: 'Thank you! Your review has been submitted and awaits admin approval.',
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/reviews error:', err);
    return NextResponse.json({ error: 'Failed to submit review.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await getAuthenticatedUser(req);
  if (!auth.user || !auth.token) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const reviewId = (searchParams.get('id') || '').trim();
  if (!reviewId) {
    return NextResponse.json({ error: 'Review ID is required.' }, { status: 400 });
  }

  const serviceClient = createServiceRoleClient();
  const userClient = createAnonOrUserClient(auth.token);
  const db = serviceClient || userClient;

  if (!db) {
    return NextResponse.json({ error: 'Database is not configured.' }, { status: 503 });
  }

  const { data: target, error: lookupErr } = await db
    .from('reviews')
    .select('id, user_id, product_id')
    .eq('id', reviewId)
    .maybeSingle();

  if (lookupErr || !target) {
    return NextResponse.json({ error: 'Review not found.' }, { status: 404 });
  }

  if (target.user_id !== auth.user.id) {
    const adminCheck = await requireAdminUser(req);
    if (!adminCheck.ok) {
      return NextResponse.json({ error: 'You can only delete your own review.' }, { status: 403 });
    }
  }

  const { error: deleteErr } = await db.from('reviews').delete().eq('id', reviewId);
  if (deleteErr) {
    return NextResponse.json({ error: deleteErr.message }, { status: 400 });
  }

  const { data: prod } = await db
    .from('products')
    .select('rating, review_count')
    .eq('id', target.product_id)
    .maybeSingle();

  return NextResponse.json({
    deletedId: reviewId,
    productId: target.product_id,
    productStats: {
      rating: Number(prod?.rating ?? 0),
      reviewCount: Number(prod?.review_count ?? 0),
    },
  });
}
