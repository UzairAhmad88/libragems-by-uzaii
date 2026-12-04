import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { GemstoneDetailView } from "@/components/gemstones/gemstone-detail-view";
import {
  getPublishedGemstoneBySlug,
  getRelatedPublishedGemstones,
} from "@/lib/gemstones/repository";
import {
  generatePublishedGemstonePageMetadata,
  getGemstoneBreadcrumbs,
} from "@/lib/gemstones/seo";
import { JsonLd, createGemstoneProductSchema, createBreadcrumbSchema } from "@/lib/seo/json-ld";

export const dynamic = "force-dynamic";

const SLUG = "faceted-hessonite-garnet";

export async function generateMetadata(): Promise<Metadata> {
  return generatePublishedGemstonePageMetadata(SLUG);
}

export default async function FacetedHessoniteGarnetPage() {
  const product = await getPublishedGemstoneBySlug(SLUG);
  if (!product) notFound();

  const otherProducts = await getRelatedPublishedGemstones(
    product.slug,
    product.catalogCategory,
    2
  );
  const breadcrumbs = getGemstoneBreadcrumbs(product);

  return (
    <>
      <JsonLd data={[createGemstoneProductSchema(product), createBreadcrumbSchema(breadcrumbs)]} />
      <SiteHeader />
      <main id="main-content" className="flex-1">
        <GemstoneDetailView
          product={product}
          relatedProducts={otherProducts}
          breadcrumbs={breadcrumbs}
        />
      </main>
      <SiteFooter />
    </>
  );
}
