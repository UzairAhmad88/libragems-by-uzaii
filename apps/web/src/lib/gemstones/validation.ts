import { z } from "zod";
import { CORE_CATEGORY_OPTIONS, isLotCategoryId } from "./constants";

const trimOptionalString = (max: number) =>
  z
    .string()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => {
      const t = (v ?? "").trim();
      return t.length > 0 ? t : null;
    });

export const gemstoneImageInputSchema = z.object({
  id: z.string().optional(),
  storagePath: z.string().trim().min(1, "Image path is required").max(500),
  altText: z
    .string()
    .trim()
    .min(2, "Descriptive alt text is required")
    .max(300),
  caption: trimOptionalString(300),
  viewType: z
    .enum(["overview", "macro", "scale", "table", "pavilion", "facet", "matrix"])
    .default("overview"),
  displayOrder: z.number().int().min(0).default(0),
  isPrimary: z.boolean().default(false),
  isPlaceholder: z.boolean().default(false),
});

export const privateSupplierInputSchema = z
  .object({
    supplierName: trimOptionalString(200),
    supplierContact: trimOptionalString(200),
    costNotes: trimOptionalString(1000),
    internalNotes: trimOptionalString(2000),
  })
  .optional();

export const gemstoneUpsertSchema = z.object({
  name: z.string().trim().min(2, "Product name is required (min 2 characters)").max(180),
  slug: z
    .string()
    .trim()
    .min(2, "URL slug is required")
    .max(160)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must contain lowercase letters, numbers, and hyphens only"),
  referenceCode: z
    .string()
    .trim()
    .min(2, "SKU / Reference code is required")
    .max(64),
  categoryId: z.string().trim().min(1, "Product category is required"),
  tradeTitle: trimOptionalString(220),
  subtitle: trimOptionalString(300),
  shortDescription: trimOptionalString(600),
  description: trimOptionalString(8000),
  geologicalContext: trimOptionalString(4000),
  lapidaryCharacteristics: trimOptionalString(4000),
  commercialApplications: z.array(z.string().trim().max(300)).optional().default([]),

  // Specifications (allow optional values to remain empty — do not fabricate)
  gemstoneType: z.string().trim().max(80).optional().default("colored_stone"),
  species: trimOptionalString(160),
  variety: trimOptionalString(160),
  chemicalFormula: trimOptionalString(120),
  crystalSystem: trimOptionalString(120),
  hardness: trimOptionalString(80),
  specificGravity: trimOptionalString(80),
  refractiveIndex: trimOptionalString(120),
  opticalCharacter: trimOptionalString(160),
  form: z
    .enum(["rough_parcel", "mineral_rough", "cut_stone", "calibrated_beads", "faceted_suite_lot"])
    .default("cut_stone"),
  lotWeight: z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((v) => {
      if (v === null || v === undefined || String(v).trim() === "") return null;
      const num = typeof v === "number" ? v : Number(String(v).trim());
      return Number.isFinite(num) && num >= 0 ? num : null;
    }),
  weightUnit: z.enum(["g", "kg", "ct", "pcs"]).default("ct"),
  weightDisplay: trimOptionalString(160),
  dimensionsOrSieve: trimOptionalString(200),
  cutStyle: trimOptionalString(160),
  colorTone: trimOptionalString(200),
  clarityDescription: trimOptionalString(300),

  // Provenance & Certification
  originCountry: trimOptionalString(120),
  originRegion: trimOptionalString(160),
  importedFrom: trimOptionalString(120),
  originVerificationStatus: z
    .enum(["verified", "trade_consensus", "unverified"])
    .default("unverified"),
  originDisclosureNote: trimOptionalString(1000),
  treatmentStatus: z
    .enum(["natural_untreated", "stabilized", "enhanced", "unverified"])
    .default("unverified"),
  cibjoCode: z.enum(["N", "T", "E"]).default("N"),
  treatmentName: trimOptionalString(160),
  treatmentDisclosure: trimOptionalString(1000),
  certificationStatus: z
    .enum(["certified", "pending_verification", "available_on_request"])
    .default("available_on_request"),
  availableLabs: z.array(z.string().trim().max(120)).optional().default([]),
  certificationMemoReference: trimOptionalString(120),
  certificationNote: trimOptionalString(1000),

  // Commercial & Availability
  availabilityStatus: z
    .enum(["available", "unavailable", "in_stock", "reserved", "sold", "archived"])
    .default("available")
    .transform((v) => (v === "available" || v === "in_stock" ? "available" : "unavailable")),
  publicationStatus: z
    .enum(["draft", "published", "unpublished"])
    .default("draft"),
  pricingMode: z.enum(["public_price", "enquiry_for_price"]).optional(),
  priceAmount: z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((v) => {
      if (v === null || v === undefined || String(v).trim() === "") return null;
      const num = typeof v === "number" ? v : Number(String(v).trim());
      return Number.isFinite(num) && num >= 0 ? Math.round(num * 100) / 100 : null;
    }),
  priceCurrency: z.enum(["USD", "THB", "EUR", "GBP"]).default("USD"),
  isPriceVisible: z.boolean().optional(),
  enquiryOnly: z.boolean().optional(),
  moq: trimOptionalString(200),
  isFeatured: z.boolean().default(false),
  displayOrder: z.number().int().min(0).max(9999).default(0),

  // Lot-Specific Information
  lotId: trimOptionalString(80),
  stoneCount: z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((v) => {
      if (v === null || v === undefined || String(v).trim() === "") return null;
      const num = typeof v === "number" ? v : parseInt(String(v).trim(), 10);
      return Number.isInteger(num) && num > 0 ? num : null;
    }),
  individualWeightRange: trimOptionalString(160),
  colorRange: trimOptionalString(200),
  lotDescription: trimOptionalString(4000),

  // Dynamic SEO overrides
  seoTitle: trimOptionalString(120),
  metaDescription: trimOptionalString(320),
  seoH1: trimOptionalString(180),
  socialImagePath: trimOptionalString(500),

  // Images & Private Supplier Info
  images: z.array(gemstoneImageInputSchema).max(20).optional().default([]),
  privateDetails: privateSupplierInputSchema,
}).transform((data) => {
  const pricingMode: "public_price" | "enquiry_for_price" =
    data.pricingMode ??
    (data.isPriceVisible === true && data.enquiryOnly === false ? "public_price" : "enquiry_for_price");

  return {
    ...data,
    pricingMode,
    isPriceVisible: pricingMode === "public_price",
    enquiryOnly: pricingMode !== "public_price",
  };
});

export type GemstoneUpsertInput = z.infer<typeof gemstoneUpsertSchema>;

export interface PublishValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

/**
 * Validates strict business & catalog requirements before publishing a product
 * live to the public LibraGems website.
 */
export function validateGemstoneForPublish(
  input: Partial<GemstoneUpsertInput> & Pick<GemstoneUpsertInput, "name" | "slug" | "referenceCode" | "categoryId">
): PublishValidationResult {
  const errors: Record<string, string> = {};

  if (!input.name || input.name.trim().length < 3) {
    errors.name = "Product name must be at least 3 characters before publishing.";
  }
  if (!input.referenceCode || input.referenceCode.trim().length < 2) {
    errors.referenceCode = "A unique SKU / reference code is required before publishing.";
  }
  if (!input.slug || input.slug.trim().length < 2) {
    errors.slug = "A valid URL slug is required before publishing.";
  }
  if (!input.variety && !input.species) {
    errors.variety = "Enter at least a Gemstone Variety or Mineral Species before publishing.";
  }
  if (!input.shortDescription || input.shortDescription.trim().length < 10) {
    errors.shortDescription = "Short description must be at least 10 characters before publishing.";
  }
  if (!input.description || input.description.trim().length < 20) {
    errors.description = "Full description must be at least 20 characters before publishing.";
  }
  if (!input.images || input.images.length === 0) {
    errors.images = "Upload at least 1 real product image before publishing.";
  }
  const isPublicPricing =
    input.pricingMode !== undefined
      ? input.pricingMode === "public_price"
      : Boolean(input.isPriceVisible && !input.enquiryOnly);
  if (isPublicPricing && (input.priceAmount === null || input.priceAmount === undefined || input.priceAmount <= 0)) {
    errors.priceAmount = "Enter a positive price when Public Price mode is selected, or switch to Enquiry for Price.";
  }

  const isLot = isLotCategoryId(input.categoryId);
  if (isLot && !input.lotWeight && !input.weightDisplay && !input.lotDescription && !input.stoneCount) {
    errors.lotWeight = "Gemstone Lots must specify total weight, stone count, or lot description before publishing.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Generates clean, URL-safe slug from product title.
 */
export function slugifyGemstoneName(name: string): string {
  const base = (name ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return base || `gemstone-${Date.now()}`;
}

/**
 * Generates a deterministic, unique sequential SKU (e.g., LG-FS-2026-001 or LG-LOT-2026-001).
 */
export function generateNextSku(categoryId: string, existingSkus: string[]): string {
  const catOption = CORE_CATEGORY_OPTIONS.find((c) => c.id === categoryId);
  const prefix = catOption?.skuPrefix || "LG-GEM";
  const year = new Date().getFullYear();
  const basePrefix = `${prefix}-${year}-`;

  const upperExisting = new Set(existingSkus.map((s) => (s ?? "").trim().toUpperCase()));
  let maxSeq = 0;

  for (const sku of upperExisting) {
    if (sku.startsWith(basePrefix)) {
      const tail = sku.slice(basePrefix.length);
      const parsed = parseInt(tail, 10);
      if (!isNaN(parsed) && parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  }

  let candidateSeq = maxSeq + 1;
  let candidate = `${basePrefix}${String(candidateSeq).padStart(3, "0")}`;
  while (upperExisting.has(candidate)) {
    candidateSeq++;
    candidate = `${basePrefix}${String(candidateSeq).padStart(3, "0")}`;
  }

  return candidate;
}
