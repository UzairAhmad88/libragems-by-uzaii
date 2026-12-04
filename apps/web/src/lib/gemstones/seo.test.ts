import { describe, it, expect, vi, beforeEach } from "vitest";
import { GemstoneProduct } from "@/types/gemstone";
import { CATEGORY_IDS } from "./constants";
import { gemstoneUpsertSchema } from "./validation";
import {
  buildGemstoneProductMetadata,
  formatGemstoneSerpTitle,
  resolveGemstoneSeoDescription,
  resolveGemstoneSeoTitle,
} from "./seo-metadata";

const mockGetPublishedGemstoneBySlug = vi.fn();

vi.mock("@/lib/gemstones/repository", () => ({
  getPublishedGemstoneBySlug: (...args: unknown[]) => mockGetPublishedGemstoneBySlug(...args),
}));

import { generatePublishedGemstonePageMetadata } from "./seo";

function makeBaseProduct(overrides: Partial<GemstoneProduct> = {}): GemstoneProduct {
  return {
    id: "prod-1",
    slug: "ceylon-hessonite-sample",
    lotReference: "LG-FS-901",
    name: "Ceylon Hessonite Garnet",
    tradeTitle: "Ceylon Cushion Hessonite Garnet",
    subtitle: "Warm honey-amber faceted single stone",
    category: "cut",
    catalogCategory: "faceted-single-stones",
    form: "Precision Cut Stone",
    publicationStatus: "published",
    availabilityStatus: "available",
    species: "Grossular Garnet",
    variety: "Hessonite Garnet",
    chemicalFormula: "Ca3Al2(SiO4)3",
    crystalSystem: "Isometric",
    hardness: "7.0 – 7.5 Mohs",
    specificGravity: "3.61",
    refractiveIndex: "1.734 – 1.744",
    lotWeight: "4.82 ct",
    dimensionsOrSieve: "10.2 x 8.4 mm",
    colorTone: "Rich amber-cinnamon",
    clarityDescription: "Eye-clean",
    moq: "Single stone",
    origin: {
      country: "Sri Lanka",
      status: "verified",
      disclosureNote: "Declared commercial source",
    },
    treatment: {
      status: "natural_untreated",
      cibjoCode: "N",
      name: "Unheated / No Enhancements Detected",
      disclosure: "CIBJO Code N",
    },
    certification: {
      status: "available_on_request",
      availableLabs: ["GIT Bangkok", "AIGS Bangkok"],
      note: "Independent memo available upon request",
    },
    shortDescription:
      "Precision cushion-cut Ceylon hessonite garnet graded in Bangkok with CIBJO Code N disclosure.",
    fullOverview:
      "Commercial single stone graded in Bangkok with natural unheated cinnamon-amber saturation.",
    geologicalContext: "Metamorphic alluvial deposit.",
    lapidaryCharacteristics: "Balanced pavilion and crisp table polish.",
    commercialApplications: ["Bespoke rings", "Dealer trade inventory"],
    images: [
      {
        src: "/images/gemstones/hessonite-overview.jpg",
        alt: "Ceylon Hessonite overview",
        caption: "Ceylon Hessonite Garnet",
        view: "overview",
      },
    ],
    faqs: [],
    ...overrides,
  };
}

describe("Gemstone Dynamic Product SEO", () => {
  beforeEach(() => {
    mockGetPublishedGemstoneBySlug.mockReset();
  });

  it("builds custom SEO metadata with brand deduplication, social image resolution, and canonical URL", () => {
    const product = makeBaseProduct({
      seoTitle: "Ceylon Hessonite Single Stone 4.82 ct | Libra Gems & Trading Co.",
      metaDescription:
        "Wholesale 4.82 ct unheated Ceylon hessonite garnet ready at our Bangkok B2B desk with GIT memo option.",
      seoH1: "4.82 ct Ceylon Hessonite Garnet — Wholesale Single Stone",
      socialImagePath: "/images/gemstones/hessonite-social.jpg",
    });

    const meta = buildGemstoneProductMetadata(product);

    expect(meta.title).toBe("Ceylon Hessonite Single Stone 4.82 ct");
    expect(meta.description).toBe(
      "Wholesale 4.82 ct unheated Ceylon hessonite garnet ready at our Bangkok B2B desk with GIT memo option."
    );
    expect(meta.alternates?.canonical).toBe(
      "https://libragems1.com/gemstones/ceylon-hessonite-sample"
    );
    expect(meta.openGraph?.url).toBe(
      "https://libragems1.com/gemstones/ceylon-hessonite-sample"
    );
    expect(meta.openGraph?.images).toEqual([
      expect.objectContaining({
        url: "https://libragems1.com/images/gemstones/hessonite-social.jpg",
        width: 1200,
        height: 630,
      }),
    ]);
    expect(meta.twitter?.images).toEqual([
      "https://libragems1.com/images/gemstones/hessonite-social.jpg",
    ]);
    expect(
      formatGemstoneSerpTitle(resolveGemstoneSeoTitle(product))
    ).toBe("Ceylon Hessonite Single Stone 4.82 ct | Libra Gems & Trading Co.");
  });

  it("computes sensible fallback metadata when custom SEO fields are blank or missing", () => {
    const productNoOverrides = makeBaseProduct({
      seoTitle: undefined,
      metaDescription: "",
      seoH1: undefined,
      socialImagePath: undefined,
    });

    const meta = buildGemstoneProductMetadata(productNoOverrides);
    expect(meta.title).toBe("Ceylon Hessonite Garnet | Hessonite Garnet");
    expect(meta.description).toBe(
      "Precision cushion-cut Ceylon hessonite garnet graded in Bangkok with CIBJO Code N disclosure."
    );
    expect(meta.openGraph?.images).toEqual([
      expect.objectContaining({
        url: "https://libragems1.com/images/gemstones/hessonite-overview.jpg",
      }),
    ]);

    // Missing shortDescription, fullOverview, and images falls back cleanly to factual B2B summary & default OG image
    const minimalProduct = makeBaseProduct({
      name: "Very Long Natural Rubellite Tourmaline Wholesale Faceted Parcel Reference",
      catalogCategory: "gemstone-lots",
      seoTitle: undefined,
      metaDescription: undefined,
      shortDescription: "",
      fullOverview: "",
      images: [],
    });

    const minimalMeta = buildGemstoneProductMetadata(minimalProduct);
    expect(minimalMeta.title).toBe(
      "Very Long Natural Rubellite Tourmaline Wholesale Faceted Parcel Reference"
    );
    expect(typeof minimalMeta.description).toBe("string");
    expect((minimalMeta.description as string).length).toBeLessThanOrEqual(160);
    expect(minimalMeta.description).toContain("LG-FS-901");
    expect(minimalMeta.description).toContain("Wholesale Gemstone Lot");
    expect(minimalMeta.openGraph?.images).toEqual([
      expect.objectContaining({
        url: "https://libragems1.com/images/gemstones/hero-editorial-inventory.jpg",
      }),
    ]);
  });

  it("truncates overly long descriptions cleanly to <= 160 characters", () => {
    const longDesc =
      "Bangkok direct B2B wholesale lot of calibrated natural faceted gemstones held at Bang Rak with complete CIBJO disclosure and optional GIT or AIGS testing certificates for international trade buyers.";
    const resolved = resolveGemstoneSeoDescription({
      name: "Test Stone",
      metaDescription: longDesc,
    });

    expect(resolved.length).toBeLessThanOrEqual(160);
    expect(resolved.endsWith("...")).toBe(true);
  });

  it("returns noindex metadata when a product is unpublished, draft, archived, or missing", async () => {
    mockGetPublishedGemstoneBySlug.mockResolvedValueOnce(null);

    const meta = await generatePublishedGemstonePageMetadata("unpublished-draft-stone");

    expect(mockGetPublishedGemstoneBySlug).toHaveBeenCalledWith("unpublished-draft-stone");
    expect(meta.title).toBe("Gemstone Unavailable");
    expect(meta.robots).toEqual({ index: false, follow: false });
    expect(meta.alternates?.canonical).toBe(
      "https://libragems1.com/gemstones/unpublished-draft-stone"
    );
  });

  it("validates and normalizes admin SEO fields in gemstoneUpsertSchema", () => {
    const validBase = {
      name: "Burmese Spinel Single Stone",
      slug: "burmese-spinel-single-stone",
      referenceCode: "LG-FS-888",
      categoryId: CATEGORY_IDS.FACETED_SINGLE_STONES,
      seoTitle: "   Burmese Red Spinel 2.10 ct   ",
      metaDescription: "  Unheated red spinel held in Bangkok.  ",
      seoH1: "  ",
      socialImagePath: "  /images/gemstones/spinel.jpg  ",
    };

    const parsed = gemstoneUpsertSchema.safeParse(validBase);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.seoTitle).toBe("Burmese Red Spinel 2.10 ct");
      expect(parsed.data.metaDescription).toBe("Unheated red spinel held in Bangkok.");
      expect(parsed.data.seoH1).toBeNull();
      expect(parsed.data.socialImagePath).toBe("/images/gemstones/spinel.jpg");
    }

    expect(
      gemstoneUpsertSchema.safeParse({ ...validBase, seoTitle: "a".repeat(121) }).success
    ).toBe(false);
    expect(
      gemstoneUpsertSchema.safeParse({ ...validBase, metaDescription: "a".repeat(321) }).success
    ).toBe(false);
    expect(
      gemstoneUpsertSchema.safeParse({ ...validBase, seoH1: "a".repeat(181) }).success
    ).toBe(false);
    expect(
      gemstoneUpsertSchema.safeParse({ ...validBase, socialImagePath: "a".repeat(501) }).success
    ).toBe(false);
  });
});
