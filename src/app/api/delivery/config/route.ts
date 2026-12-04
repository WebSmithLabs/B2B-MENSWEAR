import { NextResponse } from 'next/server';
import { loadShippingContext } from '@/lib/server/shippingService';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const context = await loadShippingContext({ includeAdminNotes: false });
    return NextResponse.json(
      {
        providers: context.providers
          .filter((p) => p.isEnabled)
          .map(({ adminNotes: _omit, ...safe }) => safe),
        settings: context.settings,
        primaryStore: context.primaryStore,
        siteSettings: context.siteSettings,
        migrationRequired: context.migrationRequired,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        },
      }
    );
  } catch (err) {
    console.error('GET /api/delivery/config error:', err);
    return NextResponse.json(
      { error: 'Failed to load delivery configuration.' },
      { status: 500 }
    );
  }
}
