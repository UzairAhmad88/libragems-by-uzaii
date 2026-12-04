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
  title: "Commercial Turquoise Wholesale | Natural Matrix Slabs & Rough | Libra Gems",
  description:
    "Commercial wholesale natural matrix turquoise rough nodules and sawed slabs (12.5 kg parcel). Stabilized to CIBJO Code T standards for high-yield lapidary and jewelry fabrication.",
  path: "/gemstones/turquoise",
});

export default async function TurquoisePage() {
  const product = await getPublishedGemstoneBySlug("turquoise");
  if (!product) notFound();

  const otherProducts = await getRelatedPublishedGemstones(
    product.slug,
    product.catalogCategory,
    2
  );

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Gemstone Catalogue", href: "/gemstones" },
    { label: "Commercial-Quality Turquoise" },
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
