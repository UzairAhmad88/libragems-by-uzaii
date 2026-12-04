import type { MetadataRoute } from "next";
import { getCanonicalUrl } from "@/lib/seo/site-url";
import { getPublishedGemstones } from "@/lib/gemstones/repository";
import { getSitemapProductImages } from "@/lib/gemstones/image-seo";
import { getAllInsights } from "@/data/insights";

export const dynamic = "force-dynamic";

/**
 * Dynamic XML Sitemap Generation for LibraGems
 * Conforms to Google Search Central sitemap protocol.
 * Dynamically queries published gemstone catalogue entries, all 6 trading categories,
 * and educational insights. Excludes all draft, unpublished, and archived entries.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const publishedGemstones = await getPublishedGemstones();
  const publishedInsights = getAllInsights();

  // Baseline stable dates for static sections
  const coreReleaseDate = new Date("2026-11-10T00:00:00.000Z");
  const categoryHubDate = new Date("2026-12-05T00:00:00.000Z");
  const institutionalDate = new Date("2026-11-07T00:00:00.000Z");
  const legalDate = new Date("2026-10-15T00:00:00.000Z");
  const catalogueLotDate = new Date("2026-11-08T00:00:00.000Z");
  const insightEntryDate = new Date("2026-11-11T00:00:00.000Z");

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: getCanonicalUrl("/"),
      lastModified: coreReleaseDate,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: getCanonicalUrl("/gemstones"),
      lastModified: categoryHubDate,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: getCanonicalUrl("/gemstones/faceted-single-stones"),
      lastModified: categoryHubDate,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: getCanonicalUrl("/gemstones/gemstone-lots"),
      lastModified: categoryHubDate,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: getCanonicalUrl("/gemstones/rough"),
      lastModified: categoryHubDate,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: getCanonicalUrl("/gemstones/cut"),
      lastModified: categoryHubDate,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: getCanonicalUrl("/gemstones/mineral"),
      lastModified: categoryHubDate,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: getCanonicalUrl("/gemstones/beads"),
      lastModified: categoryHubDate,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: getCanonicalUrl("/quality-sourcing"),
      lastModified: institutionalDate,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: getCanonicalUrl("/insights"),
      lastModified: coreReleaseDate,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: getCanonicalUrl("/about"),
      lastModified: institutionalDate,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: getCanonicalUrl("/contact"),
      lastModified: institutionalDate,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: getCanonicalUrl("/privacy"),
      lastModified: legalDate,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: getCanonicalUrl("/terms"),
      lastModified: legalDate,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  // Dynamic published gemstone lot entries with real timestamps & validated deduplicated image URLs
  const gemstoneEntries: MetadataRoute.Sitemap = publishedGemstones.map((gem) => {
    const parsedUpdated = gem.updatedAt ? new Date(gem.updatedAt) : null;
    const lastModified =
      parsedUpdated && !isNaN(parsedUpdated.getTime()) ? parsedUpdated : catalogueLotDate;
    const images = getSitemapProductImages(gem);

    return {
      url: getCanonicalUrl(`/gemstones/${gem.slug}`),
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
      ...(images.length > 0 ? { images } : {}),
    };
  });

  // Dynamic published educational insights
  const insightEntries: MetadataRoute.Sitemap = publishedInsights.map((article) => ({
    url: getCanonicalUrl(`/insights/${article.slug}`),
    lastModified: insightEntryDate,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticEntries, ...gemstoneEntries, ...insightEntries];
}
