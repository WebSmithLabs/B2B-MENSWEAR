import { NextRequest, NextResponse } from 'next/server';
import { paymentService } from '@/lib/server/payments/paymentService';
import { createServiceRoleClient } from '@/lib/server/supabaseAdmin';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const serviceClient = createServiceRoleClient();
  if (!serviceClient) {
    return NextResponse.json(
      { code: 'SERVICE_ROLE_MISSING', error: 'Server service role key is not configured.' },
      { status: 503 }
    );
  }

  try {
    const rawBody = await req.text();
    const headers: Record<string, string> = {};
    req.headers.forEach((val, key) => {
      headers[key] = val;
    });

    const parsed = await paymentService.handleWebhook('cashfree', { rawBody, headers });
    if (!parsed.verified) {
      return NextResponse.json({ error: parsed.error || 'Invalid webhook signature.' }, { status: 401 });
    }

    let orderRow: { id: string; order_status: string; total: number } | null = null;
    if (parsed.gatewayOrderId) {
      const { data } = await serviceClient
        .from('orders')
        .select('id, order_status, total')
        .or(`gateway_order_id.eq.${parsed.gatewayOrderId},order_number.eq.${parsed.gatewayOrderId}`)
        .maybeSingle();
      orderRow = data;
    }

    if (!orderRow) {
      return NextResponse.json({ ok: true, ignored: true, reason: 'Order not matched.' });
    }

    const { error: txErr } = await serviceClient.from('payment_transactions').insert({
      order_id: orderRow.id,
      provider: 'cashfree',
      provider_order_id: parsed.gatewayOrderId || null,
      provider_payment_id: parsed.gatewayPaymentId || null,
      webhook_event_id: parsed.eventId || null,
      event_type: parsed.eventType || 'webhook',
      amount: parsed.amountInr ?? Number(orderRow.total) ?? 0,
      currency: 'INR',
      status: parsed.paymentStatus || 'pending',
      payload_summary: parsed.payloadSummary || {},
    });

    if (txErr && txErr.code === '23505') {
      return NextResponse.json({ ok: true, idempotentDuplicate: true });
    }

    if (parsed.paymentStatus === 'paid') {
      await serviceClient
        .from('orders')
        .update({
          payment_status: 'paid',
          payment_id: parsed.gatewayPaymentId || parsed.gatewayOrderId || null,
          payment_provider: 'cashfree',
          order_status: orderRow.order_status === 'Pending Payment' ? 'Confirmed' : orderRow.order_status,
        })
        .eq('id', orderRow.id);
    } else if (parsed.paymentStatus === 'failed') {
      await serviceClient
        .from('orders')
        .update({ payment_status: 'failed' })
        .eq('id', orderRow.id)
        .neq('payment_status', 'paid');
    } else if (parsed.paymentStatus === 'refunded') {
      await serviceClient
        .from('orders')
        .update({ payment_status: 'refunded' })
        .eq('id', orderRow.id);
    }

    return NextResponse.json({ ok: true, processed: true, orderId: orderRow.id });
  } catch (err) {
    console.error('Webhook /api/webhooks/cashfree error:', err);
    return NextResponse.json({ error: 'Webhook processing error.' }, { status: 500 });
  }
}
