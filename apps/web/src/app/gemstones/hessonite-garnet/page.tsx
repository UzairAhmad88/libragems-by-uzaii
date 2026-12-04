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
  title: "Rough Hessonite Garnet Wholesale | Sri Lanka Alluvial Grossular | Libra Gems",
  description:
    "Commercial wholesale rough hessonite garnet parcel (5,000g). Natural untreated grossular garnet from Sri Lanka featuring warm cinnamon-orange hues and diagnostic treacle inclusions.",
  path: "/gemstones/hessonite-garnet",
});

export default async function HessoniteGarnetPage() {
  const product = await getPublishedGemstoneBySlug("hessonite-garnet");
  if (!product) notFound();

  const otherProducts = await getRelatedPublishedGemstones(
    product.slug,
    product.catalogCategory,
    2
  );

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Gemstone Catalogue", href: "/gemstones" },
    { label: "Rough Hessonite Garnet" },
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
