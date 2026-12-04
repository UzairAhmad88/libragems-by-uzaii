"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  formatGemstoneSerpTitle,
  resolveGemstoneSeoDescription,
  resolveGemstoneSeoTitle,
} from "@/lib/gemstones/seo-metadata";
import {
  ArrowLeft,
  Save,
  Eye,
  Globe,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Loader2,
  Trash2,
  ExternalLink,
  X,
  Lock,
  Layers,
} from "lucide-react";
import {
  AVAILABILITY_STATUS_OPTIONS,
  CATEGORY_IDS,
  CERTIFICATION_STATUS_OPTIONS,
  CORE_CATEGORY_OPTIONS,
  CURRENCY_OPTIONS,
  FORM_LABEL_TO_TYPE,
  FORM_TYPE_TO_LABEL,
  isLotCategoryId,
  isStrictGemstoneLotCategory,
  normalizeAvailabilityStatus,
  ORIGIN_VERIFICATION_OPTIONS,
  PRICING_MODE_OPTIONS,
  PUBLICATION_STATUS_OPTIONS,
  resolveCatalogSection,
  resolveGemstoneImageUrl,
  resolveLegacyCategorySlug,
  TREATMENT_STATUS_OPTIONS,
  WEIGHT_UNIT_OPTIONS,
} from "@/lib/gemstones/constants";
import { AdminGemstoneRecord } from "@/lib/gemstones/mapper";
import { slugifyGemstoneName, validateGemstoneForPublish } from "@/lib/gemstones/validation";
import { GemstoneProduct } from "@/types/gemstone";
import {
  CertificationStatus,
  CibjoCode,
  CurrencyCode,
  FormType,
  OriginVerificationStatus,
  PricingMode,
  PublicationStatus,
  TreatmentStatus,
  WeightUnit,
} from "@/types/database.types";
import {
  GemstoneImageUploader,
  UploadedGemImageItem,
} from "@/components/admin/gemstone-image-uploader";
import { GemstoneDetailView } from "@/components/gemstones/gemstone-detail-view";

interface CategoryOptionItem {
  id: string;
  name: string;
  slug: string;
}

interface GemstoneFormProps {
  initialData?: AdminGemstoneRecord;
  categories?: CategoryOptionItem[];
  defaultSku?: string;
  isEditing?: boolean;
  canDelete?: boolean;
}

const BANGKOK_LABS = [
  "GIT (Gem and Jewelry Institute of Thailand)",
  "AIGS (Asian Institute of Gemological Sciences)",
  "Lotus Gemology",
  "GIA",
];

export function GemstoneForm({
  initialData,
  categories,
  defaultSku = "LG-FS-2026-001",
  isEditing = false,
  canDelete = false,
}: GemstoneFormProps) {
  const router = useRouter();

  const categoryChoices: CategoryOptionItem[] =
    categories && categories.length > 0
      ? categories
      : CORE_CATEGORY_OPTIONS.map((c) => ({ id: c.id, name: c.name, slug: c.slug }));

  const initialCategoryId =
    initialData?.categoryId ||
    (initialData?.catalogCategory === "gemstone-lots"
      ? CATEGORY_IDS.GEMSTONE_LOTS
      : CATEGORY_IDS.FACETED_SINGLE_STONES);

  const [slugManuallyEdited, setSlugManuallyEdited] = React.useState(Boolean(isEditing));
  const [skuManuallyEdited, setSkuManuallyEdited] = React.useState(Boolean(isEditing));

  const [formState, setFormState] = React.useState({
    name: initialData?.name || "",
    slug: initialData?.slug || "",
    referenceCode: initialData?.lotReference || defaultSku,
    categoryId: initialCategoryId,
    tradeTitle: initialData?.tradeTitle || "",
    subtitle: initialData?.subtitle || "",
    variety: initialData?.variety || "",
    species: initialData?.species || "",
    shortDescription: initialData?.shortDescription || "",
    description: initialData?.fullOverview || "",

    // Specifications (optional values allowed to remain blank)
    form: (initialData?.form ? FORM_LABEL_TO_TYPE[initialData.form] : isLotCategoryId(initialCategoryId) ? "faceted_suite_lot" : "cut_stone") as FormType,
    cutStyle: initialData?.cutStyle || "",
    colorTone: initialData?.colorTone || "",
    lotWeight:
      initialData?.weightValue !== null && initialData?.weightValue !== undefined
        ? String(initialData.weightValue)
        : "",
    weightUnit: (initialData?.weightUnit || (isLotCategoryId(initialCategoryId) ? "g" : "ct")) as WeightUnit,
    weightDisplay: initialData?.lotWeight || "",
    dimensionsOrSieve: initialData?.dimensionsOrSieve || "",
    clarityDescription: initialData?.clarityDescription || "",
    chemicalFormula: initialData?.chemicalFormula || "",
    crystalSystem: initialData?.crystalSystem || "",
    hardness: initialData?.hardness || "",
    specificGravity: initialData?.specificGravity || "",
    refractiveIndex: initialData?.refractiveIndex || "",

    // Treatment, Origin & Certification
    treatmentStatus: (initialData?.treatment?.status || "natural_untreated") as TreatmentStatus,
    cibjoCode: (initialData?.treatment?.cibjoCode || "N") as CibjoCode,
    treatmentName: initialData?.treatment?.name || "Natural Untreated",
    treatmentDisclosure: initialData?.treatment?.disclosure || "",
    originCountry: initialData?.origin?.country || "",
    originRegion: initialData?.origin?.region || "",
    importedFrom: initialData?.origin?.importedFrom || "",
    originVerificationStatus: (initialData?.origin?.status || "unverified") as OriginVerificationStatus,
    originDisclosureNote: initialData?.origin?.disclosureNote || "",
    certificationStatus: (initialData?.certification?.status || "available_on_request") as CertificationStatus,
    certificationMemoReference: initialData?.certification?.memoReference || "",
    certificationNote: initialData?.certification?.note || "",
    availableLabs: initialData?.certification?.availableLabs || [],

    // Lot-Specific fields
    lotId: initialData?.lotId || "",
    stoneCount:
      initialData?.stoneCount !== undefined && initialData?.stoneCount !== null
        ? String(initialData.stoneCount)
        : "",
    individualWeightRange: initialData?.individualWeightRange || "",
    colorRange: initialData?.colorRange || "",
    lotDescription: initialData?.lotDescription || "",

    // Commercial & Availability
    availabilityStatus: normalizeAvailabilityStatus(initialData?.availabilityStatus) as
      | "available"
      | "unavailable",
    publicationStatus: (initialData?.publicationStatus || (isEditing ? "published" : "draft")) as PublicationStatus,
    pricingMode: (
      initialData?.pricingMode ||
      (initialData?.isPriceVisible && initialData?.enquiryOnly === false
        ? "public_price"
        : "enquiry_for_price")
    ) as PricingMode,
    priceAmount:
      initialData?.priceAmount !== null && initialData?.priceAmount !== undefined
        ? String(initialData.priceAmount)
        : "",
    priceCurrency: (initialData?.priceCurrency || "USD") as CurrencyCode,
    moq: initialData?.moq || "",
    isFeatured: Boolean(initialData?.isFeatured),

    // Dynamic SEO & Social Metadata Overrides
    seoTitle: initialData?.seoTitle || "",
    metaDescription: initialData?.metaDescription || "",
    seoH1: initialData?.seoH1 || "",
    socialImagePath: initialData?.socialImagePath || "",

    // Private Supplier Details (Admin-only)
    supplierName: initialData?.privateDetails?.supplierName || "",
    supplierContact: initialData?.privateDetails?.supplierContact || "",
    costNotes: initialData?.privateDetails?.costNotes || "",
    internalNotes: initialData?.privateDetails?.internalNotes || "",
  });

  const [images, setImages] = React.useState<UploadedGemImageItem[]>(
    (initialData?.images || []).map((img, i) => ({
      id: img.id,
      storagePath: img.storagePath || img.src,
      previewUrl: resolveGemstoneImageUrl(img.storagePath || img.src),
      altText: img.alt || initialData?.name || "",
      caption: img.caption || "",
      viewType: img.view || "overview",
      displayOrder: img.displayOrder ?? i + 1,
      isPrimary: img.isPrimary ?? i === 0,
      isPlaceholder: Boolean(img.isPlaceholder),
    }))
  );

  const [submittingAction, setSubmittingAction] = React.useState<string | null>(null);
  const [generatingSku, setGeneratingSku] = React.useState(false);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = React.useState(false);
  const [showPrivateSection, setShowPrivateSection] = React.useState(
    Boolean(
      initialData?.privateDetails?.supplierName ||
        initialData?.privateDetails?.costNotes ||
        initialData?.privateDetails?.internalNotes
    )
  );
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [bannerMessage, setBannerMessage] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const selectedCategory = categoryChoices.find((c) => c.id === formState.categoryId);
  const isLotCategory = isStrictGemstoneLotCategory(formState.categoryId, selectedCategory?.slug);

  const updateField = <K extends keyof typeof formState>(key: K, value: (typeof formState)[K]) => {
    setFormState((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key as string]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key as string];
        return next;
      });
    }
  };

  const handleNameChange = (name: string) => {
    setFormState((prev) => ({
      ...prev,
      name,
      slug: slugManuallyEdited ? prev.slug : slugifyGemstoneName(name),
    }));
  };

  const handleCategoryChange = async (nextCategoryId: string) => {
    const cat = categoryChoices.find((c) => c.id === nextCategoryId);
    const nextIsLot = isLotCategoryId(nextCategoryId, cat?.slug);
    const catOpt = CORE_CATEGORY_OPTIONS.find(
      (c) => c.id === nextCategoryId || c.slug === cat?.slug
    );

    setFormState((prev) => ({
      ...prev,
      categoryId: nextCategoryId,
      form: catOpt?.defaultForm || (nextIsLot ? "faceted_suite_lot" : "cut_stone"),
      weightUnit: nextIsLot && prev.weightUnit === "ct" ? "ct" : prev.weightUnit,
    }));

    if (!isEditing && !skuManuallyEdited) {
      fetchNextSku(nextCategoryId);
    }
  };

  const fetchNextSku = async (categoryId: string) => {
    setGeneratingSku(true);
    try {
      const res = await fetch(
        `/api/admin/gemstones/next-sku?categoryId=${encodeURIComponent(categoryId)}`
      );
      const data = await res.json();
      if (res.ok && data.sku) {
        updateField("referenceCode", data.sku);
      }
    } catch {
      // Ignore network hiccup; keep current SKU
    } finally {
      setGeneratingSku(false);
    }
  };

  const handleTreatmentChange = (status: TreatmentStatus) => {
    const opt = TREATMENT_STATUS_OPTIONS.find((t) => t.value === status);
    setFormState((prev) => ({
      ...prev,
      treatmentStatus: status,
      cibjoCode: opt?.cibjoCode || "N",
      treatmentName:
        status === "natural_untreated"
          ? "Natural Untreated"
          : status === "stabilized"
          ? "Stabilized / Traditionally Treated"
          : status === "enhanced"
          ? "Enhanced / Lab Treated"
          : "Pending Inspection",
    }));
  };

  const toggleLab = (lab: string) => {
    setFormState((prev) => {
      const exists = prev.availableLabs.includes(lab);
      return {
        ...prev,
        availableLabs: exists
          ? prev.availableLabs.filter((l) => l !== lab)
          : [...prev.availableLabs, lab],
      };
    });
  };

  const buildApiPayload = (targetStatus: PublicationStatus) => {
    const parsedWeight = formState.lotWeight.trim() ? Number(formState.lotWeight.trim()) : null;
    const parsedPrice = formState.priceAmount.trim() ? Number(formState.priceAmount.trim()) : null;
    const parsedStoneCount = formState.stoneCount.trim()
      ? parseInt(formState.stoneCount.trim(), 10)
      : null;

    return {
      name: formState.name.trim(),
      slug: (formState.slug.trim() || slugifyGemstoneName(formState.name)).toLowerCase(),
      referenceCode: formState.referenceCode.trim().toUpperCase(),
      categoryId: formState.categoryId,
      tradeTitle: formState.tradeTitle.trim() || null,
      subtitle: formState.subtitle.trim() || null,
      shortDescription: formState.shortDescription.trim() || null,
      description: formState.description.trim() || null,
      species: formState.species.trim() || null,
      variety: formState.variety.trim() || null,
      chemicalFormula: formState.chemicalFormula.trim() || null,
      crystalSystem: formState.crystalSystem.trim() || null,
      hardness: formState.hardness.trim() || null,
      specificGravity: formState.specificGravity.trim() || null,
      refractiveIndex: formState.refractiveIndex.trim() || null,
      form: formState.form,
      lotWeight: parsedWeight,
      weightUnit: formState.weightUnit,
      weightDisplay:
        formState.weightDisplay.trim() ||
        (parsedWeight !== null && !isNaN(parsedWeight)
          ? `${parsedWeight} ${formState.weightUnit}`
          : null),
      dimensionsOrSieve: formState.dimensionsOrSieve.trim() || null,
      cutStyle: formState.cutStyle.trim() || null,
      colorTone: formState.colorTone.trim() || null,
      clarityDescription: formState.clarityDescription.trim() || null,
      originCountry: formState.originCountry.trim() || null,
      originRegion: formState.originRegion.trim() || null,
      importedFrom: formState.importedFrom.trim() || null,
      originVerificationStatus: formState.originVerificationStatus,
      originDisclosureNote: formState.originDisclosureNote.trim() || null,
      treatmentStatus: formState.treatmentStatus,
      cibjoCode: formState.cibjoCode,
      treatmentName: formState.treatmentName.trim() || null,
      treatmentDisclosure: formState.treatmentDisclosure.trim() || null,
      certificationStatus: formState.certificationStatus,
      availableLabs: formState.availableLabs,
      certificationMemoReference: formState.certificationMemoReference.trim() || null,
      certificationNote: formState.certificationNote.trim() || null,
      availabilityStatus: formState.availabilityStatus,
      publicationStatus: targetStatus,
      pricingMode: formState.pricingMode,
      priceAmount: parsedPrice,
      priceCurrency: formState.priceCurrency,
      isPriceVisible: formState.pricingMode === "public_price",
      enquiryOnly: formState.pricingMode !== "public_price",
      moq: formState.moq.trim() || null,
      isFeatured: formState.isFeatured,
      displayOrder: 0,
      lotId: isLotCategory ? formState.lotId.trim() || null : null,
      stoneCount: isLotCategory ? parsedStoneCount : null,
      individualWeightRange: isLotCategory ? formState.individualWeightRange.trim() || null : null,
      colorRange: isLotCategory ? formState.colorRange.trim() || null : null,
      lotDescription: isLotCategory ? formState.lotDescription.trim() || null : null,
      seoTitle: formState.seoTitle.trim() || null,
      metaDescription: formState.metaDescription.trim() || null,
      seoH1: formState.seoH1.trim() || null,
      socialImagePath: formState.socialImagePath.trim() || null,
      images: images.map((img, i) => ({
        id: img.id,
        storagePath: img.storagePath,
        altText: img.altText.trim() || formState.name.trim() || "Gemstone photograph",
        caption: img.caption.trim() || null,
        viewType: img.viewType,
        displayOrder: i + 1,
        isPrimary: img.isPrimary,
        isPlaceholder: Boolean(img.isPlaceholder),
      })),
      privateDetails: {
        supplierName: formState.supplierName.trim() || null,
        supplierContact: formState.supplierContact.trim() || null,
        costNotes: formState.costNotes.trim() || null,
        internalNotes: formState.internalNotes.trim() || null,
      },
    };
  };

  /**
   * Builds a live GemstoneProduct object straight from current unsaved form state
   * so the Product Preview modal uses the exact same Detail View component as live pages.
   */
  const buildLivePreviewProduct = (): GemstoneProduct => {
    const catSlug = selectedCategory?.slug;
    const weightStr =
      formState.weightDisplay.trim() ||
      (formState.lotWeight.trim() ? `${formState.lotWeight.trim()} ${formState.weightUnit}` : "");

    return {
      id: initialData?.id || "preview-id",
      slug: formState.slug || "preview-product",
      lotReference: formState.referenceCode || "LG-PREVIEW",
      name: formState.name || "Untitled Gemstone Product",
      tradeTitle: formState.tradeTitle,
      subtitle: formState.subtitle,
      category: resolveLegacyCategorySlug(catSlug, formState.form),
      categoryId: formState.categoryId,
      catalogCategory: resolveCatalogSection(formState.categoryId, catSlug, formState.form),
      form: FORM_TYPE_TO_LABEL[formState.form] || "Precision Cut Stone",
      stoneCount: isLotCategory && formState.stoneCount ? parseInt(formState.stoneCount, 10) : undefined,
      publicationStatus: formState.publicationStatus,
      availabilityStatus: formState.availabilityStatus,
      isFeatured: formState.isFeatured,
      species: formState.species,
      variety: formState.variety,
      chemicalFormula: formState.chemicalFormula,
      crystalSystem: formState.crystalSystem,
      hardness: formState.hardness,
      specificGravity: formState.specificGravity,
      refractiveIndex: formState.refractiveIndex,
      lotWeight: weightStr,
      dimensionsOrSieve: formState.dimensionsOrSieve,
      cutStyle: formState.cutStyle || undefined,
      colorTone: formState.colorTone,
      clarityDescription: formState.clarityDescription,
      moq: formState.moq,
      pricingMode: formState.pricingMode,
      priceAmount:
        formState.pricingMode === "public_price" && formState.priceAmount
          ? Number(formState.priceAmount)
          : null,
      priceCurrency: formState.pricingMode === "public_price" ? formState.priceCurrency : undefined,
      isPriceVisible: formState.pricingMode === "public_price",
      enquiryOnly: formState.pricingMode !== "public_price",
      lotId: isLotCategory ? formState.lotId || undefined : undefined,
      individualWeightRange: isLotCategory ? formState.individualWeightRange || undefined : undefined,
      colorRange: isLotCategory ? formState.colorRange || undefined : undefined,
      lotDescription: isLotCategory ? formState.lotDescription || undefined : undefined,
      origin: {
        country: formState.originCountry,
        region: formState.originRegion || undefined,
        importedFrom: formState.importedFrom || undefined,
        status: formState.originVerificationStatus,
        disclosureNote: formState.originDisclosureNote,
      },
      treatment: {
        status: formState.treatmentStatus,
        cibjoCode: formState.cibjoCode,
        name: formState.treatmentName || "Pending Inspection",
        disclosure: formState.treatmentDisclosure,
      },
      certification: {
        status: formState.certificationStatus,
        availableLabs: formState.availableLabs,
        memoReference: formState.certificationMemoReference || undefined,
        note: formState.certificationNote,
      },
      shortDescription: formState.shortDescription,
      fullOverview: formState.description,
      geologicalContext: initialData?.geologicalContext || "",
      lapidaryCharacteristics: initialData?.lapidaryCharacteristics || "",
      commercialApplications: initialData?.commercialApplications || [],
      seoTitle: formState.seoTitle || undefined,
      metaDescription: formState.metaDescription || undefined,
      seoH1: formState.seoH1 || undefined,
      socialImagePath: formState.socialImagePath || undefined,
      images: images.map((img) => ({
        id: img.id,
        src: img.previewUrl || resolveGemstoneImageUrl(img.storagePath),
        storagePath: img.storagePath,
        alt: img.altText || formState.name || "Gemstone preview",
        caption: img.caption,
        view: img.viewType,
        isPrimary: img.isPrimary,
      })),
      faqs: initialData?.faqs || [],
    };
  };

  const submitProduct = async (targetStatus: PublicationStatus) => {
    setBannerMessage(null);
    setFieldErrors({});

    const payload = buildApiPayload(targetStatus);

    if (!payload.name || payload.name.length < 2) {
      setFieldErrors({ name: "Product name is required (at least 2 characters)." });
      setBannerMessage({ type: "error", text: "Please enter a valid Product Name." });
      return;
    }

    if (targetStatus === "published") {
      const check = validateGemstoneForPublish(payload);

      if (!check.valid) {
        setFieldErrors(check.errors);
        setBannerMessage({
          type: "error",
          text: "Please complete all required fields and upload at least 1 product photo before publishing.",
        });
        return;
      }
    }

    setSubmittingAction(targetStatus);
    try {
      const endpoint =
        isEditing && initialData?.id
          ? `/api/admin/gemstones/${encodeURIComponent(initialData.id)}`
          : "/api/admin/gemstones";
      const method = isEditing && initialData?.id ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.success) {
        if (data.fieldErrors && typeof data.fieldErrors === "object") {
          const flat: Record<string, string> = {};
          for (const [k, v] of Object.entries(data.fieldErrors)) {
            flat[k] = Array.isArray(v) ? String(v[0]) : String(v);
          }
          setFieldErrors(flat);
        }
        setBannerMessage({
          type: "error",
          text: data.error || "Unable to save gemstone product.",
        });
        return;
      }

      setFormState((prev) => ({ ...prev, publicationStatus: targetStatus }));
      setBannerMessage({
        type: "success",
        text:
          targetStatus === "published"
            ? `Published ${data.gemstone.lotReference} live to the public catalog.`
            : targetStatus === "unpublished"
            ? `Unpublished ${data.gemstone.lotReference}. It is hidden from public pages.`
            : `Saved draft ${data.gemstone.lotReference}.`,
      });

      if (!isEditing && data.gemstone?.id) {
        setTimeout(() => {
          router.push(`/admin/gemstones/${encodeURIComponent(data.gemstone.id)}`);
          router.refresh();
        }, 700);
      } else {
        router.refresh();
      }
    } catch {
      setBannerMessage({
        type: "error",
        text: "Network error communicating with server.",
      });
    } finally {
      setSubmittingAction(null);
    }
  };

  const handleDelete = async () => {
    if (!isEditing || !initialData?.id) return;
    setSubmittingAction("delete");
    try {
      const res = await fetch(`/api/admin/gemstones/${encodeURIComponent(initialData.id)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setBannerMessage({ type: "error", text: data.error || "Failed to delete product." });
        setDeleteConfirmOpen(false);
      } else {
        router.push("/admin/gemstones");
        router.refresh();
      }
    } catch {
      setBannerMessage({ type: "error", text: "Network error deleting product." });
      setDeleteConfirmOpen(false);
    } finally {
      setSubmittingAction(null);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl pb-20">
      {/* Top Action Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div className="flex items-center gap-4">
          <Link
            href="/admin/gemstones"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone hover:text-forest transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Inventory</span>
          </Link>

          {isEditing && formState.publicationStatus === "published" && (
            <Link
              href={`/gemstones/${formState.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:underline"
            >
              <span>View Live Page</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-forest-deep hover:border-champagne transition-colors"
          >
            <Eye className="h-4 w-4 text-champagne" />
            <span>Preview Product</span>
          </button>

          <button
            type="button"
            disabled={Boolean(submittingAction)}
            onClick={() => submitProduct("draft")}
            className="inline-flex items-center gap-1.5 rounded-full border border-forest/30 bg-ivory px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-forest-deep hover:border-forest transition-colors disabled:opacity-50"
          >
            {submittingAction === "draft" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>Save Draft</span>
          </button>

          {formState.publicationStatus === "published" && (
            <button
              type="button"
              disabled={Boolean(submittingAction)}
              onClick={() => submitProduct("unpublished")}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-amber-900 hover:bg-amber-100 transition-colors disabled:opacity-50"
            >
              <EyeOff className="h-4 w-4" />
              <span>Unpublish</span>
            </button>
          )}

          <button
            type="button"
            disabled={Boolean(submittingAction)}
            onClick={() => submitProduct("published")}
            className="inline-flex items-center gap-1.5 rounded-full bg-forest px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white shadow-sm hover:bg-forest-deep transition-colors disabled:opacity-50"
          >
            {submittingAction === "published" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Globe className="h-4 w-4" />
            )}
            <span>
              {formState.publicationStatus === "published" ? "Update Published" : "Publish Live"}
            </span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {bannerMessage && (
        <div
          className={`rounded-xl border p-4 text-xs flex items-start gap-2.5 ${
            bannerMessage.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          {bannerMessage.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-700 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <p className="font-semibold">{bannerMessage.text}</p>
            {Object.keys(fieldErrors).length > 0 && (
              <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                {Object.entries(fieldErrors).map(([k, msg]) => (
                  <li key={k}>{msg}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* SECTION 1: BASIC INFORMATION */}
      <section className="rounded-xl border border-border bg-white p-6 shadow-subtle space-y-5">
        <div className="border-b border-border pb-3">
          <h3 className="font-serif text-lg font-medium text-forest-deep">
            1. Basic Information
          </h3>
          <p className="text-xs text-stone mt-0.5">
            Core identity, category selection, and trade overview shown to international buyers.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <label htmlFor="product-name" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Product Name *
            </label>
            <input
              id="product-name"
              type="text"
              value={formState.name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Precision Cushion-Cut Ceylon Hessonite Garnet"
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3.5 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            />
            {fieldErrors.name && <p className="mt-1 text-[11px] text-red-700">{fieldErrors.name}</p>}
          </div>

          <div>
            <label htmlFor="product-category" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Product Category *
            </label>
            <select
              id="product-category"
              value={formState.categoryId}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3.5 py-2 text-xs font-medium text-ink focus:border-forest focus:bg-white focus:outline-none"
            >
              {categoryChoices.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="product-sku" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Unique SKU / Reference *
            </label>
            <div className="mt-1.5 flex gap-1.5">
              <input
                id="product-sku"
                type="text"
                value={formState.referenceCode}
                onChange={(e) => {
                  setSkuManuallyEdited(true);
                  updateField("referenceCode", e.target.value.toUpperCase());
                }}
                placeholder="LG-FS-2026-001"
                className="block w-full rounded-lg border border-border bg-ivory/50 px-3 py-2 text-xs font-mono font-bold text-forest-deep focus:border-forest focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => fetchNextSku(formState.categoryId)}
                disabled={generatingSku}
                title="Auto-generate unique SKU"
                className="shrink-0 rounded-lg border border-border bg-ivory px-2.5 text-[11px] font-semibold text-forest-deep hover:border-champagne disabled:opacity-50"
              >
                {generatingSku ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-champagne" />}
              </button>
            </div>
            {fieldErrors.referenceCode && (
              <p className="mt-1 text-[11px] text-red-700">{fieldErrors.referenceCode}</p>
            )}
          </div>

          <div>
            <label htmlFor="product-slug" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              URL Slug *
            </label>
            <input
              id="product-slug"
              type="text"
              value={formState.slug}
              onChange={(e) => {
                setSlugManuallyEdited(true);
                updateField("slug", e.target.value.toLowerCase());
              }}
              placeholder="ceylon-hessonite-garnet"
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3.5 py-2 text-xs font-mono text-ink focus:border-forest focus:bg-white focus:outline-none"
            />
            {fieldErrors.slug && <p className="mt-1 text-[11px] text-red-700">{fieldErrors.slug}</p>}
          </div>

          <div>
            <label htmlFor="product-variety" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Gemstone Variety
            </label>
            <input
              id="product-variety"
              type="text"
              value={formState.variety}
              onChange={(e) => updateField("variety", e.target.value)}
              placeholder="e.g. Rubellite Tourmaline, Hessonite"
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3.5 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            />
            {fieldErrors.variety && <p className="mt-1 text-[11px] text-red-700">{fieldErrors.variety}</p>}
          </div>

          <div>
            <label htmlFor="product-species" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Mineral Species (Optional)
            </label>
            <input
              id="product-species"
              type="text"
              value={formState.species}
              onChange={(e) => updateField("species", e.target.value)}
              placeholder="e.g. Elbaite Tourmaline"
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3.5 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="product-short-desc" className="block text-xs font-semibold uppercase tracking-wider text-stone">
            Short Description (Catalogue Summary)
          </label>
          <textarea
            id="product-short-desc"
            rows={2}
            value={formState.shortDescription}
            onChange={(e) => updateField("shortDescription", e.target.value)}
            placeholder="Concise 1-2 sentence trade summary shown on category cards..."
            className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 p-3 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
          />
          {fieldErrors.shortDescription && (
            <p className="mt-1 text-[11px] text-red-700">{fieldErrors.shortDescription}</p>
          )}
        </div>

        <div>
          <label htmlFor="product-full-desc" className="block text-xs font-semibold uppercase tracking-wider text-stone">
            Full Commercial Description
          </label>
          <textarea
            id="product-full-desc"
            rows={4}
            value={formState.description}
            onChange={(e) => updateField("description", e.target.value)}
            placeholder="Detailed description of visual character, cutting quality, and sourcing background..."
            className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 p-3 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
          />
          {fieldErrors.description && (
            <p className="mt-1 text-[11px] text-red-700">{fieldErrors.description}</p>
          )}
        </div>
      </section>

      {/* SECTION 2: SPECIFICATIONS */}
      <section className="rounded-xl border border-border bg-white p-6 shadow-subtle space-y-5">
        <div className="border-b border-border pb-3">
          <h3 className="font-serif text-lg font-medium text-forest-deep">
            2. Gemstone Specifications
          </h3>
          <p className="text-xs text-stone mt-0.5">
            Leave unverified or inapplicable fields blank — LibraGems never fabricates missing data.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="spec-cut" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Cut / Shape
            </label>
            <input
              id="spec-cut"
              type="text"
              value={formState.cutStyle}
              onChange={(e) => updateField("cutStyle", e.target.value)}
              placeholder="e.g. Precision Cushion Cut"
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3.5 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="spec-colour" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Colour
            </label>
            <input
              id="spec-colour"
              type="text"
              value={formState.colorTone}
              onChange={(e) => updateField("colorTone", e.target.value)}
              placeholder="e.g. Vivid Purplish-Red"
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3.5 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="spec-weight" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              {isLotCategory ? "Total Weight" : "Weight"}
            </label>
            <div className="mt-1.5 flex gap-1.5">
              <input
                id="spec-weight"
                type="number"
                step="0.01"
                min="0"
                value={formState.lotWeight}
                onChange={(e) => updateField("lotWeight", e.target.value)}
                placeholder="e.g. 4.85"
                className="block w-full rounded-lg border border-border bg-ivory/50 px-3 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
              />
              <select
                aria-label="Weight unit"
                value={formState.weightUnit}
                onChange={(e) => updateField("weightUnit", e.target.value as WeightUnit)}
                className="w-24 shrink-0 rounded-lg border border-border bg-ivory/50 px-2 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
              >
                {WEIGHT_UNIT_OPTIONS.map((u) => (
                  <option key={u.value} value={u.value}>
                    {u.value}
                  </option>
                ))}
              </select>
            </div>
            {fieldErrors.lotWeight && (
              <p className="mt-1 text-[11px] text-red-700">{fieldErrors.lotWeight}</p>
            )}
          </div>

          <div>
            <label htmlFor="spec-dimensions" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Dimensions / Sizing
            </label>
            <input
              id="spec-dimensions"
              type="text"
              value={formState.dimensionsOrSieve}
              onChange={(e) => updateField("dimensionsOrSieve", e.target.value)}
              placeholder="e.g. 10.4 × 8.2 × 5.6 mm"
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3.5 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="spec-clarity" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Clarity
            </label>
            <input
              id="spec-clarity"
              type="text"
              value={formState.clarityDescription}
              onChange={(e) => updateField("clarityDescription", e.target.value)}
              placeholder="e.g. Eye-Clean / Type II"
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3.5 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="spec-treatment" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Treatment (CIBJO)
            </label>
            <select
              id="spec-treatment"
              value={formState.treatmentStatus}
              onChange={(e) => handleTreatmentChange(e.target.value as TreatmentStatus)}
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            >
              {TREATMENT_STATUS_OPTIONS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="spec-origin" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Origin Country
            </label>
            <input
              id="spec-origin"
              type="text"
              value={formState.originCountry}
              onChange={(e) => updateField("originCountry", e.target.value)}
              placeholder="e.g. Sri Lanka, Afghanistan"
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3.5 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="spec-imported-from" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Imported-From Country
            </label>
            <input
              id="spec-imported-from"
              type="text"
              value={formState.importedFrom}
              onChange={(e) => updateField("importedFrom", e.target.value)}
              placeholder="e.g. Thailand, Sri Lanka"
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3.5 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Certification & Provenance Verification */}
        <div className="grid gap-4 sm:grid-cols-3 pt-2 border-t border-border/60">
          <div>
            <label htmlFor="spec-cert-status" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Certification Status
            </label>
            <select
              id="spec-cert-status"
              value={formState.certificationStatus}
              onChange={(e) =>
                updateField("certificationStatus", e.target.value as CertificationStatus)
              }
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            >
              {CERTIFICATION_STATUS_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="spec-cert-ref" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Lab Memo / Certificate Ref
            </label>
            <input
              id="spec-cert-ref"
              type="text"
              value={formState.certificationMemoReference}
              onChange={(e) => updateField("certificationMemoReference", e.target.value)}
              placeholder="e.g. GIT-2026-88412"
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3.5 py-2 text-xs font-mono text-ink focus:border-forest focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="spec-origin-status" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Origin Verification Level
            </label>
            <select
              id="spec-origin-status"
              value={formState.originVerificationStatus}
              onChange={(e) =>
                updateField("originVerificationStatus", e.target.value as OriginVerificationStatus)
              }
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            >
              {ORIGIN_VERIFICATION_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="spec-treatment-note" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Treatment Disclosure Note (Optional)
            </label>
            <input
              id="spec-treatment-note"
              type="text"
              value={formState.treatmentDisclosure}
              onChange={(e) => updateField("treatmentDisclosure", e.target.value)}
              placeholder="e.g. Natural untreated, no heat or clarity enhancement."
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3.5 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="spec-cert-note" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Certification Details (Optional)
            </label>
            <input
              id="spec-cert-note"
              type="text"
              value={formState.certificationNote}
              onChange={(e) => updateField("certificationNote", e.target.value)}
              placeholder="e.g. Available with GIT or AIGS report prior to dispatch."
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3.5 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <span className="block text-xs font-semibold uppercase tracking-wider text-stone mb-2">
            Accredited Testing Labs (Optional)
          </span>
          <div className="flex flex-wrap gap-2">
            {BANGKOK_LABS.map((lab) => {
              const checked = formState.availableLabs.includes(lab);
              return (
                <button
                  key={lab}
                  type="button"
                  onClick={() => toggleLab(lab)}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium border transition-colors ${
                    checked
                      ? "bg-forest text-white border-forest"
                      : "bg-ivory/60 text-stone border-border hover:border-champagne"
                  }`}
                >
                  {lab}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3 (CONDITIONAL): LOT-SPECIFIC INFORMATION */}
      {isLotCategory && (
        <section className="rounded-xl border border-champagne/60 bg-ivory/60 p-6 shadow-subtle space-y-5">
          <div className="border-b border-champagne/30 pb-3 flex items-center gap-2">
            <Layers className="h-5 w-5 text-champagne" />
            <div>
              <h3 className="font-serif text-lg font-medium text-forest-deep">
                3. Lot-Specific Information
              </h3>
              <p className="text-xs text-stone mt-0.5">
                Shown strictly for Gemstone Lots: parcel identification, variety, total lot weight, per-stone range, and sorting notes.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="lot-id" className="block text-xs font-semibold uppercase tracking-wider text-stone">
                Lot ID
              </label>
              <input
                id="lot-id"
                type="text"
                value={formState.lotId}
                onChange={(e) => updateField("lotId", e.target.value)}
                placeholder="e.g. LOT-BKK-2026-08"
                className="mt-1.5 block w-full rounded-lg border border-border bg-white px-3.5 py-2 text-xs font-mono text-ink focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="lot-variety" className="block text-xs font-semibold uppercase tracking-wider text-stone">
                Lot Gemstone Variety
              </label>
              <input
                id="lot-variety"
                type="text"
                value={formState.variety}
                onChange={(e) => updateField("variety", e.target.value)}
                placeholder="e.g. Unheated Pink Tourmaline"
                className="mt-1.5 block w-full rounded-lg border border-border bg-white px-3.5 py-2 text-xs text-ink focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="lot-stone-count" className="block text-xs font-semibold uppercase tracking-wider text-stone">
                Number of Stones
              </label>
              <input
                id="lot-stone-count"
                type="number"
                min="1"
                step="1"
                value={formState.stoneCount}
                onChange={(e) => updateField("stoneCount", e.target.value)}
                placeholder="e.g. 24"
                className="mt-1.5 block w-full rounded-lg border border-border bg-white px-3.5 py-2 text-xs text-ink focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="lot-total-weight" className="block text-xs font-semibold uppercase tracking-wider text-stone">
                Total Lot Weight
              </label>
              <div className="mt-1.5 flex gap-1.5">
                <input
                  id="lot-total-weight"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formState.lotWeight}
                  onChange={(e) => updateField("lotWeight", e.target.value)}
                  placeholder="e.g. 42.50"
                  className="block w-full rounded-lg border border-border bg-white px-3 py-2 text-xs text-ink focus:border-forest focus:outline-none"
                />
                <select
                  aria-label="Lot weight unit"
                  value={formState.weightUnit}
                  onChange={(e) => updateField("weightUnit", e.target.value as WeightUnit)}
                  className="w-20 shrink-0 rounded-lg border border-border bg-white px-2 py-2 text-xs text-ink focus:border-forest focus:outline-none"
                >
                  {WEIGHT_UNIT_OPTIONS.map((u) => (
                    <option key={u.value} value={u.value}>
                      {u.value}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="lot-indiv-range" className="block text-xs font-semibold uppercase tracking-wider text-stone">
                Individual Weight Range
              </label>
              <input
                id="lot-indiv-range"
                type="text"
                value={formState.individualWeightRange}
                onChange={(e) => updateField("individualWeightRange", e.target.value)}
                placeholder="e.g. 1.20 – 3.40 ct per stone"
                className="mt-1.5 block w-full rounded-lg border border-border bg-white px-3.5 py-2 text-xs text-ink focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="lot-color-range" className="block text-xs font-semibold uppercase tracking-wider text-stone">
                Colour Range
              </label>
              <input
                id="lot-color-range"
                type="text"
                value={formState.colorRange}
                onChange={(e) => updateField("colorRange", e.target.value)}
                placeholder="e.g. Medium Pink to Vivid Rubellite"
                className="mt-1.5 block w-full rounded-lg border border-border bg-white px-3.5 py-2 text-xs text-ink focus:border-forest focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="lot-description" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Lot Description &amp; Calibration Notes
            </label>
            <textarea
              id="lot-description"
              rows={3}
              value={formState.lotDescription}
              onChange={(e) => updateField("lotDescription", e.target.value)}
              placeholder="Describe consistency across the parcel, sieve matching, yield notes, or suite pairing..."
              className="mt-1.5 block w-full rounded-lg border border-border bg-white p-3 text-xs text-ink focus:border-forest focus:outline-none"
            />
          </div>
        </section>
      )}

      {/* SECTION 4: IMAGES / LOT PHOTOGRAPHS */}
      <section className="rounded-xl border border-border bg-white p-6 shadow-subtle space-y-5">
        <div className="border-b border-border pb-3">
          <h3 className="font-serif text-lg font-medium text-forest-deep">
            {isLotCategory ? "4. Lot Photographs" : "3. Product Images"}
          </h3>
          <p className="text-xs text-stone mt-0.5">
            Upload real photographs, choose the cover image, set display order, and add descriptive alt text.
          </p>
        </div>

        <GemstoneImageUploader
          images={images}
          onChange={setImages}
          productNameHint={formState.name}
          folderHint={formState.referenceCode || "catalog"}
          isLotCategory={isLotCategory}
          errorMessage={fieldErrors.images}
        />
      </section>

      {/* SECTION 5: COMMERCIAL INFORMATION & PUBLICATION STATUS */}
      <section className="rounded-xl border border-border bg-white p-6 shadow-subtle space-y-5">
        <div className="border-b border-border pb-3">
          <h3 className="font-serif text-lg font-medium text-forest-deep">
            {isLotCategory ? "5. Commercial & Publication Controls" : "4. Commercial & Publication Controls"}
          </h3>
          <p className="text-xs text-stone mt-0.5">
            Configure inventory availability, optional wholesale pricing, enquiry behavior, and live publication state.
          </p>
        </div>

        {/* Explicit Pricing Mode Selector */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold uppercase tracking-wider text-stone">
            Pricing Mode *
          </span>
          <div className="grid gap-3 sm:grid-cols-2">
            {PRICING_MODE_OPTIONS.map((opt) => {
              const selected = formState.pricingMode === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors ${
                    selected
                      ? "border-forest bg-forest/5 ring-1 ring-forest/20"
                      : "border-border bg-ivory/40 hover:border-champagne"
                  }`}
                >
                  <input
                    type="radio"
                    name="pricingMode"
                    value={opt.value}
                    checked={selected}
                    onChange={() => updateField("pricingMode", opt.value)}
                    className="mt-0.5 h-4 w-4 text-forest focus:ring-forest"
                  />
                  <div>
                    <span className="block text-xs font-bold text-forest-deep">{opt.label}</span>
                    <span className="block text-[11px] text-stone mt-0.5 leading-snug">
                      {opt.description}
                    </span>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="comm-availability" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Inventory Availability *
            </label>
            <select
              id="comm-availability"
              value={formState.availabilityStatus}
              onChange={(e) =>
                updateField("availabilityStatus", e.target.value as "available" | "unavailable")
              }
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3 py-2 text-xs font-medium text-ink focus:border-forest focus:bg-white focus:outline-none"
            >
              {AVAILABILITY_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="comm-pub-status" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Publication Status
            </label>
            <select
              id="comm-pub-status"
              value={formState.publicationStatus}
              onChange={(e) =>
                updateField("publicationStatus", e.target.value as PublicationStatus)
              }
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3 py-2 text-xs font-medium text-ink focus:border-forest focus:bg-white focus:outline-none"
            >
              {PUBLICATION_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="comm-price" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              {formState.pricingMode === "public_price" ? "Public Price *" : "Price (Hidden / Reference Only)"}
            </label>
            <div className="mt-1.5 flex gap-1.5">
              <select
                aria-label="Currency"
                value={formState.priceCurrency}
                onChange={(e) => updateField("priceCurrency", e.target.value as CurrencyCode)}
                className="w-24 shrink-0 rounded-lg border border-border bg-ivory/50 px-2 py-2 text-xs font-semibold text-ink focus:border-forest focus:bg-white focus:outline-none"
              >
                {CURRENCY_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.value}
                  </option>
                ))}
              </select>
              <input
                id="comm-price"
                type="number"
                step="0.01"
                min="0"
                value={formState.priceAmount}
                onChange={(e) => updateField("priceAmount", e.target.value)}
                placeholder={formState.pricingMode === "public_price" ? "Enter amount" : "Hidden publicly"}
                className="block w-full rounded-lg border border-border bg-ivory/50 px-3 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
              />
            </div>
            {fieldErrors.priceAmount && (
              <p className="mt-1 text-[11px] text-red-700">{fieldErrors.priceAmount}</p>
            )}
          </div>

          <div>
            <label htmlFor="comm-moq" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Minimum Order Quantity (MOQ)
            </label>
            <input
              id="comm-moq"
              type="text"
              value={formState.moq}
              onChange={(e) => updateField("moq", e.target.value)}
              placeholder={isLotCategory ? "e.g. Full lot or 500g split" : "e.g. Single stone"}
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3.5 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-border/60">
          <span className="text-[11px] text-stone">
            {formState.pricingMode === "enquiry_for_price"
              ? "Enquiry-for-Price active: numeric price is never included in public API responses, HTML, or metadata."
              : "Public Price active: entered price and currency are displayed publicly on product pages."}
          </span>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={formState.isFeatured}
              onChange={(e) => updateField("isFeatured", e.target.checked)}
              className="h-4 w-4 rounded border-border text-forest focus:ring-forest"
            />
            <span>Featured on Homepage</span>
          </label>
        </div>
      </section>

      {/* SECTION: SEO & GOOGLE SEARCH PREVIEW */}
      <section className="rounded-xl border border-border bg-white p-6 shadow-subtle space-y-5">
        <div className="border-b border-border pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="font-serif text-lg font-medium text-forest-deep">
              SEO &amp; Search Engine Optimization
            </h3>
            <p className="text-xs text-stone mt-0.5">
              Customize Google title, meta description, page H1, and social sharing image. Leave blank to auto-generate clean defaults from verified product attributes.
            </p>
          </div>
          <span className="text-[11px] font-mono text-forest">
            /gemstones/{formState.slug || "product-slug"}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="seo-title" className="block text-xs font-semibold uppercase tracking-wider text-stone">
                Custom SEO Title
              </label>
              <span
                className={`text-[10px] font-mono ${
                  resolveGemstoneSeoTitle({
                    name: formState.name,
                    variety: formState.variety,
                    species: formState.species,
                    seoTitle: formState.seoTitle,
                  }).length > 65
                    ? "text-amber-700 font-semibold"
                    : "text-stone"
                }`}
              >
                {
                  resolveGemstoneSeoTitle({
                    name: formState.name,
                    variety: formState.variety,
                    species: formState.species,
                    seoTitle: formState.seoTitle,
                  }).length
                }
                /65
              </span>
            </div>
            <input
              id="seo-title"
              type="text"
              maxLength={120}
              value={formState.seoTitle}
              onChange={(e) => updateField("seoTitle", e.target.value)}
              placeholder={`${formState.name || "Product Name"} | ${formState.variety || "Natural Gemstone"}`}
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3.5 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="seo-h1" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Product Page H1 Headline (Optional Override)
            </label>
            <input
              id="seo-h1"
              type="text"
              maxLength={180}
              value={formState.seoH1}
              onChange={(e) => updateField("seoH1", e.target.value)}
              placeholder={formState.name || "Defaults to Product Name"}
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3.5 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="seo-meta-desc" className="block text-xs font-semibold uppercase tracking-wider text-stone">
                Custom Meta Description
              </label>
              <span
                className={`text-[10px] font-mono ${
                  (formState.metaDescription || formState.shortDescription).trim().length > 160
                    ? "text-amber-700 font-semibold"
                    : "text-stone"
                }`}
              >
                {
                  resolveGemstoneSeoDescription({
                    name: formState.name,
                    lotReference: formState.referenceCode,
                    catalogCategory: isLotCategoryId(formState.categoryId)
                      ? "gemstone-lots"
                      : "faceted-single-stones",
                    metaDescription: formState.metaDescription,
                    shortDescription: formState.shortDescription,
                    fullOverview: formState.description,
                  }).length
                }
                /160
              </span>
            </div>
            <textarea
              id="seo-meta-desc"
              rows={2}
              maxLength={320}
              value={formState.metaDescription}
              onChange={(e) => updateField("metaDescription", e.target.value)}
              placeholder="Concise B2B summary describing variety, cut/form, weight, origin, and Bangkok lab memo availability..."
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 p-3 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="seo-social-image" className="block text-xs font-semibold uppercase tracking-wider text-stone">
              Social Sharing Image (og:image)
            </label>
            <select
              id="seo-social-image"
              value={formState.socialImagePath}
              onChange={(e) => updateField("socialImagePath", e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            >
              <option value="">Auto — Use Primary Cover Image</option>
              {images.map((img, idx) => (
                <option key={`${img.storagePath}-${idx}`} value={img.storagePath}>
                  #{idx + 1}: {img.viewType} — {img.altText.slice(0, 45)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Live Search Snippet Preview */}
        <div className="rounded-xl border border-border/80 bg-ivory/40 p-4 space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-stone">
            Live Google Search Snippet Preview
          </span>
          <p className="text-[11px] font-mono text-emerald-800 truncate">
            https://libragems1.com/gemstones/{formState.slug || "product-slug"}
          </p>
          <p className="text-sm font-semibold text-[#1a0dab] truncate">
            {formatGemstoneSerpTitle(
              resolveGemstoneSeoTitle({
                name: formState.name,
                variety: formState.variety,
                species: formState.species,
                seoTitle: formState.seoTitle,
              })
            )}
          </p>
          <p className="text-xs text-stone line-clamp-2">
            {resolveGemstoneSeoDescription({
              name: formState.name,
              lotReference: formState.referenceCode,
              catalogCategory: isLotCategoryId(formState.categoryId)
                ? "gemstone-lots"
                : "faceted-single-stones",
              metaDescription: formState.metaDescription,
              shortDescription: formState.shortDescription,
              fullOverview: formState.description,
            })}
          </p>
        </div>
      </section>

      {/* SECTION 6 (COLLAPSIBLE): PRIVATE SUPPLIER DETAILS */}
      <section className="rounded-xl border border-border bg-white p-6 shadow-subtle space-y-4">
        <button
          type="button"
          onClick={() => setShowPrivateSection(!showPrivateSection)}
          className="flex w-full items-center justify-between text-left"
        >
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-champagne" />
            <div>
              <h3 className="font-serif text-base font-medium text-forest-deep">
                Private Supplier &amp; Cost Notes (Internal Only)
              </h3>
              <p className="text-[11px] text-stone">
                Protected by admin-only RLS. Never exposed on the public website or preview.
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-forest">
            {showPrivateSection ? "Hide" : "Expand"}
          </span>
        </button>

        {showPrivateSection && (
          <div className="grid gap-4 sm:grid-cols-2 pt-3 border-t border-border">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone">
                Supplier Name / Broker
              </label>
              <input
                type="text"
                value={formState.supplierName}
                onChange={(e) => updateField("supplierName", e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3.5 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone">
                Supplier Contact / Parcel Ref
              </label>
              <input
                type="text"
                value={formState.supplierContact}
                onChange={(e) => updateField("supplierContact", e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 px-3.5 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone">
                Acquisition / Cost Basis Notes
              </label>
              <textarea
                rows={2}
                value={formState.costNotes}
                onChange={(e) => updateField("costNotes", e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 p-3 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone">
                Internal Trading Desk Notes
              </label>
              <textarea
                rows={2}
                value={formState.internalNotes}
                onChange={(e) => updateField("internalNotes", e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-border bg-ivory/50 p-3 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        )}
      </section>

      {/* Bottom Sticky / Footer Actions + Danger Zone */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-border pt-6">
        {isEditing && canDelete ? (
          <button
            type="button"
            onClick={() => setDeleteConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete Product</span>
          </button>
        ) : (
          <span className="text-xs text-stone">
            Tip: Save a Draft anytime, verify layout with Preview Product, then click Publish Live.
          </span>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-forest-deep hover:border-champagne"
          >
            <Eye className="h-4 w-4 text-champagne" />
            <span>Preview Product</span>
          </button>

          <button
            type="button"
            disabled={Boolean(submittingAction)}
            onClick={() => submitProduct("draft")}
            className="inline-flex items-center gap-1.5 rounded-full border border-forest/30 bg-ivory px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-forest-deep hover:border-forest disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>Save Draft</span>
          </button>

          <button
            type="button"
            disabled={Boolean(submittingAction)}
            onClick={() => submitProduct("published")}
            className="inline-flex items-center gap-1.5 rounded-full bg-forest px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white shadow-sm hover:bg-forest-deep disabled:opacity-50"
          >
            <Globe className="h-4 w-4" />
            <span>
              {formState.publicationStatus === "published" ? "Update Published" : "Publish Live"}
            </span>
          </button>
        </div>
      </div>

      {/* FULL-SCREEN LIVE PRODUCT PREVIEW MODAL */}
      {previewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Live Product Presentation Preview"
          className="fixed inset-0 z-50 flex flex-col bg-ivory overflow-y-auto"
        >
          <div className="sticky top-0 z-50 flex items-center justify-between border-b border-border bg-white px-4 sm:px-8 py-3 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-forest px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                Public Storefront Preview
              </span>
              <span className="text-xs font-medium text-ink truncate max-w-xs sm:max-w-md">
                {formState.name || "Untitled Gemstone"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-ivory px-4 py-1.5 text-xs font-semibold text-forest-deep hover:border-forest"
              >
                <X className="h-4 w-4" />
                <span>Close Preview</span>
              </button>
            </div>
          </div>

          <GemstoneDetailView product={buildLivePreviewProduct()} previewMode={true} />
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm deletion"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-white p-6 shadow-2xl space-y-4">
            <h4 className="font-serif text-lg font-medium text-ink">Delete Gemstone Product?</h4>
            <p className="text-xs text-stone leading-relaxed">
              This will permanently remove <strong>{formState.name}</strong> ({formState.referenceCode}) and delete its uploaded photos from storage.
            </p>
            <div className="flex justify-end gap-3 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(false)}
                className="rounded-full border border-border px-4 py-2 text-xs font-semibold text-stone"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submittingAction === "delete"}
                onClick={handleDelete}
                className="rounded-full bg-red-600 px-5 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {submittingAction === "delete" ? "Deleting..." : "Delete Permanently"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
