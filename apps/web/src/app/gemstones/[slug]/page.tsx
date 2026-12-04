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
import {
  createBreadcrumbSchema,
  createGemstoneProductSchema,
  JsonLd,
} from "@/lib/seo/json-ld";

export const dynamic = "force-dynamic";

interface GemstoneDynamicPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: GemstoneDynamicPageProps): Promise<Metadata> {
  const { slug } = await params;
  return generatePublishedGemstonePageMetadata(slug);
}

export default async function GemstoneDynamicPage({ params }: GemstoneDynamicPageProps) {
  const { slug } = await params;
  const product = await getPublishedGemstoneBySlug(slug);

  if (!product) {
    notFound();
  }

  const relatedProducts = await getRelatedPublishedGemstones(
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
          relatedProducts={relatedProducts}
          breadcrumbs={breadcrumbs}
        />
      </main>
      <SiteFooter />
    </>
  );
}
