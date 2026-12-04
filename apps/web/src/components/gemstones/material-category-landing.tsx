import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { ProductCard } from "@/components/gemstones/product-card";
import { CatalogueListTracker } from "@/components/analytics/google-analytics";
import { getPublishedGemstones } from "@/lib/gemstones/repository";
import {
  getMaterialCategoryHubBySlug,
  getRelatedMaterialCategoryHubs,
  matchesMaterialCategory,
  MaterialCategoryHub,
} from "@/data/categories";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  JsonLd,
  createBreadcrumbSchema,
  createCollectionPageSchema,
} from "@/lib/seo/json-ld";

export function buildMaterialCategoryMetadata(slug: MaterialCategoryHub["slug"]): Metadata {
  const hub = getMaterialCategoryHubBySlug(slug)!;
  return buildPageMetadata({
    title: hub.seoTitle,
    description: hub.metaDescription,
    path: `/gemstones/${hub.slug}`,
    ogImage: hub.heroImage,
  });
}

export async function MaterialCategoryLanding({
  slug,
}: {
  slug: MaterialCategoryHub["slug"];
}) {
  const hub = getMaterialCategoryHubBySlug(slug)!;
  const siblingHubs = getRelatedMaterialCategoryHubs(slug);
  const allPublished = await getPublishedGemstones();
  const matchingProducts = allPublished.filter((g) => matchesMaterialCategory(g, slug));

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Gemstone Catalogue", href: "/gemstones" },
    { label: hub.name },
  ];

  return (
    <>
      <JsonLd
        data={[
          createCollectionPageSchema(matchingProducts, {
            title: `${hub.name} | Libra Gems & Trading Co.`,
            description: hub.metaDescription,
            path: `/gemstones/${hub.slug}`,
          }),
          createBreadcrumbSchema(breadcrumbs),
        ]}
      />
      <SiteHeader />

      <main id="main-content" className="flex-1">
        {matchingProducts.length > 0 && (
          <CatalogueListTracker
            listId={`category_${hub.slug}`}
            listName={hub.name}
            items={matchingProducts.map((g) => ({
              itemId: g.lotReference,
              itemName: g.name,
              category: hub.slug,
            }))}
          />
        )}
        {/* Hero */}
        <section className="relative border-b border-forest-mid bg-forest-deep py-12 sm:py-16 lg:py-20 text-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-ivory/70 [&_a]:text-ivory/80 [&_a:hover]:text-champagne [&_span]:text-champagne">
              <Breadcrumbs items={breadcrumbs} />
            </div>

            <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7 space-y-4">
                <span className="inline-block rounded-full bg-forest-mid/80 px-3.5 py-1 text-xs font-semibold tracking-wider text-champagne border border-champagne/30">
                  {hub.eyebrow}
                </span>
                <h1 className="font-heading text-3xl sm:text-4xl md:text-5xl font-extrabold leading-tight tracking-tight text-white">
                  {hub.heroHeading}
                </h1>
                <p className="text-sm sm:text-base leading-relaxed text-ivory/85 md:text-lg">
                  {hub.leadDescription}
                </p>
                <p className="text-xs sm:text-sm leading-relaxed text-ivory/75">
                  {hub.tradeGuidance}
                </p>

                <div className="pt-2 flex flex-wrap gap-3">
                  <Link
                    href={`/contact?gemstone=${encodeURIComponent(hub.name)}`}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-champagne px-6 text-xs font-bold uppercase tracking-wider text-forest-deep hover:bg-champagne-light transition-colors"
                  >
                    Request Trade Sourcing
                  </Link>
                  <Link
                    href={hub.primaryParentLink.href}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-champagne/40 px-5 text-xs font-semibold uppercase tracking-wider text-ivory hover:bg-white/10 transition-colors"
                  >
                    <span>{hub.primaryParentLink.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-champagne" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 relative aspect-[4/3] rounded-2xl overflow-hidden border border-champagne/30 shadow-2xl bg-forest">
                <Image
                  src={hub.heroImage}
                  alt={hub.heroAlt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  priority
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Evaluation Standards & Related Research */}
        <section className="border-b border-border bg-ivory py-10 sm:py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid gap-8 lg:grid-cols-12 items-start">
            <div className="lg:col-span-8 rounded-2xl border border-border bg-white p-6 shadow-subtle space-y-4">
              <h2 className="font-heading text-xl font-bold text-forest-deep">
                Commercial Inspection &amp; Disclosure Standards
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2 text-xs text-stone">
                {hub.evaluationCriteria.map((criterion, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-forest shrink-0 mt-0.5" />
                    <span>{criterion}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-4 rounded-2xl border border-border bg-white p-6 shadow-subtle space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-champagne">
                Related Trade Guidance
              </h3>
              <ul className="space-y-2.5 text-xs">
                {hub.relatedInsightSlugs.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1.5 font-semibold text-forest hover:text-forest-deep hover:underline"
                    >
                      <span>{item.label}</span>
                      <ArrowRight className="h-3 w-3 text-champagne" />
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href="/quality-sourcing"
                    className="inline-flex items-center gap-1.5 font-semibold text-stone hover:text-forest"
                  >
                    <span>CIBJO &amp; Laboratory Standards</span>
                    <ArrowRight className="h-3 w-3 text-champagne" />
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Matching Published Offerings */}
        <section className="bg-offwhite py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
              <div>
                <h2 className="font-heading text-2xl font-bold text-forest-deep">
                  Active {hub.name} Listings
                </h2>
                <p className="text-xs text-stone mt-1">
                  Showing {matchingProducts.length} published holdings matching this trading category.
                </p>
              </div>
              <Link
                href="/gemstones"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:text-forest-deep"
              >
                <span>View Complete Catalogue</span>
                <ArrowRight className="h-3.5 w-3.5 text-champagne" />
              </Link>
            </div>

            {matchingProducts.length > 0 ? (
              <div className="mt-8 grid gap-6 sm:gap-8 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {matchingProducts.map((gem) => (
                  <ProductCard key={gem.slug} product={gem} />
                ))}
              </div>
            ) : (
              <div className="mt-8 rounded-2xl border border-border bg-white p-10 text-center space-y-4">
                <ShieldCheck className="h-8 w-8 text-champagne mx-auto" />
                <h3 className="font-heading text-lg font-bold text-forest-deep">
                  Bespoke &amp; Custom Sourcing Available for {hub.name}
                </h3>
                <p className="text-xs text-stone max-w-lg mx-auto leading-relaxed">
                  No standard off-the-shelf calibrated listings are published in this category today. Our Bangkok trading desk prepares custom calibrated parcels directly from active rough holdings upon wholesale inquiry.
                </p>
                <div className="pt-2 flex flex-wrap justify-center gap-3">
                  <Link
                    href={`/contact?gemstone=${encodeURIComponent(hub.name)}`}
                    className="inline-flex min-h-[44px] items-center rounded-full bg-forest px-6 text-xs font-bold uppercase tracking-wider text-white hover:bg-forest-deep"
                  >
                    Submit Custom Sourcing Inquiry
                  </Link>
                  <Link
                    href="/gemstones"
                    className="inline-flex min-h-[44px] items-center rounded-full border border-border bg-ivory px-5 text-xs font-semibold uppercase tracking-wider text-forest-deep hover:border-champagne"
                  >
                    Explore All Active Lots
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Related Gemstone Categories & Collections */}
        <section className="border-t border-border bg-ivory py-10 sm:py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="font-heading text-lg sm:text-xl font-bold text-forest-deep">
                Explore Related Gemstone Categories
              </h2>
              <Link
                href="/gemstones"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:text-forest-deep"
              >
                <span>Back to Main Gemstone Catalogue</span>
                <ArrowRight className="h-3.5 w-3.5 text-champagne" />
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {siblingHubs.map((related) => (
                <Link
                  key={related.slug}
                  href={`/gemstones/${related.slug}`}
                  className="group rounded-xl border border-border bg-white p-4 shadow-subtle transition-colors hover:border-champagne/70"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading text-sm font-bold text-forest-deep group-hover:text-forest">
                      {related.name}
                    </span>
                    <ArrowRight className="h-4 w-4 text-champagne shrink-0" />
                  </div>
                  <p className="mt-1.5 text-xs text-stone line-clamp-2 leading-relaxed">
                    {related.leadDescription}
                  </p>
                </Link>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
              <span className="text-stone font-medium">Primary Collections:</span>
              <Link
                href="/gemstones/faceted-single-stones"
                className="rounded-full border border-border bg-white px-3.5 py-1.5 font-semibold text-forest-deep hover:border-champagne"
              >
                Faceted Single Stones
              </Link>
              <Link
                href="/gemstones/gemstone-lots"
                className="rounded-full border border-border bg-white px-3.5 py-1.5 font-semibold text-forest-deep hover:border-champagne"
              >
                Gemstone Lots &amp; Parcels
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
