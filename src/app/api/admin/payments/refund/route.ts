import { NextRequest, NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/server/auth';
import { paymentService } from '@/lib/server/payments/paymentService';
import { GatewayProviderName } from '@/lib/server/payments/types';
import { createServiceRoleClient } from '@/lib/server/supabaseAdmin';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const auth = await requireAdminUser(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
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
    const orderId = String(body.orderId || '').trim();
    if (!orderId) {
      return NextResponse.json({ error: 'Order ID is required.' }, { status: 400 });
    }

    const { data: order, error: orderErr } = await serviceClient
      .from('orders')
      .select('id, order_number, total, payment_provider, gateway_order_id, payment_id, payment_status')
      .eq('id', orderId)
      .maybeSingle();

    if (orderErr || !order) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    if (order.payment_status !== 'paid') {
      return NextResponse.json({ error: 'Only paid orders can be refunded via gateway.' }, { status: 400 });
    }

    const provider = (order.payment_provider || body.provider) as GatewayProviderName;
    if (!['razorpay', 'cashfree'].includes(provider)) {
      return NextResponse.json({ error: 'Order does not have a supported online payment provider.' }, { status: 400 });
    }

    const refundAmount = body.amountInr != null ? Number(body.amountInr) : Number(order.total);
    if (!Number.isFinite(refundAmount) || refundAmount <= 0 || refundAmount > Number(order.total)) {
      return NextResponse.json({ error: 'Invalid refund amount.' }, { status: 400 });
    }

    const refundResult = await paymentService.refundPayment(provider, {
      gatewayOrderId: order.gateway_order_id || order.order_number,
      gatewayPaymentId: order.payment_id || '',
      amountInr: refundAmount,
      refundId: `ref_${order.order_number}_${Date.now()}`,
      reason: body.reason ? String(body.reason) : undefined,
    });

    if (!refundResult.active) {
      return NextResponse.json(refundResult, { status: 503 });
    }
    if (!refundResult.ok) {
      return NextResponse.json(refundResult, { status: 400 });
    }

    await serviceClient.from('payment_transactions').insert({
      order_id: order.id,
      provider,
      provider_order_id: order.gateway_order_id || order.order_number,
      provider_payment_id: refundResult.refundId || null,
      event_type: 'admin_refund',
      amount: refundAmount,
      currency: 'INR',
      status: 'refunded',
      payload_summary: { refundId: refundResult.refundId, reason: body.reason || null },
    });

    await serviceClient
      .from('orders')
      .update({ payment_status: 'refunded' })
      .eq('id', order.id);

    return NextResponse.json(refundResult);
  } catch (err) {
    console.error('POST /api/admin/payments/refund error:', err);
    return NextResponse.json({ error: 'Failed to process refund.' }, { status: 500 });
  }
}
