import { NextRequest, NextResponse } from 'next/server';
import { checkPincodeAvailability } from '@/lib/server/shippingService';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const pincode = searchParams.get('pincode') || '';
    const subtotal = Number(searchParams.get('subtotal') || '0');
    const discount = Number(searchParams.get('discount') || '0');
    const couponCode = searchParams.get('couponCode');

    const result = await checkPincodeAvailability({
      pincode,
      subtotal: Number.isFinite(subtotal) ? subtotal : 0,
      discount: Number.isFinite(discount) ? discount : 0,
      couponCode,
    });

    return NextResponse.json(result, { status: result.validFormat ? 200 : 400 });
  } catch (err) {
    console.error('GET /api/delivery/check-pincode error:', err);
    return NextResponse.json(
      { error: 'Unable to check PIN code serviceability right now.' },
      { status: 500 }
    );
  }
}
