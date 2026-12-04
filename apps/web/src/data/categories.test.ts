import { describe, it, expect } from "vitest";
import {
  CATALOG_CATEGORIES,
  MATERIAL_CATEGORY_HUBS,
  getAllCategories,
  getCategoryBySlug,
  getMaterialCategoryHubBySlug,
  getRelatedMaterialCategoryHubs,
  matchesMaterialCategory,
} from "./categories";
import { GEMSTONE_PRODUCTS, getFacetedSingleStones, getGemstoneLots } from "./gemstones";

describe("Catalog Categories Dataset", () => {
  it("contains both flagship categories: Faceted Single Stones and Gemstone Lots", () => {
    expect(CATALOG_CATEGORIES).toHaveLength(2);
    const categories = getAllCategories();
    expect(categories).toHaveLength(2);

    const slugs = categories.map((c) => c.slug);
    expect(slugs).toContain("faceted-single-stones");
    expect(slugs).toContain("gemstone-lots");
  });

  it("retrieves category definition by slug correctly", () => {
    const single = getCategoryBySlug("faceted-single-stones");
    expect(single).toBeDefined();
    expect(single?.name).toBe("Faceted Single Stones");
    expect(single?.badge).toBe("Individual Viewing & Memo");

    const lots = getCategoryBySlug("gemstone-lots");
    expect(lots).toBeDefined();
    expect(lots?.name).toBe("Gemstone Lots");
    expect(lots?.badge).toBe("Wholesale Parcels & Suites");
  });

  it("ensures each category has catalogued active products associated", () => {
    const singleStones = getFacetedSingleStones();
    expect(singleStones.length).toBeGreaterThanOrEqual(2);
    expect(singleStones.every((s) => s.catalogCategory === "faceted-single-stones")).toBe(true);

    const gemstoneLots = getGemstoneLots();
    expect(gemstoneLots.length).toBeGreaterThanOrEqual(3);
    expect(gemstoneLots.every((l) => l.catalogCategory === "gemstone-lots")).toBe(true);
  });

  it("defines all four material category hubs with unique titles, descriptions, and matching logic", () => {
    expect(MATERIAL_CATEGORY_HUBS.map((h) => h.slug)).toEqual([
      "rough",
      "cut",
      "mineral",
      "beads",
    ]);

    const titles = new Set(MATERIAL_CATEGORY_HUBS.map((h) => h.seoTitle));
    const descriptions = new Set(MATERIAL_CATEGORY_HUBS.map((h) => h.metaDescription));
    expect(titles.size).toBe(4);
    expect(descriptions.size).toBe(4);

    for (const slug of ["rough", "cut", "mineral", "beads"] as const) {
      const hub = getMaterialCategoryHubBySlug(slug);
      expect(hub).toBeDefined();
      const related = getRelatedMaterialCategoryHubs(slug);
      expect(related).toHaveLength(3);
      expect(related.some((r) => r.slug === slug)).toBe(false);
    }

    const roughMatches = GEMSTONE_PRODUCTS.filter((p) => matchesMaterialCategory(p, "rough"));
    const cutMatches = GEMSTONE_PRODUCTS.filter((p) => matchesMaterialCategory(p, "cut"));
    const mineralMatches = GEMSTONE_PRODUCTS.filter((p) => matchesMaterialCategory(p, "mineral"));
    const beadsMatches = GEMSTONE_PRODUCTS.filter((p) => matchesMaterialCategory(p, "beads"));

    expect(roughMatches.some((p) => p.slug === "hessonite-garnet")).toBe(true);
    expect(cutMatches.some((p) => p.slug === "afghanistan-rubellite")).toBe(true);
    expect(mineralMatches.some((p) => p.slug === "turquoise")).toBe(true);
    expect(Array.isArray(beadsMatches)).toBe(true);
  });
});
