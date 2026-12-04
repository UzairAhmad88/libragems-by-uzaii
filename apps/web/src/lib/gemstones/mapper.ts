import { Database } from "@/types/database.types";
import { GemstoneImage, GemstoneProduct } from "@/types/gemstone";
import {
  CORE_CATEGORY_OPTIONS,
  FORM_LABEL_TO_TYPE,
  FORM_TYPE_TO_LABEL,
  normalizeAvailabilityStatus,
  resolveCatalogSection,
  resolveGemstoneImageUrl,
  resolveLegacyCategorySlug,
} from "./constants";

export type DbGemstoneRow = Database["public"]["Tables"]["gemstones"]["Row"];
export type DbGemstoneImageRow = Database["public"]["Tables"]["gemstone_images"]["Row"];
export type DbCategoryRow = Database["public"]["Tables"]["gemstone_categories"]["Row"];
export type DbPrivateDetailsRow = Database["public"]["Tables"]["gemstone_private_details"]["Row"];

export interface AdminGemstoneRecord extends GemstoneProduct {
  privateDetails?: {
    supplierName: string;
    supplierContact: string;
    costNotes: string;
    internalNotes: string;
  };
}

function buildWeightDisplay(row: DbGemstoneRow): string {
  if (row.weight_display && row.weight_display.trim().length > 0) {
    return row.weight_display;
  }
  if (row.lot_weight !== null && row.lot_weight !== undefined) {
    return `${row.lot_weight} ${row.weight_unit}`;
  }
  return "";
}

/**
 * Maps a Supabase `gemstones` row + ordered `gemstone_images` into the frontend
 * `GemstoneProduct` shape without fabricating missing optional specifications.
 */
export function mapDbRowToGemstoneProduct(
  row: DbGemstoneRow,
  images: DbGemstoneImageRow[],
  categoriesById?: Map<string, Pick<DbCategoryRow, "id" | "slug" | "name">>,
  options?: { includeHiddenPrice?: boolean }
): GemstoneProduct {
  const cat = categoriesById?.get(row.category_id);
  const categorySlug = cat?.slug;
  const pricingMode: "public_price" | "enquiry_for_price" =
    row.pricing_mode === "public_price" || (Boolean(row.is_price_visible) && row.enquiry_only === false)
      ? "public_price"
      : "enquiry_for_price";
  const showPriceToCaller = pricingMode === "public_price" || Boolean(options?.includeHiddenPrice);

  // Order primary image first, then ascending display_order
  const sortedImages = [...images].sort((a, b) => {
    if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
    return a.display_order - b.display_order;
  });

  const mappedImages: GemstoneImage[] = sortedImages.map((img) => ({
    id: img.id,
    src: resolveGemstoneImageUrl(img.storage_path),
    storagePath: img.storage_path,
    alt: img.alt_text || row.name,
    caption: img.caption || "",
    view: img.view_type,
    displayOrder: img.display_order,
    isPrimary: img.is_primary,
    isPlaceholder: img.is_placeholder,
  }));

  const parsedFaqs = Array.isArray(row.faqs)
    ? (row.faqs as Array<{ question?: string; answer?: string }>)
        .filter((f) => typeof f?.question === "string" && typeof f?.answer === "string")
        .map((f) => ({ question: f.question!, answer: f.answer! }))
    : [];

  return {
    id: row.id,
    slug: row.slug,
    lotReference: row.reference_code,
    name: row.name,
    tradeTitle: row.trade_title || "",
    subtitle: row.subtitle || "",
    category: resolveLegacyCategorySlug(categorySlug, row.form),
    categoryId: row.category_id,
    catalogCategory: resolveCatalogSection(row.category_id, categorySlug, row.form),
    form: FORM_TYPE_TO_LABEL[row.form] || "Precision Cut Stone",
    stoneCount: row.stone_count ?? undefined,

    publicationStatus: row.publication_status ?? (row.is_published ? "published" : "draft"),
    availabilityStatus: normalizeAvailabilityStatus(row.availability_status),
    isFeatured: row.is_featured,
    updatedAt: row.updated_at,
    createdAt: row.created_at,

    species: row.species || "",
    variety: row.variety || "",
    chemicalFormula: row.chemical_formula || "",
    crystalSystem: row.crystal_system || "",
    hardness: row.hardness || "",
    specificGravity: row.specific_gravity || "",
    refractiveIndex: row.refractive_index || "",
    opticalCharacter: row.optical_character || undefined,

    lotWeight: buildWeightDisplay(row),
    weightValue: row.lot_weight,
    weightUnit: row.weight_unit,
    dimensionsOrSieve: row.dimensions_or_sieve || "",
    cutStyle: row.cut_style || undefined,
    colorTone: row.color_tone || "",
    clarityDescription: row.clarity_description || "",
    moq: row.moq || "",

    pricingMode,
    priceAmount: showPriceToCaller ? row.price_amount ?? null : null,
    priceCurrency: showPriceToCaller ? row.price_currency || "USD" : undefined,
    isPriceVisible: pricingMode === "public_price",
    enquiryOnly: pricingMode !== "public_price",

    lotId: row.lot_id || undefined,
    individualWeightRange: row.individual_weight_range || undefined,
    colorRange: row.color_range || undefined,
    lotDescription: row.lot_description || undefined,

    origin: {
      country: row.origin_country || "",
      region: row.origin_region || undefined,
      importedFrom: row.imported_from || undefined,
      status: row.origin_verification_status,
      disclosureNote: row.origin_disclosure_note || "",
    },
    treatment: {
      status: row.treatment_status,
      cibjoCode: row.cibjo_code,
      name: row.treatment_name,
      disclosure: row.treatment_disclosure || "",
    },
    certification: {
      status: row.certification_status,
      availableLabs: Array.isArray(row.available_labs) ? row.available_labs : [],
      memoReference: row.certification_memo_reference || undefined,
      note: row.certification_note || "",
    },

    shortDescription: row.short_description || "",
    fullOverview: row.description || "",
    geologicalContext: row.geological_context || "",
    lapidaryCharacteristics: row.lapidary_characteristics || "",
    commercialApplications: Array.isArray(row.commercial_applications) ? row.commercial_applications : [],
    seoTitle: row.seo_title || undefined,
    metaDescription: row.meta_description || undefined,
    seoH1: row.seo_h1 || undefined,
    socialImagePath: row.social_image_path || undefined,

    images: mappedImages,
    faqs: parsedFaqs,
  };
}

/**
 * Converts a baseline static `GemstoneProduct` into a rich `AdminGemstoneRecord`
 * so local preview mode and unit tests share exact data structures with Supabase rows.
 */
export function mapStaticGemstoneToAdminRecord(g: GemstoneProduct): AdminGemstoneRecord {
  const catOption =
    g.catalogCategory === "gemstone-lots"
      ? CORE_CATEGORY_OPTIONS.find((c) => c.slug === "gemstone-lots")
      : CORE_CATEGORY_OPTIONS.find((c) => c.slug === "faceted-single-stones");

  return {
    ...g,
    categoryId: g.categoryId || catOption?.id || CORE_CATEGORY_OPTIONS[0].id,
    publicationStatus: g.publicationStatus || "published",
    availabilityStatus: normalizeAvailabilityStatus(g.availabilityStatus),
    isFeatured: g.isFeatured ?? true,
    weightUnit: g.weightUnit || (g.catalogCategory === "gemstone-lots" ? "g" : "ct"),
    pricingMode:
      g.pricingMode ||
      (g.isPriceVisible && !g.enquiryOnly ? "public_price" : "enquiry_for_price"),
    priceCurrency: g.priceCurrency || "USD",
    isPriceVisible: g.pricingMode === "public_price" || Boolean(g.isPriceVisible && !g.enquiryOnly),
    enquiryOnly: g.pricingMode ? g.pricingMode !== "public_price" : g.enquiryOnly ?? true,
    updatedAt: g.updatedAt || "2026-11-12T12:00:00.000Z",
    createdAt: g.createdAt || "2026-11-10T10:00:00.000Z",
    images: g.images.map((img, idx) => ({
      ...img,
      storagePath: img.storagePath || img.src,
      displayOrder: img.displayOrder ?? idx + 1,
      isPrimary: img.isPrimary ?? idx === 0,
    })),
  };
}

export function resolveDbFormFromProduct(product: GemstoneProduct) {
  return FORM_LABEL_TO_TYPE[product.form] || "cut_stone";
}
