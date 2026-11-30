import { NextRequest, NextResponse } from 'next/server';
import {
  calculateAuthoritativeOrderQuote,
  getReadClient,
} from '@/lib/server/shippingService';
import { DeliveryMethodCode } from '@/types';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const client = getReadClient();
    if (!client) {
      return NextResponse.json(
        { error: 'Database client is not configured.' },
        { status: 503 }
      );
    }

    const body = await req.json();
    const deliveryMethodCode = String(body.deliveryMethodCode || 'st_courier') as DeliveryMethodCode;

    const result = await calculateAuthoritativeOrderQuote({
      client,
      items: Array.isArray(body.items) ? body.items : [],
      couponCode: body.couponCode || null,
      deliveryMethodCode,
      pincode: body.pincode || '',
      customerLatitude:
        body.customerLatitude !== undefined && body.customerLatitude !== null
          ? Number(body.customerLatitude)
          : null,
      customerLongitude:
        body.customerLongitude !== undefined && body.customerLongitude !== null
          ? Number(body.customerLongitude)
          : null,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ quote: result.quote });
  } catch (err) {
    console.error('POST /api/shipping/quote error:', err);
    return NextResponse.json(
      { error: 'Failed to calculate shipping quote.' },
      { status: 500 }
    );
  }
}
