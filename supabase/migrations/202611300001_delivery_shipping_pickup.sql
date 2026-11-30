-- ================================================================
-- MIGRATION 001: DELIVERY PROVIDERS, PIN CODES, STORE PICKUP & SETTINGS
-- Safe & idempotent: preserves all existing tables and data.
-- ================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Internal schema for triggers and security helpers (not exposed by PostgREST)
CREATE SCHEMA IF NOT EXISTS private;

-- Generic updated_at trigger helper
CREATE OR REPLACE FUNCTION private.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$;

-- 1. ADMIN USERS REGISTRY (Server & RLS verified admin access)
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS admin_users_active_user_id_idx
  ON public.admin_users (user_id)
  WHERE is_active = true;

DROP TRIGGER IF EXISTS trg_admin_users_updated_at ON public.admin_users;
CREATE TRIGGER trg_admin_users_updated_at
  BEFORE UPDATE ON public.admin_users
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

-- Link initial store owner admin account non-destructively
INSERT INTO public.admin_users (user_id, email, is_active)
SELECT u.id, lower(u.email), true
FROM auth.users u
WHERE lower(u.email) = 'b2bmenswear0001@gmail.com'
ON CONFLICT (email) DO UPDATE
  SET user_id = COALESCE(EXCLUDED.user_id, public.admin_users.user_id);

INSERT INTO public.admin_users (user_id, email, is_active)
VALUES (NULL, 'b2bmenswear0001@gmail.com', true)
ON CONFLICT (email) DO NOTHING;

-- 2. DELIVERY PROVIDERS (Independently configurable by admin; manual booking only)
CREATE TABLE IF NOT EXISTS public.delivery_providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL CHECK (code IN ('st_courier', 'professional_courier', 'india_post')),
  name TEXT NOT NULL,
  display_name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  default_shipping_charge NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (default_shipping_charge >= 0),
  tracking_url_template TEXT,
  official_tracking_page TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Private admin notes separated so customer/public provider reads cannot expose internal notes
CREATE TABLE IF NOT EXISTS public.delivery_provider_notes (
  provider_id UUID PRIMARY KEY REFERENCES public.delivery_providers(id) ON DELETE CASCADE,
  admin_notes TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

DROP TRIGGER IF EXISTS trg_delivery_provider_notes_updated_at ON public.delivery_provider_notes;
CREATE TRIGGER trg_delivery_provider_notes_updated_at
  BEFORE UPDATE ON public.delivery_provider_notes
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_delivery_providers_updated_at ON public.delivery_providers;
CREATE TRIGGER trg_delivery_providers_updated_at
  BEFORE UPDATE ON public.delivery_providers
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

-- Seed the three courier providers idempotently without overwriting admin customizations
INSERT INTO public.delivery_providers (
  code,
  name,
  display_name,
  description,
  is_enabled,
  default_shipping_charge,
  tracking_url_template,
  official_tracking_page,
  sort_order
)
VALUES
  (
    'st_courier',
    'ST Courier',
    'ST Courier',
    'Standard surface/air parcel dispatch booked manually through ST Courier.',
    true,
    90.00,
    NULL,
    'https://www.stcourier.com/',
    1
  ),
  (
    'professional_courier',
    'Professional Courier',
    'The Professional Couriers',
    'Domestic courier parcel dispatch booked manually through Professional Courier.',
    true,
    100.00,
    NULL,
    'https://www.tpcindia.com/',
    2
  ),
  (
    'india_post',
    'India Post',
    'India Post (Speed Post / Registered Parcel)',
    'National postal parcel service booked manually at India Post.',
    true,
    60.00,
    NULL,
    'https://www.indiapost.gov.in/',
    3
  )
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.delivery_provider_notes (provider_id, admin_notes)
SELECT id, 'Configure per-PIN availability and manual courier booking notes in Admin.'
FROM public.delivery_providers
ON CONFLICT (provider_id) DO NOTHING;

-- 3. DELIVERY PIN CODES (Stored strictly as 6-digit TEXT, never INTEGER)
CREATE TABLE IF NOT EXISTS public.delivery_pincodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pincode TEXT UNIQUE NOT NULL CHECK (pincode ~ '^[1-9][0-9]{5}$'),
  city TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS delivery_pincodes_active_idx
  ON public.delivery_pincodes (pincode)
  WHERE is_active = true;

DROP TRIGGER IF EXISTS trg_delivery_pincodes_updated_at ON public.delivery_pincodes;
CREATE TRIGGER trg_delivery_pincodes_updated_at
  BEFORE UPDATE ON public.delivery_pincodes
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

-- 4. PER-PIN COURIER SERVICEABILITY MATRIX
CREATE TABLE IF NOT EXISTS public.pincode_courier_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pincode_id UUID NOT NULL REFERENCES public.delivery_pincodes(id) ON DELETE CASCADE,
  provider_id UUID NOT NULL REFERENCES public.delivery_providers(id) ON DELETE CASCADE,
  verification_status TEXT NOT NULL DEFAULT 'not_verified'
    CHECK (verification_status IN ('verified_available', 'not_serviceable', 'not_verified')),
  is_serviceable BOOLEAN NOT NULL DEFAULT false,
  shipping_charge NUMERIC(10, 2) CHECK (shipping_charge IS NULL OR shipping_charge >= 0),
  estimated_days TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT pca_pincode_provider_unique UNIQUE (pincode_id, provider_id),
  CONSTRAINT pca_status_serviceable_consistent CHECK (
    (verification_status = 'verified_available' AND is_serviceable = true)
    OR (verification_status IN ('not_serviceable', 'not_verified') AND is_serviceable = false)
  )
);

CREATE INDEX IF NOT EXISTS pca_pincode_id_idx ON public.pincode_courier_availability (pincode_id);
CREATE INDEX IF NOT EXISTS pca_provider_id_idx ON public.pincode_courier_availability (provider_id);

DROP TRIGGER IF EXISTS trg_pca_updated_at ON public.pincode_courier_availability;
CREATE TRIGGER trg_pca_updated_at
  BEFORE UPDATE ON public.pincode_courier_availability
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

-- 5. STORE LOCATIONS (Configurable pickup location + coordinates)
CREATE TABLE IF NOT EXISTS public.store_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL DEFAULT 'primary',
  store_name TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  pincode TEXT CHECK (pincode IS NULL OR pincode = '' OR pincode ~ '^[1-9][0-9]{5}$'),
  latitude DOUBLE PRECISION CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
  longitude DOUBLE PRECISION CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
  pickup_radius_km NUMERIC(6, 2) NOT NULL DEFAULT 5.00 CHECK (pickup_radius_km >= 0),
  is_active BOOLEAN NOT NULL DEFAULT false,
  opening_hours TEXT NOT NULL DEFAULT '',
  pickup_instructions TEXT NOT NULL DEFAULT '',
  contact_phone TEXT NOT NULL DEFAULT '',
  contact_email TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

DROP TRIGGER IF EXISTS trg_store_locations_updated_at ON public.store_locations;
CREATE TRIGGER trg_store_locations_updated_at
  BEFORE UPDATE ON public.store_locations
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

-- Insert an unconfigured default store record (admin sets real coordinates/address before enabling)
INSERT INTO public.store_locations (
  code,
  store_name,
  address,
  city,
  state,
  pincode,
  latitude,
  longitude,
  pickup_radius_km,
  is_active,
  opening_hours,
  pickup_instructions
)
VALUES (
  'primary',
  'B2B MENSWEAR Store',
  '',
  '',
  '',
  NULL,
  NULL,
  NULL,
  5.00,
  false,
  '',
  'Configure pickup hours, address, and GPS coordinates in Admin > Store Pickup.'
)
ON CONFLICT (code) DO NOTHING;

-- 6. SHIPPING SETTINGS (Free shipping threshold & pickup rules)
CREATE TABLE IF NOT EXISTS public.shipping_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton_key TEXT UNIQUE NOT NULL DEFAULT 'default',
  free_shipping_enabled BOOLEAN NOT NULL DEFAULT true,
  free_shipping_threshold NUMERIC(10, 2) NOT NULL DEFAULT 1000.00 CHECK (free_shipping_threshold >= 0),
  threshold_operator TEXT NOT NULL DEFAULT 'gt' CHECK (threshold_operator IN ('gt', 'gte')),
  applicable_methods TEXT[] NOT NULL DEFAULT ARRAY['st_courier', 'professional_courier', 'india_post']::TEXT[],
  apply_after_discount BOOLEAN NOT NULL DEFAULT false,
  pickup_enabled BOOLEAN NOT NULL DEFAULT true,
  pickup_radius_km NUMERIC(6, 2) NOT NULL DEFAULT 5.00 CHECK (pickup_radius_km >= 0),
  unverified_pincode_policy TEXT NOT NULL DEFAULT 'block' CHECK (unverified_pincode_policy IN ('block', 'admin_manual_review')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

DROP TRIGGER IF EXISTS trg_shipping_settings_updated_at ON public.shipping_settings;
CREATE TRIGGER trg_shipping_settings_updated_at
  BEFORE UPDATE ON public.shipping_settings
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

INSERT INTO public.shipping_settings (
  singleton_key,
  free_shipping_enabled,
  free_shipping_threshold,
  threshold_operator,
  applicable_methods,
  apply_after_discount,
  pickup_enabled,
  pickup_radius_km,
  unverified_pincode_policy
)
VALUES (
  'default',
  true,
  1000.00,
  'gt',
  ARRAY['st_courier', 'professional_courier', 'india_post']::TEXT[],
  false,
  true,
  5.00,
  'block'
)
ON CONFLICT (singleton_key) DO NOTHING;

-- 7. SITE & MERCHANT VERIFICATION SETTINGS (Zero fabricated legal info)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton_key TEXT UNIQUE NOT NULL DEFAULT 'default',
  legal_business_name TEXT NOT NULL DEFAULT 'B2B MENSWEAR',
  brand_name TEXT NOT NULL DEFAULT 'B2B MENSWEAR',
  support_email TEXT NOT NULL DEFAULT '',
  support_phone TEXT NOT NULL DEFAULT '',
  support_hours TEXT NOT NULL DEFAULT '',
  registered_address TEXT NOT NULL DEFAULT '',
  gst_number TEXT NOT NULL DEFAULT '',
  business_registration_number TEXT NOT NULL DEFAULT '',
  return_window_days INTEGER CHECK (return_window_days IS NULL OR return_window_days >= 0),
  cancellation_window_hours INTEGER CHECK (cancellation_window_hours IS NULL OR cancellation_window_hours >= 0),
  refund_processing_days TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

DROP TRIGGER IF EXISTS trg_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

INSERT INTO public.site_settings (singleton_key, legal_business_name, brand_name)
VALUES ('default', 'B2B MENSWEAR', 'B2B MENSWEAR')
ON CONFLICT (singleton_key) DO NOTHING;
