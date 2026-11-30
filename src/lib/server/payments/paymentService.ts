import { CashfreeAdapter } from './cashfreeAdapter';
import { RazorpayAdapter } from './razorpayAdapter';
import {
  CreateGatewayOrderInput,
  CreateGatewayOrderResult,
  GatewayProviderName,
  PaymentProvider,
  ProviderAvailabilityStatus,
  RefundPaymentInput,
  RefundPaymentResult,
  VerifyGatewayPaymentInput,
  VerifyGatewayPaymentResult,
  WebhookParseResult,
} from './types';

export class PaymentService {
  private adapters: Record<GatewayProviderName, PaymentProvider>;

  constructor() {
    this.adapters = {
      razorpay: new RazorpayAdapter(),
      cashfree: new CashfreeAdapter(),
    };
  }

  private getAdapter(provider: GatewayProviderName): PaymentProvider {
    const adapter = this.adapters[provider];
    if (!adapter) {
      throw new Error(`Unsupported payment provider: ${provider}`);
    }
    return adapter;
  }

  getAllStatuses(): Record<GatewayProviderName, ProviderAvailabilityStatus> {
    return {
      razorpay: this.adapters.razorpay.getStatus(),
      cashfree: this.adapters.cashfree.getStatus(),
    };
  }

  createOrder(
    provider: GatewayProviderName,
    input: CreateGatewayOrderInput
  ): Promise<CreateGatewayOrderResult> {
    return this.getAdapter(provider).createOrder(input);
  }

  verifyPayment(
    provider: GatewayProviderName,
    input: VerifyGatewayPaymentInput
  ): Promise<VerifyGatewayPaymentResult> {
    return this.getAdapter(provider).verifyPayment(input);
  }

  handleWebhook(
    provider: GatewayProviderName,
    params: { rawBody: string; headers: Record<string, string> }
  ): Promise<WebhookParseResult> {
    return this.getAdapter(provider).handleWebhook(params);
  }

  refundPayment(
    provider: GatewayProviderName,
    input: RefundPaymentInput
  ): Promise<RefundPaymentResult> {
    return this.getAdapter(provider).refundPayment(input);
  }
}

export const paymentService = new PaymentService();
