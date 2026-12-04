import { describe, it, expect } from "vitest";
import { getAllInsights, getInsightBySlug, getInsightsByCategory } from "./insights";
import { GEMSTONE_PRODUCTS } from "./gemstones";
import { createArticleSchema } from "@/lib/seo/json-ld";
import { generateMetadata as generateInsightMetadata } from "@/app/insights/[slug]/page";

describe("Gemstone Insights Educational Knowledge Hub", () => {
  it("contains all eight B2B educational guides with unique slugs, titles, and excerpts", () => {
    const articles = getAllInsights();
    expect(articles).toHaveLength(8);

    const slugs = new Set(articles.map((a) => a.slug));
    const titles = new Set(articles.map((a) => a.title));
    const excerpts = new Set(articles.map((a) => a.excerpt));

    expect(slugs.size).toBe(articles.length);
    expect(titles.size).toBe(articles.length);
    expect(excerpts.size).toBe(articles.length);
  });

  it("includes Phase 7 B2B roadmap guides and links only to valid catalogue slugs", () => {
    const validProductSlugs = new Set(GEMSTONE_PRODUCTS.map((p) => p.slug));
    const p1Slugs = [
      "commercial-lot-buying-guide",
      "rough-vs-faceted-stones-guide",
      "what-buyers-should-request-from-supplier",
    ];

    for (const slug of p1Slugs) {
      const article = getInsightBySlug(slug);
      expect(article).toBeDefined();
      expect(article?.publishedDate).toBe("December 2026");

      const schema = createArticleSchema(article!);
      expect(schema.datePublished).toBe("2026-12-01");
      expect(schema.url).toBe(`https://libragems1.com/insights/${slug}`);
    }

    for (const article of getAllInsights()) {
      expect(article.readingTimeMinutes).toBeGreaterThanOrEqual(3);
      expect(article.readingTimeMinutes).toBeLessThanOrEqual(10);
      expect(article.contentSections.length).toBeGreaterThanOrEqual(2);
      expect(article.keyTakeaways.length).toBeGreaterThanOrEqual(3);
      for (const rel of article.relatedGemstones) {
        expect(validProductSlugs.has(rel.slug)).toBe(true);
      }
    }
  });

  it("generates unique canonical metadata and Article Open Graph type for individual insights", async () => {
    const meta = await generateInsightMetadata({
      params: Promise.resolve({ slug: "commercial-lot-buying-guide" }),
    });

    expect(meta.title).toBe("How to Evaluate Wholesale Colored Gemstone Lots & Sieve Calibrations");
    expect(meta.alternates?.canonical).toBe(
      "https://libragems1.com/insights/commercial-lot-buying-guide"
    );
    expect(meta.robots).toMatchObject({ index: true, follow: true });
    expect((meta.openGraph as { type?: string } | undefined)?.type).toBe("article");
  });

  it("retrieves articles by slug and category", () => {
    const article = getInsightBySlug("understanding-gemstone-treatments");
    expect(article).toBeDefined();
    expect(article?.category).toBe("treatments");

    const treatmentArticles = getInsightsByCategory("treatments");
    expect(treatmentArticles.length).toBeGreaterThanOrEqual(1);
    expect(getInsightsByCategory("all")).toHaveLength(8);
  });
});
