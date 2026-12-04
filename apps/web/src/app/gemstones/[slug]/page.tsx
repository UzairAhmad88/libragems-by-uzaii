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
  const product = await getPublishedGemstoneBySlug(slug);

  if (!product) {
    return buildPageMetadata({
      title: "Gemstone Unavailable",
      description: "This gemstone lot is currently unpublished or unavailable.",
      path: `/gemstones/${slug}`,
      noIndex: true,
    });
  }

  const primaryImg = product.images[0]?.src;
  return buildPageMetadata({
    title: `${product.name} | ${product.variety || product.species || "Natural Gemstone"} | Libra Gems`,
    description:
      product.shortDescription ||
      product.fullOverview ||
      `Explore ${product.name} (${product.lotReference}) from Libra Gems & Trading Co., Bangkok.`,
    path: `/gemstones/${product.slug}`,
    ogImage: primaryImg,
  });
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

  const isSingle = product.catalogCategory === "faceted-single-stones";
  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Gemstone Catalogue", href: "/gemstones" },
    {
      label: isSingle ? "Faceted Single Stones" : "Gemstone Lots",
      href: isSingle ? "/gemstones/faceted-single-stones" : "/gemstones/gemstone-lots",
    },
    { label: product.name },
  ];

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
