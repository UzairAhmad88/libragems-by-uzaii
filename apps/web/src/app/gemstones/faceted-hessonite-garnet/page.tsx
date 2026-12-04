import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { GemstoneDetailView } from "@/components/gemstones/gemstone-detail-view";
import {
  getPublishedGemstoneBySlug,
  getRelatedPublishedGemstones,
} from "@/lib/gemstones/repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { JsonLd, createGemstoneProductSchema, createBreadcrumbSchema } from "@/lib/seo/json-ld";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Precision Cushion-Cut Ceylon Hessonite Garnet | Single Faceted Gem | Libra Gems",
  description:
    "Fine precision cushion-cut Ceylon hessonite grossular garnet displaying intense cinnamon-honey warmth and authentic optical clarity. Bangkok lab memo available.",
  path: "/gemstones/faceted-hessonite-garnet",
});

export default async function FacetedHessoniteGarnetPage() {
  const product = await getPublishedGemstoneBySlug("faceted-hessonite-garnet");
  if (!product) notFound();

  const otherProducts = await getRelatedPublishedGemstones(
    product.slug,
    product.catalogCategory,
    2
  );

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Gemstone Catalogue", href: "/gemstones" },
    { label: "Faceted Single Stones", href: "/gemstones/faceted-single-stones" },
    { label: product.name },
  ];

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
