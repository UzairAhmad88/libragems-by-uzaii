import crypto from "crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured, isSupabaseConfigured } from "@/lib/supabase/config";
import { GEMSTONE_PRODUCTS } from "@/data/gemstones";
import { Database } from "@/types/database.types";
import { GemstoneCatalogSection, GemstoneProduct } from "@/types/gemstone";
import {
  CATEGORY_IDS,
  CORE_CATEGORY_OPTIONS,
  GEMSTONE_STORAGE_BUCKET,
  resolveCatalogSection,
} from "./constants";
import {
  AdminGemstoneRecord,
  DbCategoryRow,
  DbGemstoneImageRow,
  DbGemstoneRow,
  mapDbRowToGemstoneProduct,
  mapStaticGemstoneToAdminRecord,
  resolveDbFormFromProduct,
} from "./mapper";
import { GemstoneUpsertInput, generateNextSku, slugifyGemstoneName } from "./validation";

const LEGACY_PUBLIC_GEMSTONE_COLUMNS = [
  "id",
  "category_id",
  "name",
  "slug",
  "reference_code",
  "trade_title",
  "subtitle",
  "short_description",
  "description",
  "geological_context",
  "lapidary_characteristics",
  "commercial_applications",
  "gemstone_type",
  "species",
  "variety",
  "chemical_formula",
  "crystal_system",
  "hardness",
  "specific_gravity",
  "refractive_index",
  "optical_character",
  "form",
  "lot_weight",
  "weight_unit",
  "weight_display",
  "dimensions_or_sieve",
  "cut_style",
  "color_tone",
  "clarity_description",
  "moq",
  "origin_country",
  "origin_region",
  "imported_from",
  "origin_verification_status",
  "origin_disclosure_note",
  "treatment_status",
  "cibjo_code",
  "treatment_name",
  "treatment_disclosure",
  "certification_status",
  "available_labs",
  "certification_memo_reference",
  "certification_note",
  "availability_status",
  "publication_status",
  "pricing_mode",
  "price_type",
  "price_amount",
  "price_currency",
  "is_price_visible",
  "enquiry_only",
  "price_on_application",
  "lot_id",
  "stone_count",
  "individual_weight_range",
  "color_range",
  "lot_description",
  "faqs",
  "is_featured",
  "is_published",
  "display_order",
  "created_at",
  "updated_at",
  "created_by",
  "updated_by",
].join(", ");

const SEO_COLUMN_NAMES = [
  "seo_title",
  "meta_description",
  "seo_h1",
  "social_image_path",
] as const;

const PUBLIC_GEMSTONE_COLUMNS = [
  LEGACY_PUBLIC_GEMSTONE_COLUMNS,
  ...SEO_COLUMN_NAMES,
].join(", ");

function isMissingSeoColumnError(
  error: { code?: string; message?: string; details?: string } | null | undefined
): boolean {
  if (!error) return false;
  const text = `${error.message ?? ""} ${error.details ?? ""}`.toLowerCase();
  if (!text) return false;
  const referencesSeoColumn = SEO_COLUMN_NAMES.some((col) => text.includes(col));
  return (
    referencesSeoColumn ||
    ((error.code === "42703" || error.code === "PGRST204") && text.includes("seo"))
  );
}

function withoutSeoColumns<T extends Record<string, unknown>>(payload: T): T {
  const clone = { ...payload };
  for (const col of SEO_COLUMN_NAMES) {
    delete clone[col];
  }
  return clone;
}

// Local in-memory fallback store used ONLY when Supabase env credentials are not configured
// (local preview & automated test suites). Preserves full CRUD + Draft/Publish workflow.
const localStoreHolder = globalThis as typeof globalThis & {
  __libraLocalGemstonesStore?: AdminGemstoneRecord[];
};

function getLocalStore(): AdminGemstoneRecord[] {
  if (!localStoreHolder.__libraLocalGemstonesStore) {
    localStoreHolder.__libraLocalGemstonesStore = GEMSTONE_PRODUCTS.map(mapStaticGemstoneToAdminRecord);
  }
  return localStoreHolder.__libraLocalGemstonesStore;
}

export function resetLocalGemstonesStore() {
  localStoreHolder.__libraLocalGemstonesStore = GEMSTONE_PRODUCTS.map(mapStaticGemstoneToAdminRecord);
}

function stripPrivateDetails(record: AdminGemstoneRecord): GemstoneProduct {
  const { privateDetails: _omitted, ...publicProduct } = record;
  void _omitted;
  const pricingMode: "public_price" | "enquiry_for_price" =
    publicProduct.pricingMode === "public_price" ||
    (Boolean(publicProduct.isPriceVisible) && publicProduct.enquiryOnly === false)
      ? "public_price"
      : "enquiry_for_price";

  if (pricingMode !== "public_price") {
    return {
      ...publicProduct,
      pricingMode: "enquiry_for_price",
      isPriceVisible: false,
      enquiryOnly: true,
      priceAmount: null,
      priceCurrency: undefined,
    };
  }

  return {
    ...publicProduct,
    pricingMode: "public_price",
    isPriceVisible: true,
    enquiryOnly: false,
  };
}

async function fetchCategoriesMap(
  client: NonNullable<ReturnType<typeof createAdminClient>> | NonNullable<Awaited<ReturnType<typeof createClient>>>
): Promise<Map<string, Pick<DbCategoryRow, "id" | "slug" | "name">>> {
  const map = new Map<string, Pick<DbCategoryRow, "id" | "slug" | "name">>();
  for (const c of CORE_CATEGORY_OPTIONS) {
    map.set(c.id, { id: c.id, slug: c.slug, name: c.name });
  }
  const { data } = await client
    .from("gemstone_categories")
    .select("id, slug, name")
    .order("display_order", { ascending: true });
  if (data) {
    for (const row of data) {
      map.set(row.id, row);
    }
  }
  return map;
}

async function fetchImagesMap(
  client: NonNullable<ReturnType<typeof createAdminClient>> | NonNullable<Awaited<ReturnType<typeof createClient>>>,
  gemstoneIds: string[]
): Promise<Map<string, DbGemstoneImageRow[]>> {
  const map = new Map<string, DbGemstoneImageRow[]>();
  if (gemstoneIds.length === 0) return map;

  const { data } = await client
    .from("gemstone_images")
    .select("*")
    .in("gemstone_id", gemstoneIds)
    .order("display_order", { ascending: true });

  if (data) {
    for (const img of data) {
      const existing = map.get(img.gemstone_id) || [];
      existing.push(img);
      map.set(img.gemstone_id, existing);
    }
  }
  return map;
}

/**
 * PUBLIC QUERY: Returns published, non-archived gemstones for public catalog & category pages.
 * Never exposes drafts, unpublished products, archived products, or private supplier details.
 */
export async function getPublishedGemstones(options?: {
  catalogSection?: GemstoneCatalogSection;
  featuredOnly?: boolean;
}): Promise<GemstoneProduct[]> {
  let products: GemstoneProduct[];

  if (isSupabaseConfigured()) {
    const client = createAdminClient() || (await createClient());
    if (client) {
      let { data: rows, error } = await client
        .from("gemstones")
        .select(PUBLIC_GEMSTONE_COLUMNS)
        .eq("is_published", true)
        .eq("publication_status", "published")
        .neq("availability_status", "archived")
        .order("display_order", { ascending: true })
        .order("updated_at", { ascending: false });

      if (isMissingSeoColumnError(error)) {
        const retry = await client
          .from("gemstones")
          .select(LEGACY_PUBLIC_GEMSTONE_COLUMNS)
          .eq("is_published", true)
          .eq("publication_status", "published")
          .neq("availability_status", "archived")
          .order("display_order", { ascending: true })
          .order("updated_at", { ascending: false });
        rows = retry.data;
        error = retry.error;
      }

      if (!error && rows) {
        const typedRows = rows as unknown as DbGemstoneRow[];
        const catMap = await fetchCategoriesMap(client);
        const imgMap = await fetchImagesMap(
          client,
          typedRows.map((r) => r.id)
        );
        products = typedRows.map((row) =>
          mapDbRowToGemstoneProduct(row, imgMap.get(row.id) || [], catMap)
        );
      } else {
        // Graceful fallback if migration is pending on target DB
        products = getLocalStore()
          .filter((g) => g.publicationStatus === "published" && g.availabilityStatus !== "archived")
          .map(stripPrivateDetails);
      }
    } else {
      products = getLocalStore()
        .filter((g) => g.publicationStatus === "published" && g.availabilityStatus !== "archived")
        .map(stripPrivateDetails);
    }
  } else {
    products = getLocalStore()
      .filter((g) => g.publicationStatus === "published" && g.availabilityStatus !== "archived")
      .map(stripPrivateDetails);
  }

  return products.filter((g) => {
    if (options?.featuredOnly && !g.isFeatured) return false;
    if (options?.catalogSection && g.catalogCategory !== options.catalogSection) return false;
    return true;
  });
}

/**
 * PUBLIC QUERY: Returns a single published gemstone by slug for `/gemstones/[slug]`.
 * Returns null for drafts, unpublished, or archived products.
 */
export async function getPublishedGemstoneBySlug(slug: string): Promise<GemstoneProduct | null> {
  const safeSlug = (slug ?? "").trim();
  if (!safeSlug) return null;

  if (isSupabaseConfigured()) {
    const client = createAdminClient() || (await createClient());
    if (client) {
      let { data: row, error } = await client
        .from("gemstones")
        .select(PUBLIC_GEMSTONE_COLUMNS)
        .eq("slug", safeSlug)
        .eq("is_published", true)
        .eq("publication_status", "published")
        .neq("availability_status", "archived")
        .maybeSingle();

      if (isMissingSeoColumnError(error)) {
        const retry = await client
          .from("gemstones")
          .select(LEGACY_PUBLIC_GEMSTONE_COLUMNS)
          .eq("slug", safeSlug)
          .eq("is_published", true)
          .eq("publication_status", "published")
          .neq("availability_status", "archived")
          .maybeSingle();
        row = retry.data;
        error = retry.error;
      }

      if (!error) {
        if (!row) return null;
        const typedRow = row as unknown as DbGemstoneRow;
        const catMap = await fetchCategoriesMap(client);
        const imgMap = await fetchImagesMap(client, [typedRow.id]);
        return mapDbRowToGemstoneProduct(typedRow, imgMap.get(typedRow.id) || [], catMap);
      }
    }
  }

  const found = getLocalStore().find(
    (g) =>
      g.slug === safeSlug &&
      g.publicationStatus === "published" &&
      g.availabilityStatus !== "archived"
  );
  return found ? stripPrivateDetails(found) : null;
}

/**
 * PUBLIC QUERY: Returns related published gemstones excluding the current slug.
 */
export async function getRelatedPublishedGemstones(
  excludeSlug: string,
  catalogSection?: GemstoneCatalogSection,
  limit = 2
): Promise<GemstoneProduct[]> {
  const all = await getPublishedGemstones();
  const others = all.filter((g) => g.slug !== excludeSlug);
  const sameCategory = catalogSection
    ? others.filter((g) => g.catalogCategory === catalogSection)
    : [];
  const rest = others.filter((g) => !sameCategory.some((s) => s.slug === g.slug));
  return [...sameCategory, ...rest].slice(0, limit);
}

/**
 * ADMIN QUERY: Lists all categories (active & ordered) for product forms and filters.
 */
export async function getAdminCategories(): Promise<DbCategoryRow[]> {
  if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured() ? createAdminClient() : await createClient();
    if (client) {
      const { data, error } = await client
        .from("gemstone_categories")
        .select("*")
        .order("display_order", { ascending: true });
      if (!error && data && data.length > 0) {
        return data;
      }
    }
  }

  const now = new Date().toISOString();
  return CORE_CATEGORY_OPTIONS.map((c, idx) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: null,
    display_order: idx + 1,
    is_active: true,
    created_at: now,
    updated_at: now,
  }));
}

export interface AdminGemstoneFilters {
  search?: string;
  categoryId?: string;
  publicationStatus?: string;
  availabilityStatus?: string;
}

/**
 * ADMIN QUERY: Lists products with search & multi-facet filtering.
 */
export async function listAdminGemstones(
  filters: AdminGemstoneFilters = {}
): Promise<AdminGemstoneRecord[]> {
  let records: AdminGemstoneRecord[];

  if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured() ? createAdminClient() : await createClient();
    if (!client) {
      throw new Error("Supabase client unavailable.");
    }

    let { data: rows, error } = await client
      .from("gemstones")
      .select(PUBLIC_GEMSTONE_COLUMNS)
      .order("updated_at", { ascending: false });

    if (isMissingSeoColumnError(error)) {
      const retry = await client
        .from("gemstones")
        .select(LEGACY_PUBLIC_GEMSTONE_COLUMNS)
        .order("updated_at", { ascending: false });
      rows = retry.data;
      error = retry.error;
    }

    if (error) {
      throw new Error(`Failed to load gemstones from database: ${error.message}`);
    }

    const typedRows = (rows || []) as unknown as DbGemstoneRow[];
    const catMap = await fetchCategoriesMap(client);
    const imgMap = await fetchImagesMap(
      client,
      typedRows.map((r) => r.id)
    );

    records = typedRows.map((row) =>
      mapDbRowToGemstoneProduct(row, imgMap.get(row.id) || [], catMap, {
        includeHiddenPrice: true,
      })
    );
  } else {
    records = [...getLocalStore()].sort((a, b) =>
      (b.updatedAt || "").localeCompare(a.updatedAt || "")
    );
  }

  const searchQ = (filters.search ?? "").trim().toLowerCase();
  return records.filter((item) => {
    if (searchQ) {
      const haystack = [
        item.name,
        item.lotReference,
        item.species,
        item.variety,
        item.origin.country,
        item.lotId || "",
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(searchQ)) return false;
    }

    if (filters.categoryId && filters.categoryId !== "all") {
      const matchesDirectId = item.categoryId === filters.categoryId;
      const matchesCatalogSlug =
        (filters.categoryId === CATEGORY_IDS.FACETED_SINGLE_STONES &&
          item.catalogCategory === "faceted-single-stones") ||
        (filters.categoryId === CATEGORY_IDS.GEMSTONE_LOTS &&
          item.catalogCategory === "gemstone-lots");
      if (!matchesDirectId && !matchesCatalogSlug) return false;
    }

    if (
      filters.publicationStatus &&
      filters.publicationStatus !== "all" &&
      item.publicationStatus !== filters.publicationStatus
    ) {
      return false;
    }

    if (
      filters.availabilityStatus &&
      filters.availabilityStatus !== "all" &&
      item.availabilityStatus !== filters.availabilityStatus
    ) {
      return false;
    }

    return true;
  });
}

/**
 * ADMIN QUERY: Fetches full gemstone record + private supplier details by ID, slug, or SKU.
 */
export async function getAdminGemstoneById(
  idOrSlug: string
): Promise<AdminGemstoneRecord | null> {
  const safeKey = (idOrSlug ?? "").trim();
  if (!safeKey) return null;

  if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured() ? createAdminClient() : await createClient();
    if (!client) return null;

    let { data: row, error } = await client
      .from("gemstones")
      .select(PUBLIC_GEMSTONE_COLUMNS)
      .or(`id.eq.${safeKey},slug.eq.${safeKey},reference_code.eq.${safeKey}`)
      .maybeSingle();

    if (isMissingSeoColumnError(error)) {
      const retry = await client
        .from("gemstones")
        .select(LEGACY_PUBLIC_GEMSTONE_COLUMNS)
        .or(`id.eq.${safeKey},slug.eq.${safeKey},reference_code.eq.${safeKey}`)
        .maybeSingle();
      row = retry.data;
      error = retry.error;
    }

    if (error || !row) return null;

    const typedRow = row as unknown as DbGemstoneRow;
    const catMap = await fetchCategoriesMap(client);
    const imgMap = await fetchImagesMap(client, [typedRow.id]);
    const mapped: AdminGemstoneRecord = mapDbRowToGemstoneProduct(
      typedRow,
      imgMap.get(typedRow.id) || [],
      catMap,
      { includeHiddenPrice: true }
    );

    const { data: priv } = await client
      .from("gemstone_private_details")
      .select("*")
      .eq("gemstone_id", typedRow.id)
      .maybeSingle();

    if (priv) {
      mapped.privateDetails = {
        supplierName: priv.supplier_name || "",
        supplierContact: priv.supplier_contact || "",
        costNotes: priv.cost_notes || "",
        internalNotes: priv.internal_notes || "",
      };
    }

    return mapped;
  }

  return (
    getLocalStore().find(
      (g) => g.id === safeKey || g.slug === safeKey || g.lotReference === safeKey
    ) || null
  );
}

/**
 * ADMIN HELPER: Computes next available sequential SKU for a given category.
 */
export async function getNextGeneratedSku(categoryId: string): Promise<string> {
  let skus: string[] = [];

  if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured() ? createAdminClient() : await createClient();
    if (client) {
      const { data } = await client.from("gemstones").select("reference_code");
      if (data) {
        skus = data.map((r) => r.reference_code);
      }
    }
  } else {
    skus = getLocalStore().map((g) => g.lotReference);
  }

  return generateNextSku(categoryId, skus);
}

function buildDbPayloadFromInput(input: GemstoneUpsertInput, adminId: string, isUpdate: boolean) {
  const computedWeightDisplay =
    input.weightDisplay ||
    (input.lotWeight !== null && input.lotWeight !== undefined
      ? `${input.lotWeight} ${input.weightUnit}`
      : null);

  const base: Database["public"]["Tables"]["gemstones"]["Insert"] = {
    category_id: input.categoryId,
    name: input.name,
    slug: input.slug || slugifyGemstoneName(input.name),
    reference_code: input.referenceCode.toUpperCase(),
    trade_title: input.tradeTitle,
    subtitle: input.subtitle,
    short_description: input.shortDescription,
    description: input.description,
    geological_context: input.geologicalContext,
    lapidary_characteristics: input.lapidaryCharacteristics,
    commercial_applications: input.commercialApplications,
    gemstone_type: input.gemstoneType || "colored_stone",
    species: input.species,
    variety: input.variety,
    chemical_formula: input.chemicalFormula,
    crystal_system: input.crystalSystem,
    hardness: input.hardness,
    specific_gravity: input.specificGravity,
    refractive_index: input.refractiveIndex,
    optical_character: input.opticalCharacter,
    form: input.form,
    lot_weight: input.lotWeight,
    weight_unit: input.weightUnit,
    weight_display: computedWeightDisplay,
    dimensions_or_sieve: input.dimensionsOrSieve,
    cut_style: input.cutStyle,
    color_tone: input.colorTone,
    clarity_description: input.clarityDescription,
    moq: input.moq,
    origin_country: input.originCountry,
    origin_region: input.originRegion,
    imported_from: input.importedFrom,
    origin_verification_status: input.originVerificationStatus,
    origin_disclosure_note: input.originDisclosureNote,
    treatment_status: input.treatmentStatus,
    cibjo_code: input.cibjoCode,
    treatment_name:
      input.treatmentName ||
      (input.treatmentStatus === "natural_untreated"
        ? "Natural Untreated"
        : input.treatmentStatus === "stabilized"
        ? "Stabilized"
        : input.treatmentStatus === "enhanced"
        ? "Enhanced"
        : "Pending Inspection"),
    treatment_disclosure: input.treatmentDisclosure,
    certification_status: input.certificationStatus,
    available_labs: input.availableLabs,
    certification_memo_reference: input.certificationMemoReference,
    certification_note: input.certificationNote,
    availability_status: input.availabilityStatus,
    publication_status: input.publicationStatus,
    is_published: input.publicationStatus === "published",
    pricing_mode: input.pricingMode,
    price_type:
      input.pricingMode === "public_price" && input.priceAmount
        ? "fixed_wholesale"
        : "price_on_application",
    price_amount: input.priceAmount,
    price_currency: input.priceCurrency,
    is_price_visible: input.pricingMode === "public_price",
    enquiry_only: input.pricingMode !== "public_price",
    price_on_application: input.pricingMode !== "public_price",
    lot_id: input.lotId,
    stone_count: input.stoneCount,
    individual_weight_range: input.individualWeightRange,
    color_range: input.colorRange,
    lot_description: input.lotDescription,
    is_featured: input.isFeatured,
    display_order: input.displayOrder,
    seo_title: input.seoTitle ?? null,
    meta_description: input.metaDescription ?? null,
    seo_h1: input.seoH1 ?? null,
    social_image_path: input.socialImagePath ?? null,
    updated_by: isUuid(adminId) ? adminId : null,
  };

  if (!isUpdate) {
    base.created_by = isUuid(adminId) ? adminId : null;
  }

  return base;
}

function isUuid(val: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val);
}

function normalizeImageInputs(images: GemstoneUpsertInput["images"]) {
  if (!images || images.length === 0) return [];
  const hasPrimary = images.some((i) => i.isPrimary);
  return images.map((img, index) => ({
    ...img,
    displayOrder: index + 1,
    isPrimary: hasPrimary ? img.isPrimary : index === 0,
  }));
}

async function logAdminGemstoneActivity(
  client: NonNullable<ReturnType<typeof createAdminClient>>,
  adminId: string,
  action: "create" | "update" | "delete" | "publish" | "unpublish" | "status_change",
  gemstoneId: string,
  description: string,
  metadata: Record<string, string | boolean | null | undefined>
) {
  if (!isUuid(adminId)) return;
  try {
    await client.from("activity_logs").insert({
      admin_id: adminId,
      action,
      entity_type: "gemstone",
      entity_id: gemstoneId,
      description,
      metadata,
    });
  } catch (err) {
    console.warn("[GemstonesRepo] Non-fatal activity_logs insert failure:", err);
  }
}

/**
 * ADMIN MUTATION: Creates a new gemstone product (draft or published) + images + private details.
 */
export async function createAdminGemstone(
  input: GemstoneUpsertInput,
  adminId: string
): Promise<AdminGemstoneRecord> {
  const normalizedImages = normalizeImageInputs(input.images);

  if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured() ? createAdminClient() : null;
    if (!client) {
      throw new Error("Server database admin credentials are not configured.");
    }

    const dbPayload = buildDbPayloadFromInput(input, adminId, false);
    let { data: inserted, error: insertError } = await client
      .from("gemstones")
      .insert(dbPayload)
      .select(PUBLIC_GEMSTONE_COLUMNS)
      .single();

    if (isMissingSeoColumnError(insertError)) {
      const retry = await client
        .from("gemstones")
        .insert(withoutSeoColumns(dbPayload))
        .select(LEGACY_PUBLIC_GEMSTONE_COLUMNS)
        .single();
      inserted = retry.data;
      insertError = retry.error;
    }

    if (insertError || !inserted) {
      if (insertError?.code === "23505") {
        throw new Error(
          `Duplicate SKU or URL slug detected (${input.referenceCode} / ${input.slug}). Please choose unique values.`
        );
      }
      throw new Error(insertError?.message || "Failed to create gemstone product.");
    }

    const createdRow = inserted as unknown as DbGemstoneRow;

    if (normalizedImages.length > 0) {
      const imageRows: Database["public"]["Tables"]["gemstone_images"]["Insert"][] =
        normalizedImages.map((img) => ({
          gemstone_id: createdRow.id,
          storage_path: img.storagePath,
          alt_text: img.altText,
          caption: img.caption,
          view_type: img.viewType,
          display_order: img.displayOrder,
          is_primary: img.isPrimary,
          is_placeholder: img.isPlaceholder,
        }));

      const { error: imgErr } = await client.from("gemstone_images").insert(imageRows);
      if (imgErr) {
        throw new Error(`Product saved, but failed saving product images: ${imgErr.message}`);
      }
    }

    if (
      input.privateDetails &&
      (input.privateDetails.supplierName ||
        input.privateDetails.supplierContact ||
        input.privateDetails.costNotes ||
        input.privateDetails.internalNotes)
    ) {
      await client.from("gemstone_private_details").upsert({
        gemstone_id: createdRow.id,
        supplier_name: input.privateDetails.supplierName,
        supplier_contact: input.privateDetails.supplierContact,
        cost_notes: input.privateDetails.costNotes,
        internal_notes: input.privateDetails.internalNotes,
        updated_by: isUuid(adminId) ? adminId : null,
      });
    }

    await logAdminGemstoneActivity(
      client,
      adminId,
      input.publicationStatus === "published" ? "publish" : "create",
      createdRow.id,
      `Created gemstone product ${createdRow.reference_code} (${createdRow.name}) as ${createdRow.publication_status}`,
      {
        reference_code: createdRow.reference_code,
        publication_status: createdRow.publication_status,
        availability_status: createdRow.availability_status,
      }
    );

    const record = await getAdminGemstoneById(createdRow.id);
    if (!record) {
      throw new Error("Created product could not be reloaded.");
    }
    return record;
  }

  // Local non-Supabase fallback store
  const store = getLocalStore();
  const duplicate = store.find(
    (g) =>
      g.slug === input.slug ||
      g.lotReference.toUpperCase() === input.referenceCode.toUpperCase()
  );
  if (duplicate) {
    throw new Error(
      `Duplicate SKU or URL slug detected (${input.referenceCode} / ${input.slug}).`
    );
  }

  const newId = crypto.randomUUID();
  const now = new Date().toISOString();
  const catOption = CORE_CATEGORY_OPTIONS.find((c) => c.id === input.categoryId);

  const syntheticRow: DbGemstoneRow = {
    id: newId,
    ...buildDbPayloadFromInput(input, adminId, false),
    trade_title: input.tradeTitle ?? null,
    subtitle: input.subtitle ?? null,
    short_description: input.shortDescription ?? null,
    description: input.description ?? null,
    geological_context: input.geologicalContext ?? null,
    lapidary_characteristics: input.lapidaryCharacteristics ?? null,
    commercial_applications: input.commercialApplications ?? [],
    gemstone_type: input.gemstoneType || "colored_stone",
    species: input.species ?? null,
    variety: input.variety ?? null,
    chemical_formula: input.chemicalFormula ?? null,
    crystal_system: input.crystalSystem ?? null,
    hardness: input.hardness ?? null,
    specific_gravity: input.specificGravity ?? null,
    refractive_index: input.refractiveIndex ?? null,
    optical_character: input.opticalCharacter ?? null,
    form: input.form,
    lot_weight: input.lotWeight,
    weight_unit: input.weightUnit,
    weight_display:
      input.weightDisplay ||
      (input.lotWeight !== null && input.lotWeight !== undefined
        ? `${input.lotWeight} ${input.weightUnit}`
        : null),
    dimensions_or_sieve: input.dimensionsOrSieve ?? null,
    cut_style: input.cutStyle ?? null,
    color_tone: input.colorTone ?? null,
    clarity_description: input.clarityDescription ?? null,
    moq: input.moq ?? null,
    origin_country: input.originCountry ?? null,
    origin_region: input.originRegion ?? null,
    imported_from: input.importedFrom ?? null,
    origin_verification_status: input.originVerificationStatus,
    origin_disclosure_note: input.originDisclosureNote ?? null,
    treatment_status: input.treatmentStatus,
    cibjo_code: input.cibjoCode,
    treatment_name: input.treatmentName || "Pending Inspection",
    treatment_disclosure: input.treatmentDisclosure ?? null,
    certification_status: input.certificationStatus,
    available_labs: input.availableLabs ?? [],
    certification_memo_reference: input.certificationMemoReference ?? null,
    certification_note: input.certificationNote ?? null,
    availability_status: input.availabilityStatus,
    publication_status: input.publicationStatus,
    pricing_mode: input.pricingMode,
    price_type:
      input.pricingMode === "public_price" && input.priceAmount
        ? "fixed_wholesale"
        : "price_on_application",
    price_amount: input.priceAmount,
    price_currency: input.priceCurrency,
    is_price_visible: input.pricingMode === "public_price",
    enquiry_only: input.pricingMode !== "public_price",
    price_on_application: input.pricingMode !== "public_price",
    lot_id: input.lotId ?? null,
    stone_count: input.stoneCount,
    individual_weight_range: input.individualWeightRange ?? null,
    color_range: input.colorRange ?? null,
    lot_description: input.lotDescription ?? null,
    faqs: [],
    is_featured: input.isFeatured,
    is_published: input.publicationStatus === "published",
    display_order: input.displayOrder,
    seo_title: input.seoTitle ?? null,
    meta_description: input.metaDescription ?? null,
    seo_h1: input.seoH1 ?? null,
    social_image_path: input.socialImagePath ?? null,
    created_at: now,
    updated_at: now,
    created_by: adminId,
    updated_by: adminId,
  };

  const syntheticImages: DbGemstoneImageRow[] = normalizedImages.map((img, i) => ({
    id: img.id || `${newId}-img-${i + 1}`,
    gemstone_id: newId,
    storage_path: img.storagePath,
    alt_text: img.altText,
    caption: img.caption ?? null,
    view_type: img.viewType,
    display_order: img.displayOrder,
    is_primary: img.isPrimary,
    is_placeholder: img.isPlaceholder,
    created_at: now,
  }));

  const catMap = new Map(
    CORE_CATEGORY_OPTIONS.map((c) => [c.id, { id: c.id, slug: c.slug, name: c.name }])
  );
  if (catOption) {
    catMap.set(catOption.id, { id: catOption.id, slug: catOption.slug, name: catOption.name });
  }

  const record: AdminGemstoneRecord = {
    ...mapDbRowToGemstoneProduct(syntheticRow, syntheticImages, catMap, {
      includeHiddenPrice: true,
    }),
    catalogCategory: resolveCatalogSection(
      input.categoryId,
      catOption?.slug,
      input.form
    ),
    privateDetails: input.privateDetails
      ? {
          supplierName: input.privateDetails.supplierName || "",
          supplierContact: input.privateDetails.supplierContact || "",
          costNotes: input.privateDetails.costNotes || "",
          internalNotes: input.privateDetails.internalNotes || "",
        }
      : undefined,
  };

  store.unshift(record);
  return record;
}

/**
 * ADMIN MUTATION: Updates an existing gemstone product, its ordered images, and private details.
 */
export async function updateAdminGemstone(
  idOrSlug: string,
  input: GemstoneUpsertInput,
  adminId: string
): Promise<AdminGemstoneRecord> {
  const existing = await getAdminGemstoneById(idOrSlug);
  if (!existing) {
    throw new Error("Gemstone product not found.");
  }

  const normalizedImages = normalizeImageInputs(input.images);

  if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured() ? createAdminClient() : null;
    if (!client) {
      throw new Error("Server database admin credentials are not configured.");
    }

    // Track storage paths removed in this update so orphaned Storage files are cleaned up
    const prevStoragePaths = new Set(
      (existing.images || [])
        .map((i) => i.storagePath)
        .filter((p): p is string => Boolean(p && !p.startsWith("/images/")))
    );
    const nextStoragePaths = new Set(normalizedImages.map((i) => i.storagePath));
    const removedStoragePaths = [...prevStoragePaths].filter((p) => !nextStoragePaths.has(p));

    const dbPayload = buildDbPayloadFromInput(input, adminId, true);
    let { data: updated, error: updateErr } = await client
      .from("gemstones")
      .update(dbPayload)
      .eq("id", existing.id)
      .select(PUBLIC_GEMSTONE_COLUMNS)
      .single();

    if (isMissingSeoColumnError(updateErr)) {
      const retry = await client
        .from("gemstones")
        .update(withoutSeoColumns(dbPayload))
        .eq("id", existing.id)
        .select(LEGACY_PUBLIC_GEMSTONE_COLUMNS)
        .single();
      updated = retry.data;
      updateErr = retry.error;
    }

    if (updateErr || !updated) {
      if (updateErr?.code === "23505") {
        throw new Error("Duplicate SKU or URL slug conflicts with another product.");
      }
      throw new Error(updateErr?.message || "Failed to update gemstone product.");
    }

    // Replace ordered images cleanly
    await client.from("gemstone_images").delete().eq("gemstone_id", existing.id);

    if (normalizedImages.length > 0) {
      const imageRows: Database["public"]["Tables"]["gemstone_images"]["Insert"][] =
        normalizedImages.map((img) => ({
          gemstone_id: existing.id,
          storage_path: img.storagePath,
          alt_text: img.altText,
          caption: img.caption,
          view_type: img.viewType,
          display_order: img.displayOrder,
          is_primary: img.isPrimary,
          is_placeholder: img.isPlaceholder,
        }));

      const { error: imgErr } = await client.from("gemstone_images").insert(imageRows);
      if (imgErr) {
        throw new Error(`Updated product, but failed updating images: ${imgErr.message}`);
      }
    }

  if (normalizedImages.length > 0) {
    // Cleanup removed storage objects only if no other product still references them
    if (removedStoragePaths.length > 0) {
      const { data: sharedRefs } = await client
        .from("gemstone_images")
        .select("storage_path")
        .in("storage_path", removedStoragePaths);
      const stillUsed = new Set((sharedRefs || []).map((r) => r.storage_path));
      const safeToRemove = removedStoragePaths.filter((p) => !stillUsed.has(p));
      if (safeToRemove.length > 0) {
        await client.storage.from(GEMSTONE_STORAGE_BUCKET).remove(safeToRemove);
      }
    }
  } else if (removedStoragePaths.length > 0) {
    const { data: sharedRefs } = await client
      .from("gemstone_images")
      .select("storage_path")
      .in("storage_path", removedStoragePaths);
    const stillUsed = new Set((sharedRefs || []).map((r) => r.storage_path));
    const safeToRemove = removedStoragePaths.filter((p) => !stillUsed.has(p));
    if (safeToRemove.length > 0) {
      await client.storage.from(GEMSTONE_STORAGE_BUCKET).remove(safeToRemove);
    }
  }

    if (input.privateDetails) {
      await client.from("gemstone_private_details").upsert({
        gemstone_id: existing.id,
        supplier_name: input.privateDetails.supplierName,
        supplier_contact: input.privateDetails.supplierContact,
        cost_notes: input.privateDetails.costNotes,
        internal_notes: input.privateDetails.internalNotes,
        updated_by: isUuid(adminId) ? adminId : null,
      });
    }

    const actionType =
      existing.publicationStatus !== input.publicationStatus
        ? input.publicationStatus === "published"
          ? "publish"
          : "unpublish"
        : "update";

    await logAdminGemstoneActivity(
      client,
      adminId,
      actionType,
      existing.id,
      `Updated gemstone product ${input.referenceCode} (${input.name})`,
      {
        publication_status: input.publicationStatus,
        availability_status: input.availabilityStatus,
      }
    );

    const reloaded = await getAdminGemstoneById(existing.id);
    if (!reloaded) {
      throw new Error("Updated product could not be reloaded.");
    }
    return reloaded;
  }

  // Local non-Supabase fallback store
  const store = getLocalStore();
  const idx = store.findIndex((g) => g.id === existing.id);
  const now = new Date().toISOString();
  const catOption = CORE_CATEGORY_OPTIONS.find((c) => c.id === input.categoryId);

  const syntheticRow: DbGemstoneRow = {
    id: existing.id,
    ...buildDbPayloadFromInput(input, adminId, true),
    trade_title: input.tradeTitle ?? null,
    subtitle: input.subtitle ?? null,
    short_description: input.shortDescription ?? null,
    description: input.description ?? null,
    geological_context: input.geologicalContext ?? null,
    lapidary_characteristics: input.lapidaryCharacteristics ?? null,
    commercial_applications: input.commercialApplications ?? [],
    gemstone_type: input.gemstoneType || "colored_stone",
    species: input.species ?? null,
    variety: input.variety ?? null,
    chemical_formula: input.chemicalFormula ?? null,
    crystal_system: input.crystalSystem ?? null,
    hardness: input.hardness ?? null,
    specific_gravity: input.specificGravity ?? null,
    refractive_index: input.refractiveIndex ?? null,
    optical_character: input.opticalCharacter ?? null,
    form: input.form,
    lot_weight: input.lotWeight,
    weight_unit: input.weightUnit,
    weight_display:
      input.weightDisplay ||
      (input.lotWeight !== null && input.lotWeight !== undefined
        ? `${input.lotWeight} ${input.weightUnit}`
        : null),
    dimensions_or_sieve: input.dimensionsOrSieve ?? null,
    cut_style: input.cutStyle ?? null,
    color_tone: input.colorTone ?? null,
    clarity_description: input.clarityDescription ?? null,
    moq: input.moq ?? null,
    origin_country: input.originCountry ?? null,
    origin_region: input.originRegion ?? null,
    imported_from: input.importedFrom ?? null,
    origin_verification_status: input.originVerificationStatus,
    origin_disclosure_note: input.originDisclosureNote ?? null,
    treatment_status: input.treatmentStatus,
    cibjo_code: input.cibjoCode,
    treatment_name: input.treatmentName || "Pending Inspection",
    treatment_disclosure: input.treatmentDisclosure ?? null,
    certification_status: input.certificationStatus,
    available_labs: input.availableLabs ?? [],
    certification_memo_reference: input.certificationMemoReference ?? null,
    certification_note: input.certificationNote ?? null,
    availability_status: input.availabilityStatus,
    publication_status: input.publicationStatus,
    pricing_mode: input.pricingMode,
    price_type:
      input.pricingMode === "public_price" && input.priceAmount
        ? "fixed_wholesale"
        : "price_on_application",
    price_amount: input.priceAmount,
    price_currency: input.priceCurrency,
    is_price_visible: input.pricingMode === "public_price",
    enquiry_only: input.pricingMode !== "public_price",
    price_on_application: input.pricingMode !== "public_price",
    lot_id: input.lotId ?? null,
    stone_count: input.stoneCount,
    individual_weight_range: input.individualWeightRange ?? null,
    color_range: input.colorRange ?? null,
    lot_description: input.lotDescription ?? null,
    faqs: (existing.faqs || []) as unknown as Database["public"]["Tables"]["gemstones"]["Row"]["faqs"],
    is_featured: input.isFeatured,
    is_published: input.publicationStatus === "published",
    display_order: input.displayOrder,
    seo_title: input.seoTitle ?? null,
    meta_description: input.metaDescription ?? null,
    seo_h1: input.seoH1 ?? null,
    social_image_path: input.socialImagePath ?? null,
    created_at: existing.createdAt || now,
    updated_at: now,
    created_by: adminId,
    updated_by: adminId,
  };

  const syntheticImages: DbGemstoneImageRow[] = normalizedImages.map((img, i) => ({
    id: img.id || `${existing.id}-img-${i + 1}`,
    gemstone_id: existing.id,
    storage_path: img.storagePath,
    alt_text: img.altText,
    caption: img.caption ?? null,
    view_type: img.viewType,
    display_order: img.displayOrder,
    is_primary: img.isPrimary,
    is_placeholder: img.isPlaceholder,
    created_at: now,
  }));

  const catMap = new Map(
    CORE_CATEGORY_OPTIONS.map((c) => [c.id, { id: c.id, slug: c.slug, name: c.name }])
  );
  const updatedRecord: AdminGemstoneRecord = {
    ...mapDbRowToGemstoneProduct(syntheticRow, syntheticImages, catMap, {
      includeHiddenPrice: true,
    }),
    catalogCategory: resolveCatalogSection(
      input.categoryId,
      catOption?.slug,
      input.form
    ),
    privateDetails: input.privateDetails
      ? {
          supplierName: input.privateDetails.supplierName || "",
          supplierContact: input.privateDetails.supplierContact || "",
          costNotes: input.privateDetails.costNotes || "",
          internalNotes: input.privateDetails.internalNotes || "",
        }
      : existing.privateDetails,
  };

  if (idx >= 0) {
    store[idx] = updatedRecord;
  } else {
    store.unshift(updatedRecord);
  }

  return updatedRecord;
}

/**
 * ADMIN MUTATION: Updates publicationStatus or availabilityStatus quickly (e.g., Publish/Unpublish/Sold).
 */
export async function patchAdminGemstoneStatus(
  idOrSlug: string,
  patch: {
    publicationStatus?: "draft" | "published" | "unpublished";
    availabilityStatus?: "available" | "unavailable" | "in_stock" | "reserved" | "sold" | "archived";
  },
  adminId: string
): Promise<AdminGemstoneRecord> {
  const existing = await getAdminGemstoneById(idOrSlug);
  if (!existing) {
    throw new Error("Gemstone product not found.");
  }

  const nextPub = patch.publicationStatus ?? existing.publicationStatus ?? "draft";
  const rawNextAvail = patch.availabilityStatus ?? existing.availabilityStatus ?? "available";
  const nextAvail =
    rawNextAvail === "available" || rawNextAvail === "in_stock" ? "available" : "unavailable";

  if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured() ? createAdminClient() : null;
    if (!client) {
      throw new Error("Server database admin credentials are not configured.");
    }

    const { error } = await client
      .from("gemstones")
      .update({
        publication_status: nextPub,
        is_published: nextPub === "published",
        availability_status: nextAvail,
        updated_by: isUuid(adminId) ? adminId : null,
      })
      .eq("id", existing.id);

    if (error) {
      throw new Error(error.message);
    }

    await logAdminGemstoneActivity(
      client,
      adminId,
      patch.publicationStatus
        ? nextPub === "published"
          ? "publish"
          : "unpublish"
        : "status_change",
      existing.id,
      `Changed status of ${existing.lotReference} to ${nextPub} / ${nextAvail}`,
      { publication_status: nextPub, availability_status: nextAvail }
    );

    const reloaded = await getAdminGemstoneById(existing.id);
    if (!reloaded) throw new Error("Gemstone could not be reloaded.");
    return reloaded;
  }

  const store = getLocalStore();
  const idx = store.findIndex((g) => g.id === existing.id);
  const updated: AdminGemstoneRecord = {
    ...existing,
    publicationStatus: nextPub,
    availabilityStatus: nextAvail,
    updatedAt: new Date().toISOString(),
  };
  if (idx >= 0) store[idx] = updated;
  return updated;
}

/**
 * ADMIN MUTATION: Deletes a gemstone product and removes uploaded storage images.
 */
export async function deleteAdminGemstone(
  idOrSlug: string,
  adminId: string
): Promise<{ deletedId: string; referenceCode: string }> {
  const existing = await getAdminGemstoneById(idOrSlug);
  if (!existing) {
    throw new Error("Gemstone product not found.");
  }

  if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured() ? createAdminClient() : null;
    if (!client) {
      throw new Error("Server database admin credentials are not configured.");
    }

    const storagePaths = (existing.images || [])
      .map((i) => i.storagePath)
      .filter((p): p is string => Boolean(p && !p.startsWith("/images/") && !p.startsWith("http")));

    const { error: delErr } = await client
      .from("gemstones")
      .delete()
      .eq("id", existing.id);

    if (delErr) {
      throw new Error(`Failed to delete gemstone: ${delErr.message}`);
    }

    if (storagePaths.length > 0) {
      const { data: sharedRefs } = await client
        .from("gemstone_images")
        .select("storage_path")
        .in("storage_path", storagePaths);
      const stillUsed = new Set((sharedRefs || []).map((r) => r.storage_path));
      const safeToRemove = storagePaths.filter((p) => !stillUsed.has(p));
      if (safeToRemove.length > 0) {
        await client.storage.from(GEMSTONE_STORAGE_BUCKET).remove(safeToRemove);
      }
    }

    await logAdminGemstoneActivity(
      client,
      adminId,
      "delete",
      existing.id,
      `Deleted gemstone product ${existing.lotReference} (${existing.name})`,
      { reference_code: existing.lotReference }
    );

    return { deletedId: existing.id, referenceCode: existing.lotReference };
  }

  const store = getLocalStore();
  localStoreHolder.__libraLocalGemstonesStore = store.filter((g) => g.id !== existing.id);
  return { deletedId: existing.id, referenceCode: existing.lotReference };
}

/**
 * ADMIN MUTATION: Creates a safe Draft copy of an existing product with a new unique SKU and slug.
 * Intentionally omits internal supplier notes so sensitive cost memos aren't accidentally carried over.
 */
export async function duplicateAdminGemstone(
  idOrSlug: string,
  adminId: string
): Promise<AdminGemstoneRecord> {
  const existing = await getAdminGemstoneById(idOrSlug);
  if (!existing) {
    throw new Error("Source gemstone product not found.");
  }

  const categoryId = existing.categoryId || CATEGORY_IDS.FACETED_SINGLE_STONES;
  const nextSku = await getNextGeneratedSku(categoryId);

  let existingSlugs: Set<string>;
  if (isSupabaseConfigured()) {
    const client = isSupabaseAdminConfigured() ? createAdminClient() : await createClient();
    const { data } = client ? await client.from("gemstones").select("slug") : { data: [] };
    existingSlugs = new Set((data || []).map((r) => r.slug));
  } else {
    existingSlugs = new Set(getLocalStore().map((g) => g.slug));
  }

  const baseCopySlug = `${existing.slug.replace(/-copy(-\d+)?$/, "")}-copy`;
  let candidateSlug = baseCopySlug;
  let counter = 2;
  while (existingSlugs.has(candidateSlug)) {
    candidateSlug = `${baseCopySlug}-${counter++}`;
  }

  const baseInput = buildGemstoneUpsertInputFromRecord(existing);
  return createAdminGemstone(
    {
      ...baseInput,
      name: `${existing.name} (Copy)`,
      slug: candidateSlug,
      referenceCode: nextSku,
      publicationStatus: "draft",
      availabilityStatus: "available",
      isFeatured: false,
      lotId: existing.lotId ? `${existing.lotId}-COPY` : null,
      seoTitle: null,
      metaDescription: null,
      seoH1: null,
      privateDetails: undefined,
    },
    adminId
  );
}

export function buildGemstoneUpsertInputFromRecord(record: AdminGemstoneRecord): GemstoneUpsertInput {
  return {
    name: record.name,
    slug: record.slug,
    referenceCode: record.lotReference,
    categoryId: record.categoryId || CATEGORY_IDS.FACETED_SINGLE_STONES,
    tradeTitle: record.tradeTitle || null,
    subtitle: record.subtitle || null,
    shortDescription: record.shortDescription || null,
    description: record.fullOverview || null,
    geologicalContext: record.geologicalContext || null,
    lapidaryCharacteristics: record.lapidaryCharacteristics || null,
    commercialApplications: record.commercialApplications || [],
    gemstoneType: "colored_stone",
    species: record.species || null,
    variety: record.variety || null,
    chemicalFormula: record.chemicalFormula || null,
    crystalSystem: record.crystalSystem || null,
    hardness: record.hardness || null,
    specificGravity: record.specificGravity || null,
    refractiveIndex: record.refractiveIndex || null,
    opticalCharacter: record.opticalCharacter || null,
    form: resolveDbFormFromProduct(record),
    lotWeight: record.weightValue ?? null,
    weightUnit: record.weightUnit || "ct",
    weightDisplay: record.lotWeight || null,
    dimensionsOrSieve: record.dimensionsOrSieve || null,
    cutStyle: record.cutStyle || null,
    colorTone: record.colorTone || null,
    clarityDescription: record.clarityDescription || null,
    originCountry: record.origin.country || null,
    originRegion: record.origin.region || null,
    importedFrom: record.origin.importedFrom || null,
    originVerificationStatus: record.origin.status || "unverified",
    originDisclosureNote: record.origin.disclosureNote || null,
    treatmentStatus: record.treatment.status || "unverified",
    cibjoCode: record.treatment.cibjoCode || "N",
    treatmentName: record.treatment.name || null,
    treatmentDisclosure: record.treatment.disclosure || null,
    certificationStatus: record.certification.status || "available_on_request",
    availableLabs: record.certification.availableLabs || [],
    certificationMemoReference: record.certification.memoReference || null,
    certificationNote: record.certification.note || null,
    availabilityStatus:
      record.availabilityStatus === "unavailable" ||
      record.availabilityStatus === "reserved" ||
      record.availabilityStatus === "sold" ||
      record.availabilityStatus === "archived"
        ? "unavailable"
        : "available",
    publicationStatus: record.publicationStatus || "draft",
    pricingMode:
      record.pricingMode ||
      (record.isPriceVisible && !record.enquiryOnly ? "public_price" : "enquiry_for_price"),
    priceAmount: record.priceAmount ?? null,
    priceCurrency: record.priceCurrency || "USD",
    isPriceVisible:
      record.pricingMode === "public_price" || Boolean(record.isPriceVisible && !record.enquiryOnly),
    enquiryOnly:
      record.pricingMode ? record.pricingMode !== "public_price" : record.enquiryOnly ?? true,
    moq: record.moq || null,
    isFeatured: record.isFeatured ?? false,
    displayOrder: 0,
    lotId: record.lotId || null,
    stoneCount: record.stoneCount ?? null,
    individualWeightRange: record.individualWeightRange || null,
    colorRange: record.colorRange || null,
    lotDescription: record.lotDescription || null,
    seoTitle: record.seoTitle || null,
    metaDescription: record.metaDescription || null,
    seoH1: record.seoH1 || null,
    socialImagePath: record.socialImagePath || null,
    images: (record.images || []).map((img, i) => ({
      id: img.id,
      storagePath: img.storagePath || img.src,
      altText: img.alt || record.name,
      caption: img.caption || null,
      viewType: img.view || "overview",
      displayOrder: img.displayOrder ?? i + 1,
      isPrimary: img.isPrimary ?? i === 0,
      isPlaceholder: Boolean(img.isPlaceholder),
    })),
    privateDetails: record.privateDetails,
  };
}
