-- ================================================================
-- WEBSITE THEME ACCENT COLOR, HERO TEXT/SLOGANS & REALTIME SYNC
-- Adds dynamic theme & homepage hero/slogan columns to public.site_settings
-- and enables Supabase Realtime broadcasts for instant updates across all users.
-- ================================================================

ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS accent_color TEXT NOT NULL DEFAULT '#E50914',
  ADD COLUMN IF NOT EXISTS hero_badge TEXT NOT NULL DEFAULT 'NEW SEASON',
  ADD COLUMN IF NOT EXISTS hero_title TEXT NOT NULL DEFAULT 'STYLE THAT DEFINES YOU.',
  ADD COLUMN IF NOT EXISTS hero_highlight_word TEXT NOT NULL DEFAULT 'DEFINES',
  ADD COLUMN IF NOT EXISTS hero_subtitle TEXT NOT NULL DEFAULT 'Discover precision-tailored menswear crafted from Supima cotton, Italian wool and Japanese denim.',
  ADD COLUMN IF NOT EXISTS hero_primary_cta_text TEXT NOT NULL DEFAULT 'Shop Now',
  ADD COLUMN IF NOT EXISTS hero_primary_cta_link TEXT NOT NULL DEFAULT '/shop',
  ADD COLUMN IF NOT EXISTS hero_secondary_cta_text TEXT NOT NULL DEFAULT 'Explore Collection',
  ADD COLUMN IF NOT EXISTS hero_secondary_cta_link TEXT NOT NULL DEFAULT '/categories',
  ADD COLUMN IF NOT EXISTS hero_image_url TEXT NOT NULL DEFAULT 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=1600&q=80',
  ADD COLUMN IF NOT EXISTS editorial_atelier_badge TEXT NOT NULL DEFAULT 'Direct From Atelier',
  ADD COLUMN IF NOT EXISTS editorial_atelier_text TEXT NOT NULL DEFAULT 'Eliminating traditional middleman markups so you experience bespoke-grade tailoring at fair prices.',
  ADD COLUMN IF NOT EXISTS editorial_eyebrow TEXT NOT NULL DEFAULT 'The B2B Difference',
  ADD COLUMN IF NOT EXISTS editorial_title TEXT NOT NULL DEFAULT 'Precision Engineering In Every Stitch',
  ADD COLUMN IF NOT EXISTS editorial_subtitle TEXT NOT NULL DEFAULT 'At B2B Mens Wear, we do not follow fleeting fads. We design enduring menswear silhouettes cut with architectural precision. Every button is hand-anchored, every seam is micro-finished, and every textile is tested for lifelong durability.';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_site_settings_accent_color_hex'
      AND conrelid = 'public.site_settings'::regclass
  ) THEN
    ALTER TABLE public.site_settings
      ADD CONSTRAINT chk_site_settings_accent_color_hex
      CHECK (accent_color ~ '^#[0-9A-Fa-f]{6}$');
  END IF;
END $$;

-- Ensure immediate Realtime broadcast of theme/hero updates to all connected clients
ALTER TABLE public.site_settings REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = 'site_settings'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.site_settings;
    END IF;
  END IF;
END $$;
