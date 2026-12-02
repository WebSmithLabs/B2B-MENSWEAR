import { NextRequest, NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/server/auth';
import {
  createAnonOrUserClient,
  createServiceRoleClient,
  isSchemaMissingError,
} from '@/lib/server/supabaseAdmin';
import { extractBearerToken } from '@/lib/server/auth';
import { orderFromRow } from '@/lib/supabaseMappers';
import { sendOrderLifecycleEmails } from '@/lib/server/emailService';
import { OrderStatus } from '@/types';

export const dynamic = 'force-dynamic';

const ALLOWED_ORDER_STATUSES: OrderStatus[] = [
  'Pending Payment',
  'Confirmed',
  'Processing',
  'Ready for Pickup',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Returned',
];

export async function GET(req: NextRequest) {
  const auth = await requireAdminUser(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const token = extractBearerToken(req) || undefined;
  const client = createServiceRoleClient() || createAnonOrUserClient(token);
  if (!client) {
    return NextResponse.json({ error: 'Database client not configured.' }, { status: 503 });
  }

  let { data, error } = await client
    .from('orders')
    .select('*, shipments(*, shipment_events(*))')
    .order('created_at', { ascending: false });

  if (error && isSchemaMissingError(error)) {
    const fallback = await client
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });
    data = fallback.data;
    error = fallback.error;
  }

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({
    orders: (data || []).map(orderFromRow),
    serviceRoleConfigured: Boolean(createServiceRoleClient()),
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdminUser(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const serviceClient = createServiceRoleClient();
  if (!serviceClient) {
    return NextResponse.json(
      {
        code: 'SERVICE_ROLE_MISSING',
        error: 'SUPABASE_SERVICE_ROLE_KEY is required to update order statuses securely.',
      },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const orderId = String(body.orderId || '').trim();
    const orderStatus = String(body.orderStatus || '').trim() as OrderStatus;

    if (!orderId) {
      return NextResponse.json({ error: 'Order ID is required.' }, { status: 400 });
    }
    if (!ALLOWED_ORDER_STATUSES.includes(orderStatus)) {
      return NextResponse.json({ error: 'Invalid order status value.' }, { status: 400 });
    }

    // Explicitly only updates order_status — never alters payment_status here
    const { data: updated, error } = await serviceClient
      .from('orders')
      .update({ order_status: orderStatus })
      .eq('id', orderId)
      .select('*, shipments(*, shipment_events(*))')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const updatedOrder = orderFromRow(updated);
    await sendOrderLifecycleEmails(updatedOrder, 'status_updated').catch(() => {});

    return NextResponse.json({ order: updatedOrder });
  } catch (err) {
    console.error('PATCH /api/admin/orders error:', err);
    return NextResponse.json({ error: 'Failed to update order.' }, { status: 500 });
  }
}
