import { NextRequest, NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/server/auth';
import { loadShippingContext } from '@/lib/server/shippingService';
import { createServiceRoleClient, isSchemaMissingError } from '@/lib/server/supabaseAdmin';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAdminUser(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const context = await loadShippingContext({ includeAdminNotes: true });
  return NextResponse.json({
    providers: context.providers,
    migrationRequired: context.migrationRequired,
    serviceRoleConfigured: Boolean(createServiceRoleClient()),
  });
}

export async function PUT(req: NextRequest) {
  const auth = await requireAdminUser(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const serviceClient = createServiceRoleClient();
  if (!serviceClient) {
    return NextResponse.json(
      {
        code: 'SERVICE_ROLE_MISSING',
        error: 'SUPABASE_SERVICE_ROLE_KEY must be configured on the server to modify delivery providers.',
      },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const code = String(body.code || '').trim();
    if (!['st_courier', 'professional_courier', 'india_post'].includes(code)) {
      return NextResponse.json({ error: 'Invalid courier provider code.' }, { status: 400 });
    }

    const defaultCharge = Number(body.defaultShippingCharge);
    if (!Number.isFinite(defaultCharge) || defaultCharge < 0) {
      return NextResponse.json(
        { error: 'Shipping charge must be a non-negative number.' },
        { status: 400 }
      );
    }

    const trackingTemplate =
      typeof body.trackingUrlTemplate === 'string' && body.trackingUrlTemplate.trim()
        ? body.trackingUrlTemplate.trim()
        : null;

    if (trackingTemplate && !trackingTemplate.startsWith('https://')) {
      return NextResponse.json(
        { error: 'Tracking URL template must start with https:// when provided.' },
        { status: 400 }
      );
    }

    const officialPage =
      typeof body.officialTrackingPage === 'string' && body.officialTrackingPage.trim()
        ? body.officialTrackingPage.trim()
        : null;

    if (officialPage && !officialPage.startsWith('https://')) {
      return NextResponse.json(
        { error: 'Official tracking page must start with https:// when provided.' },
        { status: 400 }
      );
    }

    const { data: updatedProvider, error: updateErr } = await serviceClient
      .from('delivery_providers')
      .update({
        display_name: String(body.displayName || body.name || code).trim(),
        description: String(body.description || '').trim(),
        is_enabled: Boolean(body.isEnabled),
        default_shipping_charge: Math.round(defaultCharge * 100) / 100,
        tracking_url_template: trackingTemplate,
        official_tracking_page: officialPage,
      })
      .eq('code', code)
      .select('*')
      .single();

    if (updateErr) {
      if (isSchemaMissingError(updateErr)) {
        return NextResponse.json(
          { error: 'Database migrations have not been applied yet.', code: 'MIGRATION_REQUIRED' },
          { status: 503 }
        );
      }
      return NextResponse.json({ error: updateErr.message }, { status: 400 });
    }

    if (typeof body.adminNotes === 'string' && updatedProvider?.id) {
      await serviceClient
        .from('delivery_provider_notes')
        .upsert(
          { provider_id: updatedProvider.id, admin_notes: body.adminNotes },
          { onConflict: 'provider_id' }
        );
    }

    const refreshed = await loadShippingContext({ includeAdminNotes: true });
    return NextResponse.json({ providers: refreshed.providers });
  } catch (err) {
    console.error('PUT /api/admin/delivery/providers error:', err);
    return NextResponse.json({ error: 'Failed to update courier provider.' }, { status: 500 });
  }
}
