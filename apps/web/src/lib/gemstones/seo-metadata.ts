import type { Metadata } from "next";
import { BreadcrumbItem } from "@/components/ui/breadcrumbs";
import { GemstoneCatalogSection, GemstoneProduct } from "@/types/gemstone";
import { resolveGemstoneImageUrl } from "@/lib/gemstones/constants";
import { buildPageMetadata } from "@/lib/seo/metadata";

const BRAND_SUFFIX_PATTERN =
  /\s*\|\s*Libra\s*Gems(?:\s*&\s*Trading\s*Co\.?(?:,\s*Ltd\.?)?)?$/i;

export interface GemstoneSeoTitleInput {
  name?: string | null;
  variety?: string | null;
  species?: string | null;
  seoTitle?: string | null;
}

export interface GemstoneSeoDescriptionInput {
  name?: string | null;
  lotReference?: string | null;
  catalogCategory?: GemstoneCatalogSection | string | null;
  metaDescription?: string | null;
  shortDescription?: string | null;
  fullOverview?: string | null;
}

/**
 * Resolves the page title segment (without brand suffix) from custom `seoTitle`
 * or verified product attributes when custom overrides are omitted.
 */
export function resolveGemstoneSeoTitle(input: GemstoneSeoTitleInput): string {
  const custom = (input.seoTitle ?? "").trim();
  if (custom) {
    return custom;
  }

  const baseName = (input.name ?? "").trim() || "Wholesale Gemstone Lot";
  if (baseName.length > 52) {
    return baseName;
  }

  const qualifier = (input.variety ?? "").trim() || (input.species ?? "").trim() || "Natural Gemstone";
  return `${baseName} | ${qualifier}`;
}

/**
 * Formats a product page title identically to the rendered HTML `<title>`
 * (preventing duplicate brand suffixes when matching `layout.tsx` templating).
 */
export function formatGemstoneSerpTitle(rawTitle: string): string {
  const cleaned = rawTitle.replace(BRAND_SUFFIX_PATTERN, "").trim() || rawTitle.trim();
  return `${cleaned} | Libra Gems & Trading Co.`;
}

/**
 * Resolves a concise, accurate meta description (<= 160 chars) from custom
 * `metaDescription`, `shortDescription`, `fullOverview`, or factual fallbacks.
 */
export function resolveGemstoneSeoDescription(input: GemstoneSeoDescriptionInput): string {
  const baseName = (input.name ?? "").trim() || "Natural Gemstone";
  const categoryLabel =
    input.catalogCategory === "faceted-single-stones"
      ? "Faceted Single Stone"
      : "Wholesale Gemstone Lot";
  const lotRefSuffix = input.lotReference?.trim() ? ` (${input.lotReference.trim()})` : "";

  const rawDescription =
    (input.metaDescription ?? "").trim() ||
    (input.shortDescription ?? "").trim() ||
    (input.fullOverview ?? "").trim() ||
    `${baseName}${lotRefSuffix} — ${categoryLabel} held at Libra Gems & Trading Co., Bangkok. Direct B2B wholesale supply with CIBJO disclosures.`;

  return rawDescription.length > 160
    ? `${rawDescription.slice(0, 157).trimEnd()}...`
    : rawDescription;
}

/**
 * Generates clean, keyword-focused SEO title, meta description, Open Graph image,
 * Twitter Card, and self-referencing canonical URL directly from verified product attributes.
 */
export function buildGemstoneProductMetadata(product: GemstoneProduct): Metadata {
  const resolvedTitle = resolveGemstoneSeoTitle(product);
  const resolvedDescription = resolveGemstoneSeoDescription(product);
  const socialImage = product.socialImagePath?.trim()
    ? resolveGemstoneImageUrl(product.socialImagePath.trim())
    : product.images[0]?.src;

  return buildPageMetadata({
    title: resolvedTitle,
    description: resolvedDescription,
    path: `/gemstones/${product.slug}`,
    ogImage: socialImage,
  });
}

/**
 * Builds consistent hierarchical breadcrumbs matching the product's primary collection.
 */
export function getGemstoneBreadcrumbs(product: GemstoneProduct): BreadcrumbItem[] {
  const isSingle = product.catalogCategory === "faceted-single-stones";
  return [
    { label: "Home", href: "/" },
    { label: "Gemstone Catalogue", href: "/gemstones" },
    {
      label: isSingle ? "Faceted Single Stones" : "Gemstone Lots",
      href: isSingle ? "/gemstones/faceted-single-stones" : "/gemstones/gemstone-lots",
    },
    { label: product.name },
  ];
}
