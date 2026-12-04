import type { GemstoneProduct } from "@/types/gemstone";

export interface CatalogCategoryDefinition {
  id: string;
  slug: string;
  name: string;
  badge: string;
  shortDescription: string;
  fullDescription: string;
  heroImage: string;
  displayOrder: number;
  tradeScope: string;
}

export const CATALOG_CATEGORIES: CatalogCategoryDefinition[] = [
  {
    id: "cat-faceted-single-stones",
    slug: "faceted-single-stones",
    name: "Faceted Single Stones",
    badge: "Individual Viewing & Memo",
    shortDescription:
      "Explore individually selected faceted gemstones, presented with attention to their colour, cut, clarity and distinctive natural character.",
    fullDescription:
      "Our Faceted Single Stones collection represents individually selected natural colored gemstones curated for high-jewelry commissions, bespoke atelier creations, and connoisseur acquisition. Each gemstone is catalogued with precision cut parameters, pleochroism, color saturation, and accredited Bangkok laboratory memo verification.",
    heroImage: "/images/gemstones/category-faceted-single-stones.jpg",
    displayOrder: 1,
    tradeScope: "Individual stones • Private viewing • Memo on request",
  },
  {
    id: "cat-gemstone-lots",
    slug: "gemstone-lots",
    name: "Gemstone Lots",
    badge: "Wholesale Parcels & Suites",
    shortDescription:
      "Discover curated gemstone lots for wholesale buyers, traders and jewellery businesses, with product details available for each listed collection.",
    fullDescription:
      "Our Gemstone Lots category provides international dealers, jewelry manufacturers, and lapidary ateliers with commercial parcels, curated matched suites, and mineral rough lots directly from Bangkok's historic trading district. Every offering includes verified parcel weights, sieve calibrations, and strict CIBJO treatment disclosures.",
    heroImage: "/images/gemstones/category-gemstone-lots.jpg",
    displayOrder: 2,
    tradeScope: "Wholesale parcels • Commercial lots • Minimum order quantities",
  },
];

export function getCategoryBySlug(slug: string): CatalogCategoryDefinition | undefined {
  return CATALOG_CATEGORIES.find((c) => c.slug === slug);
}

export function getAllCategories(): CatalogCategoryDefinition[] {
  return CATALOG_CATEGORIES;
}

export interface MaterialCategoryHub {
  slug: "rough" | "cut" | "mineral" | "beads";
  name: string;
  seoTitle: string;
  metaDescription: string;
  eyebrow: string;
  heroHeading: string;
  leadDescription: string;
  tradeGuidance: string;
  evaluationCriteria: string[];
  heroImage: string;
  heroAlt: string;
  primaryParentLink: { label: string; href: string };
  relatedInsightSlugs: Array<{ label: string; href: string }>;
}

export const MATERIAL_CATEGORY_HUBS: MaterialCategoryHub[] = [
  {
    slug: "rough",
    name: "Rough Gemstones",
    seoTitle: "Rough Gemstones Supplier | Commercial Alluvial & Crystalline Parcels",
    metaDescription:
      "Wholesale rough gemstones supplier in Bangkok. Commercial alluvial hessonite garnet pebbles, crystal rough parcels, and lapidary cutting stock with CIBJO disclosures.",
    eyebrow: "Lapidary & Cutting Factory Stock",
    heroHeading: "Rough Gemstones for Commercial Cutting",
    leadDescription:
      "Direct B2B supply of water-worn alluvial rough and crystalline gemstone parcels sorted for lapidary ateliers, cabochon workshops, and wholesale cutters.",
    tradeGuidance:
      "Our Bangkok desk grades commercial rough parcels under standardized 5500K daylight by sieve size distribution, internal fracture planes, pleochroic orientation, and conservative expected yield before dispatch.",
    evaluationCriteria: [
      "Sieve size distribution and stone-count consistency verified before export",
      "Honest cleavage, rind, and internal inclusion assessment with zero fabricated yields",
      "Documented CIBJO treatment codes (N, E, or T) attached to every parcel",
      "Custom parcel splits and live daylight video inspections via our Bang Rak trading desk",
    ],
    heroImage: "/images/gemstones/hessonite-parcel-overview.jpg",
    heroAlt: "Alluvial rough hessonite garnet parcel arranged for commercial lapidary grading",
    primaryParentLink: { label: "Browse All Gemstone Lots", href: "/gemstones/gemstone-lots" },
    relatedInsightSlugs: [
      { label: "Evaluating Alluvial Rough Gemstones", href: "/insights/evaluating-rough-alluvial-gemstones" },
      { label: "Rough vs. Faceted Stones for Manufacturing", href: "/insights/rough-vs-faceted-stones-guide" },
      { label: "Wholesale Colored Gemstone Lot Buying Guide", href: "/insights/commercial-lot-buying-guide" },
    ],
  },
  {
    slug: "cut",
    name: "Cut Gemstones",
    seoTitle: "Faceted Gemstones Wholesale | Precision-Cut Colored Stones Bangkok",
    metaDescription:
      "Precision-cut wholesale gemstones from Bangkok: custom-faceted rubellite tourmaline, Ceylon hessonite garnet, and calibrated fine colored stones with lab memos.",
    eyebrow: "Precision Optical Lapidary Offerings",
    heroHeading: "Cut & Faceted Gemstones",
    leadDescription:
      "Custom mixed-cut and calibrated precision-faceted colored stones curated for jewelers, bespoke commissions, and fine trade collectors.",
    tradeGuidance:
      "Faceted gemstones offered at Libra Gems are cut with balanced crown angles, step pavilions, and clean polish to minimize optical windowing while maximizing authentic body color under natural illumination.",
    evaluationCriteria: [
      "Optical symmetry, table reflections, and light return inspected under 5500K lighting",
      "Independent Bangkok laboratory identification memos (GIT, AIGS, Lotus) available",
      "Available both as individually graded single stones and color-matched jewelry suites",
      "Transparent geographic origin notes stating verified lab status vs trade provenance",
    ],
    heroImage: "/images/gemstones/rubellite-single-faceted-master.jpg",
    heroAlt: "Precision-faceted rubellite tourmaline displaying vivid purplish-red optical brilliance",
    primaryParentLink: { label: "Explore Faceted Single Stones", href: "/gemstones/faceted-single-stones" },
    relatedInsightSlugs: [
      { label: "Rough vs. Faceted Stones for Manufacturing", href: "/insights/rough-vs-faceted-stones-guide" },
      { label: "Gemstone Origin & Provenance Guide", href: "/insights/gemstone-origin-and-provenance" },
      { label: "Navigating Bangkok Lab Memos & Certificates", href: "/insights/gemological-certification-guide" },
    ],
  },
  {
    slug: "mineral",
    name: "Mineral Specimens",
    seoTitle: "Mineral Specimens Supplier | Natural Matrix & Lapidary Rough Lots",
    metaDescription:
      "Bangkok supplier of commercial mineral specimens, stabilized natural matrix turquoise slabs, and crystalline rough for lapidary fabrication and collectors.",
    eyebrow: "Matrix Minerals & Display Stock",
    heroHeading: "Natural Mineral Specimens & Matrix Slabs",
    leadDescription:
      "Selected crystalline mineral formations, spiderweb matrix turquoise nodules, and pre-sawn lapidary slabs sourced and graded in Bangkok.",
    tradeGuidance:
      "Whether supplying commercial turquoise slabs for silver and bespoke designer jewelry or crystalline pegmatite formations for collectors, we explicitly disclose polymer stabilization and structural stabilization treatments.",
    evaluationCriteria: [
      "Full disclosure of any stabilization (Code T) or natural untreated mineral status (Code N)",
      "Pre-sawn slab thickness uniformity checked for cabochon and inlay fabrication",
      "Direct wholesale weight tiers suitable for craft workshops and distributors",
      "Standardized visual documentation across raw exterior and sawed cross-sections",
    ],
    heroImage: "/images/gemstones/turquoise-matrix.jpg",
    heroAlt: "Sawed natural matrix turquoise mineral slab showing spiderweb limonite patterns",
    primaryParentLink: { label: "Explore Wholesale Lots & Slabs", href: "/gemstones/gemstone-lots" },
    relatedInsightSlugs: [
      { label: "Evaluating Natural vs Imitation Turquoise", href: "/insights/evaluating-natural-vs-imitation-turquoise" },
      { label: "Understanding CIBJO Treatment Disclosure", href: "/insights/understanding-gemstone-treatments" },
      { label: "What Buyers Should Request from Suppliers", href: "/insights/what-buyers-should-request-from-supplier" },
    ],
  },
  {
    slug: "beads",
    name: "Stone Beads & Calibrated Material",
    seoTitle: "Calibrated Stone Beads Wholesale | Gemstone Manufacturing Parcels Bangkok",
    metaDescription:
      "Commercial gemstone beads, smooth rondelles, and calibrated lapidary stock sourced to specification from Libra Gems & Trading Co. in Bangkok.",
    eyebrow: "Calibrated Jewelry Manufacturing Stock",
    heroHeading: "Stone Beads & Calibrated Material",
    leadDescription:
      "Sourced-to-specification calibrated spheres, faceted rondelles, and uniform manufacturing stone lots prepared for high-volume fine and artisan jewelry makers.",
    tradeGuidance:
      "Calibrated bead and rondelle orders are prepared in close coordination with trusted Bangkok drilling and tumble ateliers, starting from verified natural garnet, tourmaline, and stabilized turquoise rough parcels.",
    evaluationCriteria: [
      "Uniform millimeter calibration and drill-hole alignment checked prior to dispatch",
      "Transparent species identification distinguishing authentic stones from dyed synthetics",
      "Custom order preparation available from active commercial rough parcels",
      "Dedicated trade desk quotes for recurring production runs and export parcels",
    ],
    heroImage: "/images/gemstones/wholesale-faceted-lot-overview.jpg",
    heroAlt: "Calibrated wholesale gemstone parcel prepared for jewelry manufacturing",
    primaryParentLink: { label: "Browse Rough Stock for Bead Manufacturing", href: "/gemstones/rough" },
    relatedInsightSlugs: [
      { label: "Wholesale Colored Gemstone Lot Buying Guide", href: "/insights/commercial-lot-buying-guide" },
      { label: "What Buyers Should Request from Suppliers", href: "/insights/what-buyers-should-request-from-supplier" },
      { label: "Evaluating Alluvial Rough Gemstones", href: "/insights/evaluating-rough-alluvial-gemstones" },
    ],
  },
];

export function getMaterialCategoryHubBySlug(slug: string): MaterialCategoryHub | undefined {
  return MATERIAL_CATEGORY_HUBS.find((c) => c.slug === slug);
}

/**
 * Returns sibling material category hubs for clean internal cross-linking.
 */
export function getRelatedMaterialCategoryHubs(
  slug: MaterialCategoryHub["slug"]
): MaterialCategoryHub[] {
  return MATERIAL_CATEGORY_HUBS.filter((hub) => hub.slug !== slug);
}

/**
 * Matches a gemstone product to one of the four commercial material category hubs
 * based on category classification, catalog section, and physical form.
 */
export function matchesMaterialCategory(
  product: GemstoneProduct,
  slug: MaterialCategoryHub["slug"]
): boolean {
  if (product.category === slug) return true;
  if (slug === "cut") {
    return (
      product.catalogCategory === "faceted-single-stones" ||
      product.form === "Precision Cut Stone" ||
      product.form === "Faceted Suite Lot"
    );
  }
  if (slug === "rough") {
    return product.form === "Rough Parcel";
  }
  if (slug === "mineral") {
    return product.form === "Mineral / Rough";
  }
  if (slug === "beads") {
    return product.form === "Calibrated Beads";
  }
  return false;
}

