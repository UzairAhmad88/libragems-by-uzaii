import { describe, it, expect } from "vitest";
import sitemap from "./sitemap";
import {
  createAdminGemstone,
  deleteAdminGemstone,
  getPublishedGemstones,
  patchAdminGemstoneStatus,
} from "@/lib/gemstones/repository";
import { gemstoneUpsertSchema } from "@/lib/gemstones/validation";
import { CATEGORY_IDS } from "@/lib/gemstones/constants";
import { getAllInsights } from "@/data/insights";

describe("Dynamic XML Sitemap Generator", () => {
  it("generates complete sitemap entries covering all public static, lot, and insight routes", async () => {
    const entries = await sitemap();
    const publishedGemstones = await getPublishedGemstones();
    const publishedInsights = getAllInsights();

    // Verify static routes
    const urls = entries.map((e) => e.url);
    expect(urls).toContain("https://libragems1.com");
    expect(urls).toContain("https://libragems1.com/gemstones");
    expect(urls).toContain("https://libragems1.com/gemstones/faceted-single-stones");
    expect(urls).toContain("https://libragems1.com/gemstones/gemstone-lots");
    expect(urls).toContain("https://libragems1.com/gemstones/rough");
    expect(urls).toContain("https://libragems1.com/gemstones/cut");
    expect(urls).toContain("https://libragems1.com/gemstones/mineral");
    expect(urls).toContain("https://libragems1.com/gemstones/beads");
    expect(urls).toContain("https://libragems1.com/quality-sourcing");
    expect(urls).toContain("https://libragems1.com/insights");
    expect(urls).toContain("https://libragems1.com/about");
    expect(urls).toContain("https://libragems1.com/contact");
    expect(urls).toContain("https://libragems1.com/privacy");
    expect(urls).toContain("https://libragems1.com/terms");

    // Verify each published gemstone slug is indexed
    publishedGemstones.forEach((gem) => {
      expect(urls).toContain(`https://libragems1.com/gemstones/${gem.slug}`);
    });

    // Verify each educational insight article is indexed
    publishedInsights.forEach((article) => {
      expect(urls).toContain(`https://libragems1.com/insights/${article.slug}`);
    });

    // Total should equal 14 static/hub pages + dynamic gemstone count + dynamic insights count
    expect(entries.length).toBe(14 + publishedGemstones.length + publishedInsights.length);
  });

  it("assigns stable, non-volatile modification dates", async () => {
    const entries = await sitemap();

    entries.forEach((entry) => {
      expect(entry.lastModified).toBeInstanceOf(Date);
      expect(isNaN((entry.lastModified as Date).getTime())).toBe(false);
    });

    // Home page should have the stable core release date
    const homeEntry = entries.find((e) => e.url === "https://libragems1.com");
    expect(homeEntry?.lastModified).toEqual(new Date("2026-11-10T00:00:00.000Z"));
  });

  it("never includes private admin or api endpoints in public sitemap", async () => {
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);

    const hasPrivateRoutes = urls.some(
      (url) => url.includes("/admin") || url.includes("/api")
    );
    expect(hasPrivateRoutes).toBe(false);
  });

  it("configures valid change frequencies and normalized priorities", async () => {
    const entries = await sitemap();

    entries.forEach((entry) => {
      expect(entry.priority).toBeGreaterThanOrEqual(0.1);
      expect(entry.priority).toBeLessThanOrEqual(1.0);
      expect(["always", "hourly", "daily", "weekly", "monthly", "yearly", "never"]).toContain(
        entry.changeFrequency
      );
    });
  });

  it("excludes draft and unpublished gemstones from sitemap and includes only published products", async () => {
    const suffix = Date.now().toString(36);
    const createdIds: string[] = [];

    try {
      const draftGem = await createAdminGemstone(
        gemstoneUpsertSchema.parse({
          name: "Draft Hidden Emerald Parcel",
          slug: `draft-hidden-emerald-${suffix}`,
          referenceCode: `LG-DR-${suffix}`.toUpperCase(),
          categoryId: CATEGORY_IDS.GEMSTONE_LOTS,
          form: "rough_parcel",
          publicationStatus: "draft",
          availabilityStatus: "available",
          pricingMode: "enquiry_for_price",
        }),
        "test-admin"
      );
      createdIds.push(draftGem.id);

      const publishedGem = await createAdminGemstone(
        gemstoneUpsertSchema.parse({
          name: "Published Peridot Wholesale Lot",
          slug: `published-peridot-lot-${suffix}`,
          referenceCode: `LG-PB-${suffix}`.toUpperCase(),
          categoryId: CATEGORY_IDS.GEMSTONE_LOTS,
          form: "cut_stone",
          publicationStatus: "published",
          availabilityStatus: "available",
          pricingMode: "enquiry_for_price",
        }),
        "test-admin"
      );
      createdIds.push(publishedGem.id);

      let urls = (await sitemap()).map((e) => e.url);
      expect(urls).not.toContain(
        `https://libragems1.com/gemstones/${draftGem.slug}`
      );
      expect(urls).toContain(
        `https://libragems1.com/gemstones/${publishedGem.slug}`
      );

      // Unpublish the previously published product -> must drop out of sitemap immediately
      await patchAdminGemstoneStatus(
        publishedGem.id,
        { publicationStatus: "unpublished" },
        "test-admin"
      );

      urls = (await sitemap()).map((e) => e.url);
      expect(urls).not.toContain(
        `https://libragems1.com/gemstones/${publishedGem.slug}`
      );
    } finally {
      for (const id of createdIds) {
        await deleteAdminGemstone(id, "test-admin");
      }
    }
  });

  it("includes validated deduplicated canonical image entries only for published products", async () => {
    const entries = await sitemap();
    const publishedGemstones = await getPublishedGemstones();

    for (const gem of publishedGemstones) {
      const entry = entries.find((e) => e.url === `https://libragems1.com/gemstones/${gem.slug}`);
      expect(entry).toBeDefined();
      const images = entry?.images ?? [];
      if (gem.images.some((i) => !i.isPlaceholder && Boolean(i.src))) {
        expect(images.length).toBeGreaterThan(0);
      }
      expect(images.length).toBe(new Set(images).size);
      for (const imgUrl of images) {
        expect(imgUrl).toMatch(/^https?:\/\//);
        expect(imgUrl).not.toContain("/admin");
        expect(imgUrl).not.toContain("/api");
      }
    }
  });
});
