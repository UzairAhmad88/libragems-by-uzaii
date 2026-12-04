import type { Metadata } from "next";
import { getPublishedGemstoneBySlug } from "@/lib/gemstones/repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildGemstoneProductMetadata,
  getGemstoneBreadcrumbs,
} from "@/lib/gemstones/seo-metadata";

export { buildGemstoneProductMetadata, getGemstoneBreadcrumbs };

/**
 * Shared dynamic metadata resolver for both `/gemstones/[slug]` and seeded product routes.
 * Unpublished, draft, archived, or missing items return `noindex, nofollow` metadata automatically.
 */
export async function generatePublishedGemstonePageMetadata(slug: string): Promise<Metadata> {
  const product = await getPublishedGemstoneBySlug(slug);

  if (!product) {
    return buildPageMetadata({
      title: "Gemstone Unavailable",
      description: "This gemstone lot is currently unpublished or unavailable.",
      path: `/gemstones/${slug}`,
      noIndex: true,
    });
  }

  return buildGemstoneProductMetadata(product);
}
