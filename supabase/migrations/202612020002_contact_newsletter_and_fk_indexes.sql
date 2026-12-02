-- ================================================================
-- MIGRATION 006: CONTACT INQUIRIES, NEWSLETTER SUBSCRIBERS & FK INDEXES
-- Persists customer inquiries and newsletter signups in Supabase with
-- admin-only RLS, and indexes remaining foreign key columns.
-- ================================================================

CREATE TABLE IF NOT EXISTS public.contact_inquiries (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT DEFAULT '',
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  email_sent BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'replied', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS contact_inquiries_status_created_idx
  ON public.contact_inquiries (status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  coupon_code TEXT NOT NULL DEFAULT 'B2BFIRST15',
  source TEXT NOT NULL DEFAULT 'footer',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS newsletter_subscribers_created_idx
  ON public.newsletter_subscribers (created_at DESC);

ALTER TABLE public.contact_inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "contact_inquiries_admin_all" ON public.contact_inquiries;
CREATE POLICY "contact_inquiries_admin_all"
  ON public.contact_inquiries
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

DROP POLICY IF EXISTS "newsletter_subscribers_admin_all" ON public.newsletter_subscribers;
CREATE POLICY "newsletter_subscribers_admin_all"
  ON public.newsletter_subscribers
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

-- Index remaining foreign keys for Postgres query optimization
CREATE INDEX IF NOT EXISTS shipment_events_created_by_idx
  ON public.shipment_events (created_by);

CREATE INDEX IF NOT EXISTS reviews_reviewed_by_idx
  ON public.reviews (reviewed_by);
