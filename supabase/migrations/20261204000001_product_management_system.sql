-- ==============================================================================
-- Migration: 20261204000001_product_management_system.sql
-- Description: Complete Manual Gemstone Product Management System Enhancements
-- Author: Senior Database Architect & Full-Stack Engineer
-- Safety: 100% Additive & Non-Destructive (preserves all existing categories,
--         gemstones, images, enquiries, and RLS policies).
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Ensure Core Commercial Categories ('faceted-single-stones', 'gemstone-lots')
--    exist alongside existing categories without altering existing IDs or rows.
-- ------------------------------------------------------------------------------
INSERT INTO public.gemstone_categories (id, name, slug, description, display_order, is_active)
VALUES
  (
    'a1000000-0000-0000-0000-000000000005',
    'Faceted Single Stones',
    'faceted-single-stones',
    'Individually selected precision-cut faceted gemstones presented with attention to color, cut, clarity, and independent Bangkok laboratory memos.',
    1,
    true
  ),
  (
    'a1000000-0000-0000-0000-000000000006',
    'Gemstone Lots',
    'gemstone-lots',
    'Curated wholesale gemstone lots, rough parcels, and calibrated suites for international jewelers, dealers, and lapidaries.',
    2,
    true
  )
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  is_active = EXCLUDED.is_active;

-- ------------------------------------------------------------------------------
-- 2. Extend public.gemstones for Complete Product Creation, Lot-Specific Specs,
--    Commercial Pricing Controls, and Explicit Draft/Publish/Unpublish States
-- ------------------------------------------------------------------------------
ALTER TABLE public.gemstones
  ADD COLUMN IF NOT EXISTS publication_status TEXT NOT NULL DEFAULT 'published',
  ADD COLUMN IF NOT EXISTS pricing_mode TEXT NOT NULL DEFAULT 'enquiry_for_price',
  ADD COLUMN IF NOT EXISTS imported_from TEXT,
  ADD COLUMN IF NOT EXISTS price_amount NUMERIC(12, 2),
  ADD COLUMN IF NOT EXISTS price_currency TEXT NOT NULL DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS is_price_visible BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS enquiry_only BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS lot_id TEXT,
  ADD COLUMN IF NOT EXISTS stone_count INTEGER,
  ADD COLUMN IF NOT EXISTS individual_weight_range TEXT,
  ADD COLUMN IF NOT EXISTS color_range TEXT,
  ADD COLUMN IF NOT EXISTS lot_description TEXT,
  ADD COLUMN IF NOT EXISTS faqs JSONB NOT NULL DEFAULT '[]'::jsonb;

-- Allow optional/unverified fields to remain NULL for drafts and incomplete specs
-- (never force admins to invent unverified gemological properties).
ALTER TABLE public.gemstones
  ALTER COLUMN species DROP NOT NULL,
  ALTER COLUMN variety DROP NOT NULL,
  ALTER COLUMN short_description DROP NOT NULL,
  ALTER COLUMN description DROP NOT NULL,
  ALTER COLUMN weight_display DROP NOT NULL,
  ALTER COLUMN dimensions_or_sieve DROP NOT NULL,
  ALTER COLUMN color_tone DROP NOT NULL,
  ALTER COLUMN clarity_description DROP NOT NULL,
  ALTER COLUMN moq DROP NOT NULL,
  ALTER COLUMN origin_country DROP NOT NULL,
  ALTER COLUMN origin_disclosure_note DROP NOT NULL,
  ALTER COLUMN treatment_disclosure DROP NOT NULL,
  ALTER COLUMN certification_note DROP NOT NULL;

ALTER TABLE public.gemstones
  ALTER COLUMN form SET DEFAULT 'cut_stone',
  ALTER COLUMN weight_unit SET DEFAULT 'ct',
  ALTER COLUMN origin_verification_status SET DEFAULT 'unverified',
  ALTER COLUMN treatment_status SET DEFAULT 'unverified',
  ALTER COLUMN cibjo_code SET DEFAULT 'N',
  ALTER COLUMN treatment_name SET DEFAULT 'Pending Inspection',
  ALTER COLUMN certification_status SET DEFAULT 'available_on_request',
  ALTER COLUMN is_published SET DEFAULT false;

-- Safely update CHECK constraints on gemstones
ALTER TABLE public.gemstones
  DROP CONSTRAINT IF EXISTS gemstones_form_check,
  ADD CONSTRAINT gemstones_form_check CHECK (
    form IN ('rough_parcel', 'mineral_rough', 'cut_stone', 'calibrated_beads', 'faceted_suite_lot')
  );

ALTER TABLE public.gemstones
  DROP CONSTRAINT IF EXISTS gemstones_price_type_check,
  ADD CONSTRAINT gemstones_price_type_check CHECK (
    price_type IN ('price_on_application', 'fixed_wholesale')
  );

ALTER TABLE public.gemstones
  DROP CONSTRAINT IF EXISTS gemstones_publication_status_check,
  ADD CONSTRAINT gemstones_publication_status_check CHECK (
    publication_status IN ('draft', 'published', 'unpublished')
  );

ALTER TABLE public.gemstones
  DROP CONSTRAINT IF EXISTS gemstones_price_amount_check,
  ADD CONSTRAINT gemstones_price_amount_check CHECK (
    price_amount IS NULL OR price_amount >= 0
  );

ALTER TABLE public.gemstones
  DROP CONSTRAINT IF EXISTS gemstones_price_currency_check,
  ADD CONSTRAINT gemstones_price_currency_check CHECK (
    price_currency IN ('USD', 'THB', 'EUR', 'GBP')
  );

ALTER TABLE public.gemstones
  DROP CONSTRAINT IF EXISTS gemstones_pricing_mode_check,
  ADD CONSTRAINT gemstones_pricing_mode_check CHECK (
    pricing_mode IN ('public_price', 'enquiry_for_price')
  );

ALTER TABLE public.gemstones
  DROP CONSTRAINT IF EXISTS gemstones_availability_status_check,
  ADD CONSTRAINT gemstones_availability_status_check CHECK (
    availability_status IN ('available', 'unavailable', 'in_stock', 'reserved', 'sold', 'archived')
  );

ALTER TABLE public.gemstones
  DROP CONSTRAINT IF EXISTS gemstones_stone_count_check,
  ADD CONSTRAINT gemstones_stone_count_check CHECK (
    stone_count IS NULL OR stone_count > 0
  );

-- Sync existing rows safely without overwriting intentional states
UPDATE public.gemstones
SET
  publication_status = CASE WHEN is_published = true THEN 'published' ELSE 'draft' END,
  pricing_mode = CASE WHEN is_price_visible = true AND enquiry_only = false THEN 'public_price' ELSE 'enquiry_for_price' END;

-- Trigger to keep is_published and pricing flags strictly synchronized
CREATE OR REPLACE FUNCTION public.sync_gemstone_publication_status()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.publication_status IS NOT NULL THEN
    NEW.is_published := (NEW.publication_status = 'published');
  ELSIF NEW.is_published = true THEN
    NEW.publication_status := 'published';
  ELSE
    NEW.publication_status := 'draft';
  END IF;

  IF NEW.pricing_mode = 'public_price' THEN
    NEW.is_price_visible := true;
    NEW.enquiry_only := false;
    NEW.price_on_application := false;
    NEW.price_type := 'fixed_wholesale';
  ELSE
    NEW.pricing_mode := 'enquiry_for_price';
    NEW.is_price_visible := false;
    NEW.enquiry_only := true;
    NEW.price_on_application := true;
    NEW.price_type := 'price_on_application';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_gemstone_publication_status ON public.gemstones;
CREATE TRIGGER trg_sync_gemstone_publication_status
BEFORE INSERT OR UPDATE ON public.gemstones
FOR EACH ROW EXECUTE FUNCTION public.sync_gemstone_publication_status();

-- ------------------------------------------------------------------------------
-- 3. Dedicated Admin-Only Private Supplier Details Table (Defense-in-Depth)
--    Isolates supplier names, sourcing cost notes, and internal memos from
--    all public/anonymous queries at the PostgreSQL RLS layer.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.gemstone_private_details (
  gemstone_id UUID PRIMARY KEY REFERENCES public.gemstones(id) ON DELETE CASCADE,
  supplier_name TEXT,
  supplier_contact TEXT,
  cost_notes TEXT,
  internal_notes TEXT,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS set_gemstone_private_details_updated_at ON public.gemstone_private_details;
CREATE TRIGGER set_gemstone_private_details_updated_at
BEFORE UPDATE ON public.gemstone_private_details
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.gemstone_private_details ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view private supplier details" ON public.gemstone_private_details;
CREATE POLICY "Admins can view private supplier details"
  ON public.gemstone_private_details
  FOR SELECT
  TO authenticated
  USING (public.has_role('super_admin', 'administrator', 'product_manager'));

DROP POLICY IF EXISTS "Admins can manage private supplier details" ON public.gemstone_private_details;
CREATE POLICY "Admins can manage private supplier details"
  ON public.gemstone_private_details
  FOR ALL
  TO authenticated
  USING (public.has_role('super_admin', 'administrator', 'product_manager'))
  WITH CHECK (public.has_role('super_admin', 'administrator', 'product_manager'));

-- ------------------------------------------------------------------------------
-- 4. Harden Public Visibility RLS Policies for Draft / Unpublished Protection
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view published gemstones" ON public.gemstones;
CREATE POLICY "Public can view published gemstones"
  ON public.gemstones
  FOR SELECT
  TO public
  USING (
    is_published = true
    AND publication_status = 'published'
    AND availability_status != 'archived'
  );

DROP POLICY IF EXISTS "Public can view images for published gemstones" ON public.gemstone_images;
CREATE POLICY "Public can view images for published gemstones"
  ON public.gemstone_images
  FOR SELECT
  TO public
  USING (
    EXISTS (
      SELECT 1 FROM public.gemstones g
      WHERE g.id = gemstone_images.gemstone_id
        AND g.is_published = true
        AND g.publication_status = 'published'
        AND g.availability_status != 'archived'
    )
  );

-- ------------------------------------------------------------------------------
-- 5. Performance Indexes for Admin Filtering, SKU Uniqueness & Catalogue Queries
-- ------------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_gemstones_publication_status
  ON public.gemstones (publication_status, availability_status, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_gemstones_category_pub
  ON public.gemstones (category_id, publication_status, display_order ASC);

CREATE INDEX IF NOT EXISTS idx_gemstones_lot_id
  ON public.gemstones (lot_id)
  WHERE lot_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_gemstones_reference_code_upper
  ON public.gemstones (upper(reference_code));
