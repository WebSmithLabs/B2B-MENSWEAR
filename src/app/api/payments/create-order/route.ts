import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/server/auth';
import { paymentService } from '@/lib/server/payments/paymentService';
import { GatewayProviderName } from '@/lib/server/payments/types';
import { createServiceRoleClient } from '@/lib/server/supabaseAdmin';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const auth = await getAuthenticatedUser(req);
  if (!auth.user) {
    return NextResponse.json({ error: auth.error || 'Authentication required.' }, { status: 401 });
  }

  const serviceClient = createServiceRoleClient();
  if (!serviceClient) {
    return NextResponse.json(
      { code: 'SERVICE_ROLE_MISSING', error: 'Server service role key is not configured.' },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const provider = String(body.provider || '').trim() as GatewayProviderName;
    const orderId = String(body.orderId || '').trim();

    if (!['razorpay', 'cashfree'].includes(provider)) {
      return NextResponse.json({ error: 'Unsupported payment gateway provider.' }, { status: 400 });
    }
    if (!orderId) {
      return NextResponse.json({ error: 'Order ID is required.' }, { status: 400 });
    }

    const { data: order, error: orderErr } = await serviceClient
      .from('orders')
      .select('id, order_number, user_id, customer, total, payment_status')
      .eq('id', orderId)
      .maybeSingle();

    if (orderErr || !order) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    if (order.user_id !== auth.user.id) {
      return NextResponse.json({ error: 'Access denied for this order.' }, { status: 403 });
    }

    if (order.payment_status === 'paid') {
      return NextResponse.json({ error: 'This order is already paid.' }, { status: 400 });
    }

    // Use server-stored total ONLY — never accept browser amounts
    const amountInr = Number(order.total) || 0;
    const gatewayResult = await paymentService.createOrder(provider, {
      orderId: order.id,
      orderNumber: order.order_number,
      amountInr,
      currency: 'INR',
      customer: {
        id: auth.user.id,
        name: order.customer?.name || 'Customer',
        email: order.customer?.email || auth.user.email || '',
        phone: order.customer?.phone || '',
      },
      returnUrl: body.returnUrl ? String(body.returnUrl) : undefined,
      notifyUrl: body.notifyUrl ? String(body.notifyUrl) : undefined,
    });

    if (!gatewayResult.active) {
      return NextResponse.json(gatewayResult, { status: 503 });
    }

    if (!gatewayResult.ok) {
      return NextResponse.json(gatewayResult, { status: 400 });
    }

    await serviceClient
      .from('orders')
      .update({
        payment_provider: provider,
        gateway_order_id: gatewayResult.gatewayOrderId,
      })
      .eq('id', order.id);

    await serviceClient.from('payment_transactions').insert({
      order_id: order.id,
      provider,
      provider_order_id: gatewayResult.gatewayOrderId || null,
      event_type: 'gateway_order_created',
      amount: amountInr,
      currency: 'INR',
      status: 'created',
      payload_summary: { orderNumber: order.order_number },
    });

    return NextResponse.json(gatewayResult);
  } catch (err) {
    console.error('POST /api/payments/create-order error:', err);
    return NextResponse.json({ error: 'Failed to create payment order.' }, { status: 500 });
  }
}
