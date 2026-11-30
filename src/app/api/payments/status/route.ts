import { NextResponse } from 'next/server';
import { paymentService } from '@/lib/server/payments/paymentService';

export const dynamic = 'force-dynamic';

export async function GET() {
  const statuses = paymentService.getAllStatuses();
  return NextResponse.json({
    providers: statuses,
    anyLiveGatewayActive: statuses.razorpay.active || statuses.cashfree.active,
  });
}
