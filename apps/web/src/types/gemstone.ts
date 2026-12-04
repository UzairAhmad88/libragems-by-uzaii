export type GemstoneCategory =
  | "rough"
  | "mineral"
  | "cut"
  | "beads"
  | "faceted-single-stones"
  | "gemstone-lots";

export type GemstoneCatalogSection = "faceted-single-stones" | "gemstone-lots" | "rough-minerals";

export type GemstoneForm =
  | "Rough Parcel"
  | "Mineral / Rough"
  | "Precision Cut Stone"
  | "Calibrated Beads"
  | "Faceted Suite Lot";

export type OriginStatus = "verified" | "trade_consensus" | "unverified";

export type TreatmentStatus = "natural_untreated" | "stabilized" | "enhanced" | "unverified";

export type CibjoCode = "N" | "T" | "E";

export type CertificationStatus = "certified" | "pending_verification" | "available_on_request";

export type ProductPublicationStatus = "draft" | "published" | "unpublished";

export type ProductAvailabilityStatus =
  | "available"
  | "unavailable"
  | "in_stock"
  | "reserved"
  | "sold"
  | "archived";

export type ProductPricingMode = "public_price" | "enquiry_for_price";

export interface GemstoneImage {
  id?: string;
  src: string;
  storagePath?: string;
  alt: string;
  caption: string;
  view: "overview" | "macro" | "scale" | "table" | "pavilion" | "facet" | "matrix";
  displayOrder?: number;
  isPrimary?: boolean;
  isPlaceholder?: boolean;
}

export interface GemstoneFAQ {
  question: string;
  answer: string;
}

export interface GemstoneProduct {
  id: string;
  slug: string;
  lotReference: string;
  name: string;
  tradeTitle: string;
  subtitle: string;
  category: GemstoneCategory;
  categoryId?: string;
  catalogCategory?: GemstoneCatalogSection;
  form: GemstoneForm;
  stoneCount?: number;

  // Publication & Inventory status
  publicationStatus?: ProductPublicationStatus;
  availabilityStatus?: ProductAvailabilityStatus;
  isFeatured?: boolean;
  updatedAt?: string;
  createdAt?: string;

  // Gemological identity (empty/undefined when unverified)
  species: string;
  variety: string;
  chemicalFormula: string;
  crystalSystem: string;
  hardness: string;
  specificGravity: string;
  refractiveIndex: string;
  opticalCharacter?: string;

  // Commercial & Physical attributes
  lotWeight: string;
  weightValue?: number | null;
  weightUnit?: "g" | "kg" | "ct" | "pcs";
  dimensionsOrSieve: string;
  cutStyle?: string;
  colorTone: string;
  clarityDescription: string;
  moq: string;

  // Pricing & Trade Controls
  pricingMode?: ProductPricingMode;
  priceAmount?: number | null;
  priceCurrency?: "USD" | "THB" | "EUR" | "GBP";
  isPriceVisible?: boolean;
  enquiryOnly?: boolean;

  // Lot-Specific Metadata (for Gemstone Lots)
  lotId?: string;
  individualWeightRange?: string;
  colorRange?: string;
  lotDescription?: string;

  // Provenance & Disclosures
  origin: {
    country: string;
    region?: string;
    importedFrom?: string;
    status: OriginStatus;
    disclosureNote: string;
  };
  treatment: {
    status: TreatmentStatus;
    cibjoCode: CibjoCode;
    name: string;
    disclosure: string;
  };
  certification: {
    status: CertificationStatus;
    availableLabs: string[];
    memoReference?: string;
    note: string;
  };

  // Editorial & SEO metadata (optional admin overrides; safe computed defaults if omitted)
  shortDescription: string;
  fullOverview: string;
  geologicalContext: string;
  lapidaryCharacteristics: string;
  commercialApplications: string[];
  seoTitle?: string;
  metaDescription?: string;
  seoH1?: string;
  socialImagePath?: string;

  images: GemstoneImage[];
  faqs: GemstoneFAQ[];
}

export type Gemstone = GemstoneProduct;
