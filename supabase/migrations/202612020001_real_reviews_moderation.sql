-- ================================================================
-- MIGRATION 005: REAL REVIEWS & ADMIN MODERATION WORKFLOW
-- Requires admin approval before reviews appear publicly or affect ratings.
-- ================================================================

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS admin_note TEXT;

ALTER TABLE public.reviews
  ALTER COLUMN verified_purchase SET DEFAULT false;

CREATE INDEX IF NOT EXISTS reviews_status_created_idx
  ON public.reviews (status, created_at DESC);

CREATE INDEX IF NOT EXISTS reviews_product_status_idx
  ON public.reviews (product_id, status, created_at DESC);

-- Recompute product rating and review_count strictly from approved reviews
CREATE OR REPLACE FUNCTION private.sync_product_review_metrics()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_old_pid TEXT;
  v_new_pid TEXT;
BEGIN
  v_old_pid := OLD.product_id;
  v_new_pid := NEW.product_id;

  IF v_new_pid IS NOT NULL THEN
    UPDATE public.products p
    SET
      rating = COALESCE((
        SELECT ROUND(AVG(r.rating)::numeric, 2)
        FROM public.reviews r
        WHERE r.product_id = v_new_pid AND r.status = 'approved'
      ), 0),
      review_count = COALESCE((
        SELECT COUNT(*)::integer
        FROM public.reviews r
        WHERE r.product_id = v_new_pid AND r.status = 'approved'
      ), 0)
    WHERE p.id = v_new_pid;
  END IF;

  IF v_old_pid IS NOT NULL AND v_old_pid IS DISTINCT FROM v_new_pid THEN
    UPDATE public.products p
    SET
      rating = COALESCE((
        SELECT ROUND(AVG(r.rating)::numeric, 2)
        FROM public.reviews r
        WHERE r.product_id = v_old_pid AND r.status = 'approved'
      ), 0),
      review_count = COALESCE((
        SELECT COUNT(*)::integer
        FROM public.reviews r
        WHERE r.product_id = v_old_pid AND r.status = 'approved'
      ), 0)
    WHERE p.id = v_old_pid;
  END IF;

  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION private.sync_product_review_metrics() FROM PUBLIC, anon, authenticated;

-- Sync existing product review aggregates immediately
UPDATE public.products p
SET
  rating = COALESCE((
    SELECT ROUND(AVG(r.rating)::numeric, 2)
    FROM public.reviews r
    WHERE r.product_id = p.id AND r.status = 'approved'
  ), 0),
  review_count = COALESCE((
    SELECT COUNT(*)::integer
    FROM public.reviews r
    WHERE r.product_id = p.id AND r.status = 'approved'
  ), 0);

-- Hardened RLS policies for moderated reviews
DROP POLICY IF EXISTS "Public read reviews" ON public.reviews;
DROP POLICY IF EXISTS "Allow modify reviews" ON public.reviews;
DROP POLICY IF EXISTS "reviews_public_select" ON public.reviews;
DROP POLICY IF EXISTS "reviews_auth_insert_own" ON public.reviews;
DROP POLICY IF EXISTS "reviews_owner_or_admin_delete" ON public.reviews;
DROP POLICY IF EXISTS "reviews_admin_update" ON public.reviews;

CREATE POLICY "reviews_public_select"
  ON public.reviews
  FOR SELECT
  USING (
    status = 'approved'
    OR user_id = (select auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );

CREATE POLICY "reviews_auth_insert_own"
  ON public.reviews
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND status = 'pending'
    AND verified_purchase = false
  );

CREATE POLICY "reviews_admin_update"
  ON public.reviews
  FOR UPDATE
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

CREATE POLICY "reviews_owner_or_admin_delete"
  ON public.reviews
  FOR DELETE
  TO authenticated
  USING (
    user_id = (select auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.admin_users au
      WHERE au.user_id = (select auth.uid()) AND au.is_active = true
    )
  );
