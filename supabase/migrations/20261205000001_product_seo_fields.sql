-- ==============================================================================
-- Migration: 20261205000001_product_seo_fields.sql
-- Description: Additive SEO Metadata Columns for Individual Gemstone Products
-- Safety: 100% Additive & Non-Destructive (all columns nullable; preserves existing data).
-- ==============================================================================

ALTER TABLE public.gemstones
  ADD COLUMN IF NOT EXISTS seo_title TEXT,
  ADD COLUMN IF NOT EXISTS meta_description TEXT,
  ADD COLUMN IF NOT EXISTS seo_h1 TEXT,
  ADD COLUMN IF NOT EXISTS social_image_path TEXT;

COMMENT ON COLUMN public.gemstones.seo_title IS 'Optional admin-curated SEO page title (without duplicate brand suffix)';
COMMENT ON COLUMN public.gemstones.meta_description IS 'Optional admin-curated meta description for search snippets';
COMMENT ON COLUMN public.gemstones.seo_h1 IS 'Optional product page H1 override displayed in GemstoneDetailView';
COMMENT ON COLUMN public.gemstones.social_image_path IS 'Optional storage path or URL for Open Graph / Twitter social preview image';
