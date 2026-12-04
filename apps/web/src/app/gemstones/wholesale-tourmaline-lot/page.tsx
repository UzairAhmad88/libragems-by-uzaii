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
  title: "Curated Wholesale Faceted Tourmaline & Garnet Suite Lot | Libra Gems",
  description:
    "Curated wholesale suite parcel comprising 12 precision-faceted colored gemstones (rubellite tourmaline and grossular garnet) calibrated for luxury jewelry manufacturing.",
  path: "/gemstones/wholesale-tourmaline-lot",
});

export default async function WholesaleTourmalineLotPage() {
  const product = await getPublishedGemstoneBySlug("wholesale-tourmaline-lot");
  if (!product) notFound();

  const otherProducts = await getRelatedPublishedGemstones(
    product.slug,
    product.catalogCategory,
    2
  );

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Gemstone Catalogue", href: "/gemstones" },
    { label: "Gemstone Lots", href: "/gemstones/gemstone-lots" },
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
