import {
  FormType,
  WeightUnit,
  OriginVerificationStatus,
  TreatmentStatus,
  CibjoCode,
  CertificationStatus,
  AvailabilityStatus,
  PricingMode,
  PublicationStatus,
  CurrencyCode,
  ImageViewType,
} from "@/types/database.types";
import { GemstoneCatalogSection, GemstoneCategory, GemstoneForm } from "@/types/gemstone";

export const GEMSTONE_STORAGE_BUCKET = "gemstone-images";
export const MAX_IMAGE_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const ALLOWED_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export const CATEGORY_IDS = {
  FACETED_SINGLE_STONES: "a1000000-0000-0000-0000-000000000005",
  GEMSTONE_LOTS: "a1000000-0000-0000-0000-000000000006",
  ROUGH: "a1000000-0000-0000-0000-000000000001",
  MINERAL: "a1000000-0000-0000-0000-000000000002",
  CUT: "a1000000-0000-0000-0000-000000000003",
  BEADS: "a1000000-0000-0000-0000-000000000004",
} as const;

export interface CategoryOption {
  id: string;
  slug: string;
  name: string;
  isLotCategory: boolean;
  defaultForm: FormType;
  skuPrefix: string;
}

export const CORE_CATEGORY_OPTIONS: CategoryOption[] = [
  {
    id: CATEGORY_IDS.FACETED_SINGLE_STONES,
    slug: "faceted-single-stones",
    name: "Faceted Single Stones",
    isLotCategory: false,
    defaultForm: "cut_stone",
    skuPrefix: "LG-FS",
  },
  {
    id: CATEGORY_IDS.GEMSTONE_LOTS,
    slug: "gemstone-lots",
    name: "Gemstone Lots",
    isLotCategory: true,
    defaultForm: "faceted_suite_lot",
    skuPrefix: "LG-LOT",
  },
  {
    id: CATEGORY_IDS.ROUGH,
    slug: "rough",
    name: "Rough Gemstones",
    isLotCategory: true,
    defaultForm: "rough_parcel",
    skuPrefix: "LG-RGH",
  },
  {
    id: CATEGORY_IDS.MINERAL,
    slug: "mineral",
    name: "Mineral Specimens",
    isLotCategory: true,
    defaultForm: "mineral_rough",
    skuPrefix: "LG-MIN",
  },
  {
    id: CATEGORY_IDS.CUT,
    slug: "cut",
    name: "Cut Gemstones",
    isLotCategory: false,
    defaultForm: "cut_stone",
    skuPrefix: "LG-CUT",
  },
  {
    id: CATEGORY_IDS.BEADS,
    slug: "beads",
    name: "Stone Beads & Calibrated Material",
    isLotCategory: true,
    defaultForm: "calibrated_beads",
    skuPrefix: "LG-BD",
  },
];

export const FORM_TYPE_TO_LABEL: Record<FormType, GemstoneForm> = {
  cut_stone: "Precision Cut Stone",
  faceted_suite_lot: "Faceted Suite Lot",
  rough_parcel: "Rough Parcel",
  mineral_rough: "Mineral / Rough",
  calibrated_beads: "Calibrated Beads",
};

export const FORM_LABEL_TO_TYPE: Record<GemstoneForm, FormType> = {
  "Precision Cut Stone": "cut_stone",
  "Faceted Suite Lot": "faceted_suite_lot",
  "Rough Parcel": "rough_parcel",
  "Mineral / Rough": "mineral_rough",
  "Calibrated Beads": "calibrated_beads",
};

export const WEIGHT_UNIT_OPTIONS: Array<{ value: WeightUnit; label: string }> = [
  { value: "ct", label: "Carats (ct)" },
  { value: "g", label: "Grams (g)" },
  { value: "kg", label: "Kilograms (kg)" },
  { value: "pcs", label: "Pieces (pcs)" },
];

export const CURRENCY_OPTIONS: Array<{ value: CurrencyCode; symbol: string; label: string }> = [
  { value: "USD", symbol: "$", label: "USD ($)" },
  { value: "THB", symbol: "฿", label: "THB (฿)" },
  { value: "EUR", symbol: "€", label: "EUR (€)" },
  { value: "GBP", symbol: "£", label: "GBP (£)" },
];

export const ORIGIN_VERIFICATION_OPTIONS: Array<{
  value: OriginVerificationStatus;
  label: string;
}> = [
  { value: "verified", label: "Verified (Laboratory Memo)" },
  { value: "trade_consensus", label: "Trade Consensus (Parcel Provenance)" },
  { value: "unverified", label: "Unverified / Not Specified" },
];

export const TREATMENT_STATUS_OPTIONS: Array<{
  value: TreatmentStatus;
  cibjoCode: CibjoCode;
  label: string;
}> = [
  { value: "natural_untreated", cibjoCode: "N", label: "Natural Untreated (Code N)" },
  { value: "stabilized", cibjoCode: "T", label: "Traditionally Treated / Stabilized (Code T)" },
  { value: "enhanced", cibjoCode: "E", label: "Enhanced / Laboratory Process (Code E)" },
  { value: "unverified", cibjoCode: "N", label: "Pending Inspection / Unverified" },
];

export const CERTIFICATION_STATUS_OPTIONS: Array<{
  value: CertificationStatus;
  label: string;
}> = [
  { value: "certified", label: "Certified (Laboratory Report Attached)" },
  { value: "pending_verification", label: "Pending Lab Verification" },
  { value: "available_on_request", label: "Lab Memo Available on Request" },
];

export const PUBLICATION_STATUS_OPTIONS: Array<{
  value: PublicationStatus;
  label: string;
}> = [
  { value: "draft", label: "Draft (Private)" },
  { value: "published", label: "Published (Live on Website)" },
  { value: "unpublished", label: "Unpublished (Hidden / Noindex)" },
];

export const PRICING_MODE_OPTIONS: Array<{
  value: PricingMode;
  label: string;
  description: string;
}> = [
  {
    value: "enquiry_for_price",
    label: "Enquiry for Price",
    description: "Hide price from public visitors and display an enquiry CTA.",
  },
  {
    value: "public_price",
    label: "Public Price",
    description: "Display the entered price and currency on the public product page.",
  },
];

export const AVAILABILITY_STATUS_OPTIONS: Array<{
  value: AvailabilityStatus;
  label: string;
}> = [
  { value: "available", label: "Available" },
  { value: "unavailable", label: "Unavailable" },
];

export function isProductAvailable(status?: string | null): boolean {
  return !status || status === "available" || status === "in_stock";
}

export function normalizeAvailabilityStatus(status?: string | null): "available" | "unavailable" {
  return isProductAvailable(status) ? "available" : "unavailable";
}

export function isStrictGemstoneLotCategory(
  categoryId?: string | null,
  categorySlug?: string | null
): boolean {
  if (categorySlug === "gemstone-lots") return true;
  if (categoryId === CATEGORY_IDS.GEMSTONE_LOTS) return true;
  return false;
}

export const IMAGE_VIEW_OPTIONS: Array<{ value: ImageViewType; label: string }> = [
  { value: "overview", label: "Overview" },
  { value: "table", label: "Crown / Table View" },
  { value: "pavilion", label: "Profile / Pavilion" },
  { value: "facet", label: "Facet Reflection" },
  { value: "macro", label: "Macro Detail" },
  { value: "scale", label: "Scale / Caliper" },
  { value: "matrix", label: "Matrix / Slab" },
];

export function isLotCategoryId(categoryId?: string | null, categorySlug?: string | null): boolean {
  if (categorySlug === "gemstone-lots" || categorySlug === "rough" || categorySlug === "mineral" || categorySlug === "beads") {
    return true;
  }
  if (categorySlug === "faceted-single-stones" || categorySlug === "cut") {
    return false;
  }
  return (
    categoryId === CATEGORY_IDS.GEMSTONE_LOTS ||
    categoryId === CATEGORY_IDS.ROUGH ||
    categoryId === CATEGORY_IDS.MINERAL ||
    categoryId === CATEGORY_IDS.BEADS
  );
}

export function resolveCatalogSection(
  categoryId?: string | null,
  categorySlug?: string | null,
  form?: FormType | string | null
): GemstoneCatalogSection {
  if (categorySlug === "faceted-single-stones" || categoryId === CATEGORY_IDS.FACETED_SINGLE_STONES) {
    return "faceted-single-stones";
  }
  if (
    categorySlug === "gemstone-lots" ||
    categoryId === CATEGORY_IDS.GEMSTONE_LOTS ||
    form === "faceted_suite_lot" ||
    form === "rough_parcel" ||
    form === "mineral_rough" ||
    form === "calibrated_beads"
  ) {
    return "gemstone-lots";
  }
  if (form === "cut_stone" || categorySlug === "cut" || categoryId === CATEGORY_IDS.CUT) {
    return "faceted-single-stones";
  }
  return "gemstone-lots";
}

export function resolveLegacyCategorySlug(
  categorySlug?: string | null,
  form?: FormType | string | null
): GemstoneCategory {
  if (
    categorySlug === "rough" ||
    categorySlug === "mineral" ||
    categorySlug === "cut" ||
    categorySlug === "beads" ||
    categorySlug === "faceted-single-stones" ||
    categorySlug === "gemstone-lots"
  ) {
    return categorySlug;
  }
  if (form === "rough_parcel") return "rough";
  if (form === "mineral_rough") return "mineral";
  if (form === "calibrated_beads") return "beads";
  if (form === "cut_stone" || form === "faceted_suite_lot") return "cut";
  return "faceted-single-stones";
}

/**
 * Resolves either a local /images/... path, full URL, or Supabase Storage object path
 * into a browser-loadable image URL.
 */
export function resolveGemstoneImageUrl(storagePath: string): string {
  const trimmed = (storagePath ?? "").trim();
  if (!trimmed) {
    return "/images/gemstones/hero-editorial-inventory.jpg";
  }
  if (trimmed.startsWith("/") || trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  const baseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
  if (!baseUrl) {
    return `/${trimmed.replace(/^\/+/, "")}`;
  }
  const cleanKey = trimmed.replace(/^gemstone-images\//, "").replace(/^\/+/, "");
  return `${baseUrl}/storage/v1/object/public/${GEMSTONE_STORAGE_BUCKET}/${cleanKey}`;
}

/**
 * Inspects binary file headers (magic bytes) to verify true image format
 * independently of client-supplied MIME headers or filenames.
 */
export function detectImageMimeType(buffer: Uint8Array): AllowedImageMimeType | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: RIFF .... WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

export function getExtensionForMimeType(mime: AllowedImageMimeType): "jpg" | "png" | "webp" {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  return "jpg";
}
