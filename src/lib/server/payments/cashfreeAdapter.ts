import { constantTimeEqual, hmacSha256Base64 } from '@/lib/server/crypto';
import {
  CreateGatewayOrderInput,
  CreateGatewayOrderResult,
  PaymentProvider,
  ProviderAvailabilityStatus,
  RefundPaymentInput,
  RefundPaymentResult,
  VerifyGatewayPaymentInput,
  VerifyGatewayPaymentResult,
  WebhookParseResult,
} from './types';

const CASHFREE_API_VERSION = '2023-08-01';

export class CashfreeAdapter implements PaymentProvider {
  readonly name = 'cashfree' as const;

  private getCredentials() {
    const appId = (process.env.CASHFREE_APP_ID || '').trim();
    const secretKey = (process.env.CASHFREE_SECRET_KEY || '').trim();
    const webhookSecret = (process.env.CASHFREE_WEBHOOK_SECRET || secretKey || '').trim();
    const envRaw = (process.env.CASHFREE_ENVIRONMENT || 'sandbox').trim().toLowerCase();
    const environment: 'sandbox' | 'production' = envRaw === 'production' ? 'production' : 'sandbox';
    const baseUrl =
      environment === 'production' ? 'https://api.cashfree.com/pg' : 'https://sandbox.cashfree.com/pg';

    return { appId, secretKey, webhookSecret, environment, baseUrl };
  }

  getStatus(): ProviderAvailabilityStatus {
    const { appId, secretKey, environment } = this.getCredentials();
    const missingKeys: string[] = [];
    if (!appId) missingKeys.push('CASHFREE_APP_ID');
    if (!secretKey) missingKeys.push('CASHFREE_SECRET_KEY');

    const active = Boolean(appId && secretKey);
    return {
      provider: 'cashfree',
      active,
      environment: active ? environment : 'unconfigured',
      missingKeys,
      publicConfig: active ? { environment } : {},
      message: active
        ? `Cashfree (${environment}) payment service is configured.`
        : 'Cashfree is inactive until CASHFREE_APP_ID and CASHFREE_SECRET_KEY are configured.',
    };
  }

  async createOrder(input: CreateGatewayOrderInput): Promise<CreateGatewayOrderResult> {
    const { appId, secretKey, baseUrl, environment } = this.getCredentials();
    const amountInr = Math.round(Number(input.amountInr) * 100) / 100;

    if (!appId || !secretKey) {
      return {
        ok: false,
        active: false,
        provider: 'cashfree',
        amount: amountInr,
        currency: 'INR',
        code: 'PAYMENT_NOT_CONFIGURED',
        error: 'Cashfree credentials (CASHFREE_APP_ID, CASHFREE_SECRET_KEY) are not configured.',
      };
    }

    if (!Number.isFinite(amountInr) || amountInr <= 0) {
      return {
        ok: false,
        active: true,
        provider: 'cashfree',
        amount: 0,
        currency: 'INR',
        error: 'Order amount must be greater than ₹0.',
      };
    }

    const res = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-version': CASHFREE_API_VERSION,
        'x-client-id': appId,
        'x-client-secret': secretKey,
      },
      body: JSON.stringify({
        order_id: input.orderNumber.replace(/[^a-zA-Z0-9_-]/g, '_'),
        order_amount: Number(amountInr.toFixed(2)),
        order_currency: input.currency || 'INR',
        customer_details: {
          customer_id: (input.customer.id || input.orderId).replace(/[^a-zA-Z0-9_-]/g, '_'),
          customer_name: input.customer.name,
          customer_email: input.customer.email,
          customer_phone: input.customer.phone.replace(/\D/g, '').slice(-10) || '9999999999',
        },
        order_meta: {
          ...(input.returnUrl ? { return_url: input.returnUrl } : {}),
          ...(input.notifyUrl ? { notify_url: input.notifyUrl } : {}),
        },
        order_note: `Order ${input.orderNumber}`,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data?.order_id) {
      return {
        ok: false,
        active: true,
        provider: 'cashfree',
        amount: amountInr,
        currency: 'INR',
        error: data?.message || 'Failed to create Cashfree order.',
      };
    }

    return {
      ok: true,
      active: true,
      provider: 'cashfree',
      gatewayOrderId: String(data.order_id),
      paymentSessionId: data.payment_session_id ? String(data.payment_session_id) : undefined,
      amount: amountInr,
      currency: String(data.order_currency || 'INR'),
      checkoutPayload: {
        orderId: data.order_id,
        paymentSessionId: data.payment_session_id,
        environment,
      },
    };
  }

  async verifyPayment(input: VerifyGatewayPaymentInput): Promise<VerifyGatewayPaymentResult> {
    const { appId, secretKey, baseUrl } = this.getCredentials();
    if (!appId || !secretKey) {
      return {
        ok: false,
        verified: false,
        provider: 'cashfree',
        gatewayOrderId: input.gatewayOrderId,
        status: 'pending',
        error: 'Cashfree credentials are not configured.',
      };
    }

    const res = await fetch(`${baseUrl}/orders/${encodeURIComponent(input.gatewayOrderId)}`, {
      method: 'GET',
      headers: {
        'x-api-version': CASHFREE_API_VERSION,
        'x-client-id': appId,
        'x-client-secret': secretKey,
      },
    });

    const data = await res.json();
    if (!res.ok || !data?.order_status) {
      return {
        ok: false,
        verified: false,
        provider: 'cashfree',
        gatewayOrderId: input.gatewayOrderId,
        status: 'failed',
        error: data?.message || 'Unable to verify Cashfree order status.',
      };
    }

    const paidAmount = Number(data.order_amount) || 0;
    const expectedAmount = Math.round(input.expectedAmountInr * 100) / 100;
    if (data.order_status === 'PAID' && Math.abs(paidAmount - expectedAmount) < 0.01) {
      return {
        ok: true,
        verified: true,
        provider: 'cashfree',
        gatewayOrderId: String(data.order_id),
        gatewayPaymentId: String(data.cf_order_id || input.gatewayPaymentId || data.order_id),
        status: 'paid',
      };
    }

    return {
      ok: false,
      verified: false,
      provider: 'cashfree',
      gatewayOrderId: String(data.order_id || input.gatewayOrderId),
      status: data.order_status === 'EXPIRED' || data.order_status === 'TERMINATED' ? 'failed' : 'pending',
      error: `Cashfree order status is ${data.order_status}.`,
    };
  }

  async handleWebhook(params: {
    rawBody: string;
    headers: Record<string, string>;
  }): Promise<WebhookParseResult> {
    const { webhookSecret } = this.getCredentials();
    if (!webhookSecret) {
      return {
        ok: false,
        verified: false,
        provider: 'cashfree',
        error: 'CASHFREE_WEBHOOK_SECRET / CASHFREE_SECRET_KEY is not configured.',
      };
    }

    const signature =
      params.headers['x-webhook-signature'] || params.headers['X-Webhook-Signature'] || '';
    const timestamp =
      params.headers['x-webhook-timestamp'] || params.headers['X-Webhook-Timestamp'] || '';

    if (!signature || !timestamp) {
      return {
        ok: false,
        verified: false,
        provider: 'cashfree',
        error: 'Missing Cashfree webhook signature or timestamp headers.',
      };
    }

    const expected = await hmacSha256Base64(webhookSecret, `${timestamp}${params.rawBody}`);
    if (!constantTimeEqual(expected, signature.trim())) {
      return {
        ok: false,
        verified: false,
        provider: 'cashfree',
        error: 'Invalid Cashfree webhook signature.',
      };
    }

    const body = JSON.parse(params.rawBody);
    const eventType = String(body.type || '');
    const orderData = body.data?.order || {};
    const paymentData = body.data?.payment || {};

    let paymentStatus: WebhookParseResult['paymentStatus'] = 'pending';
    if (eventType === 'PAYMENT_SUCCESS_WEBHOOK' || paymentData.payment_status === 'SUCCESS') {
      paymentStatus = 'paid';
    } else if (eventType === 'PAYMENT_FAILED_WEBHOOK' || paymentData.payment_status === 'FAILED') {
      paymentStatus = 'failed';
    } else if (eventType === 'REFUND_STATUS_WEBHOOK') {
      paymentStatus = 'refunded';
    }

    const eventId =
      params.headers['x-idempotency-key'] ||
      `${eventType}:${paymentData.cf_payment_id || orderData.order_id || timestamp}`;

    return {
      ok: true,
      verified: true,
      provider: 'cashfree',
      eventId,
      eventType,
      gatewayOrderId: orderData.order_id,
      gatewayPaymentId: paymentData.cf_payment_id ? String(paymentData.cf_payment_id) : undefined,
      paymentStatus,
      amountInr: paymentData.payment_amount != null ? Number(paymentData.payment_amount) : undefined,
      payloadSummary: {
        type: eventType,
        orderId: orderData.order_id,
        paymentStatus: paymentData.payment_status,
      },
    };
  }

  async refundPayment(input: RefundPaymentInput): Promise<RefundPaymentResult> {
    const { appId, secretKey, baseUrl } = this.getCredentials();
    if (!appId || !secretKey) {
      return {
        ok: false,
        active: false,
        provider: 'cashfree',
        error: 'Cashfree credentials are not configured.',
      };
    }

    const res = await fetch(`${baseUrl}/orders/${encodeURIComponent(input.gatewayOrderId)}/refunds`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-version': CASHFREE_API_VERSION,
        'x-client-id': appId,
        'x-client-secret': secretKey,
      },
      body: JSON.stringify({
        refund_amount: Number((Math.round(input.amountInr * 100) / 100).toFixed(2)),
        refund_id: input.refundId,
        refund_note: input.reason || 'Admin initiated refund',
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      return {
        ok: false,
        active: true,
        provider: 'cashfree',
        error: data?.message || 'Failed to initiate Cashfree refund.',
      };
    }

    return {
      ok: true,
      active: true,
      provider: 'cashfree',
      refundId: String(data.refund_id || input.refundId),
      status: String(data.refund_status || 'PENDING'),
    };
  }
}
