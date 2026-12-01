-- ================================================================
-- MIGRATION 004: ADD ENABLE/DISABLE FLAG TO CATEGORIES
-- Allows admin to enable or disable categories without deleting data.
-- ================================================================

ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

CREATE INDEX IF NOT EXISTS categories_active_idx
  ON public.categories (is_active, featured);
