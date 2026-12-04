import Link from "next/link";
import { Scale, CheckCircle2, Clock, Ban, Layers } from "lucide-react";
import { GemstoneProduct } from "@/types/gemstone";
import { BreadcrumbItem, Breadcrumbs } from "@/components/ui/breadcrumbs";
import { ProductGallery } from "@/components/gemstones/product-gallery";
import { SpecTable } from "@/components/gemstones/spec-table";
import { WhatsAppCta } from "@/components/gemstones/whatsapp-cta";
import { StickyMobileActionBar } from "@/components/gemstones/sticky-mobile-action-bar";
import { FaqAccordion } from "@/components/ui/faq-accordion";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { ProductCard, formatProductPrice } from "@/components/gemstones/product-card";
import { Badge } from "@/components/ui/badge";

export interface GemstoneDetailViewProps {
  product: GemstoneProduct;
  relatedProducts?: GemstoneProduct[];
  breadcrumbs?: BreadcrumbItem[];
  previewMode?: boolean;
}

function isValidUuid(val: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val);
}

export function GemstoneDetailView({
  product,
  relatedProducts = [],
  breadcrumbs,
  previewMode = false,
}: GemstoneDetailViewProps) {
  const availability = product.availabilityStatus || "in_stock";
  const priceDisplay = formatProductPrice(product);
  const isSold = availability === "sold";
  const isReserved = availability === "reserved";
  const isLot =
    product.catalogCategory === "gemstone-lots" ||
    Boolean(product.lotId || product.stoneCount || product.individualWeightRange || product.colorRange || product.lotDescription);

  const defaultBreadcrumbs: BreadcrumbItem[] = breadcrumbs || [
    { label: "Home", href: "/" },
    { label: "Gemstone Catalogue", href: "/gemstones" },
    {
      label: product.catalogCategory === "faceted-single-stones" ? "Faceted Single Stones" : "Gemstone Lots",
      href:
        product.catalogCategory === "faceted-single-stones"
          ? "/gemstones/faceted-single-stones"
          : "/gemstones/gemstone-lots",
    },
    { label: product.name },
  ];

  const categoryBackLink =
    product.catalogCategory === "faceted-single-stones"
      ? "/gemstones/faceted-single-stones"
      : "/gemstones/gemstone-lots";

  return (
    <div className="flex-1 pb-16">
      {/* Preview Mode Banner */}
      {previewMode && (
        <div className="border-b border-champagne/50 bg-forest-deep px-4 py-2.5 text-center text-xs font-medium text-ivory">
          Live Public Presentation Preview — Status:{" "}
          <span className="font-bold uppercase text-champagne">
            {product.publicationStatus || "draft"}
          </span>{" "}
          • Availability:{" "}
          <span className="font-bold uppercase text-champagne">{availability.replace("_", " ")}</span>
        </div>
      )}

      {/* Breadcrumb Strip */}
      <div className="border-b border-border bg-offwhite">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3">
          <Breadcrumbs items={defaultBreadcrumbs} />
        </div>
      </div>

      {/* Product Hero Dossier */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 lg:py-16">
        <div className="grid gap-8 lg:gap-12 lg:grid-cols-12 lg:items-start">
          {/* Left: Product Image Gallery (7 cols) */}
          <div className="lg:col-span-7">
            <ProductGallery images={product.images} productName={product.name} />
          </div>

          {/* Right: Commercial Lot Summary Pane (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Badges Strip */}
            <div className="flex flex-wrap items-center gap-2">
              {product.origin.country && (
                <Badge variant="accent">Provenance: {product.origin.country}</Badge>
              )}
              <Badge variant="default">SKU: {product.lotReference}</Badge>
              <Badge variant="default">{product.form}</Badge>

              {availability === "in_stock" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-0.5 text-[11px] font-bold text-emerald-800 border border-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Available
                </span>
              )}
              {isReserved && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-0.5 text-[11px] font-bold text-amber-900 border border-amber-300">
                  <Clock className="h-3.5 w-3.5" />
                  Reserved (Trade Hold)
                </span>
              )}
              {isSold && (
                <span className="inline-flex items-center gap-1 rounded-full bg-stone/20 px-3 py-0.5 text-[11px] font-bold text-ink border border-stone/40">
                  <Ban className="h-3.5 w-3.5" />
                  Sold — Archive Record
                </span>
              )}
            </div>

            {/* Title & Subtitle */}
            <div>
              {(product.species || product.variety) && (
                <span className="text-xs font-bold uppercase tracking-widest text-champagne">
                  {[product.species, product.variety].filter(Boolean).join(" • ")}
                </span>
              )}
              <h1 className="mt-1 font-heading text-3xl font-extrabold leading-tight tracking-tight text-forest-deep sm:text-4xl">
                {product.name}
              </h1>
              {product.tradeTitle && (
                <p className="mt-2 text-xs font-bold uppercase tracking-wider text-forest">
                  {product.tradeTitle}
                </p>
              )}
              {(product.subtitle || product.shortDescription) && (
                <p className="mt-3 text-sm leading-relaxed text-stone">
                  {product.subtitle || product.shortDescription}
                </p>
              )}
            </div>

            {/* Availability Alert for Sold / Reserved Items */}
            {isSold && (
              <div className="rounded-xl border border-stone/30 bg-stone/10 p-4 text-xs text-ink">
                <p className="font-bold text-forest-deep">This material has been sold.</p>
                <p className="mt-1 text-stone leading-relaxed">
                  It remains archived for provenance reference. Submit an enquiry below if you would like our Bangkok trading desk to source a comparable stone or lot.
                </p>
              </div>
            )}
            {isReserved && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
                <p className="font-bold">Currently Reserved on Trade Hold</p>
                <p className="mt-1 leading-relaxed text-amber-900">
                  This lot is currently under active memorandum or client inspection. Contact our trading desk to join the standby waitlist or request similar parcels.
                </p>
              </div>
            )}

            {/* Commercial Key Highlights */}
            <div className="rounded-xl border border-border bg-ivory p-5 shadow-subtle space-y-3">
              <div className="flex items-center justify-between border-b border-border/60 pb-2 text-xs">
                <span className="text-stone">Commercial Pricing</span>
                <span className="font-bold text-forest-deep">{priceDisplay}</span>
              </div>
              {product.lotWeight && (
                <div className="flex items-center justify-between border-b border-border/60 pb-2 text-xs">
                  <span className="text-stone">{isLot ? "Total Lot Weight" : "Stone Weight"}</span>
                  <span className="font-medium text-forest-deep">{product.lotWeight}</span>
                </div>
              )}
              {product.cutStyle && (
                <div className="flex items-center justify-between border-b border-border/60 pb-2 text-xs">
                  <span className="text-stone">Cut / Shape</span>
                  <span className="font-medium text-forest-deep">{product.cutStyle}</span>
                </div>
              )}
              {product.colorTone && (
                <div className="flex items-center justify-between border-b border-border/60 pb-2 text-xs">
                  <span className="text-stone">Colour</span>
                  <span className="font-medium text-forest-deep">{product.colorTone}</span>
                </div>
              )}
              {product.dimensionsOrSieve && (
                <div className="flex items-center justify-between border-b border-border/60 pb-2 text-xs">
                  <span className="text-stone">Dimensions / Calibration</span>
                  <span className="font-medium text-forest-deep">{product.dimensionsOrSieve}</span>
                </div>
              )}
              {product.moq && (
                <div className="flex items-center justify-between border-b border-border/60 pb-2 text-xs">
                  <span className="text-stone">Minimum Order (MOQ)</span>
                  <span className="font-medium text-forest-deep">{product.moq}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-xs">
                <span className="text-stone">Treatment Disclosure</span>
                <span className="font-medium text-forest-deep">
                  CIBJO Code {product.treatment.cibjoCode} — {product.treatment.name}
                </span>
              </div>
            </div>

            {/* Lot-Specific Summary Card (only shown for Lots) */}
            {isLot && (product.lotId || product.stoneCount || product.individualWeightRange || product.colorRange) && (
              <div className="rounded-xl border border-champagne/40 bg-beige/40 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest-deep">
                  <Layers className="h-4 w-4 text-champagne" />
                  <span>Wholesale Lot Specifications</span>
                </div>
                <dl className="grid grid-cols-2 gap-3 text-xs">
                  {product.lotId && (
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-stone">Lot ID</dt>
                      <dd className="font-mono font-semibold text-forest-deep">{product.lotId}</dd>
                    </div>
                  )}
                  {product.stoneCount && (
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-stone">Number of Stones</dt>
                      <dd className="font-semibold text-forest-deep">{product.stoneCount} pcs</dd>
                    </div>
                  )}
                  {product.individualWeightRange && (
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-stone">Per-Stone Range</dt>
                      <dd className="font-semibold text-forest-deep">{product.individualWeightRange}</dd>
                    </div>
                  )}
                  {product.colorRange && (
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-stone">Colour Range</dt>
                      <dd className="font-semibold text-forest-deep">{product.colorRange}</dd>
                    </div>
                  )}
                </dl>
              </div>
            )}

            {/* Direct Enquiry & WhatsApp Actions */}
            <div className="space-y-3 pt-2">
              {!isSold && !previewMode && (
                <WhatsAppCta productTitle={product.name} lotReference={product.lotReference} />
              )}
              {previewMode ? (
                <a
                  href="#enquire-form"
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-forest px-6 text-xs font-bold uppercase tracking-wider text-white"
                >
                  <span>{isSold ? "Request Similar Sourcing" : "Enquire About This Gemstone"}</span>
                </a>
              ) : (
                <Link
                  href={`/contact?gemstone=${encodeURIComponent(`${product.name} (${product.lotReference})`)}`}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-forest bg-forest/5 px-6 text-xs font-bold uppercase tracking-wider text-forest hover:bg-forest hover:text-white transition-colors"
                >
                  <span>
                    {isSold
                      ? "Request Similar Material from Desk"
                      : isReserved
                      ? "Join Standby / Request Similar Lot"
                      : "Submit Written Trade Inquiry"}
                  </span>
                </Link>
              )}
            </div>

            {/* Origin & Non-Fabrication Notice */}
            <div className="rounded-xl border border-border/70 bg-ivory p-4 text-xs text-stone space-y-1.5 shadow-sm">
              <div className="flex items-center gap-1.5 font-bold text-forest-deep">
                <Scale className="h-4 w-4 shrink-0 text-champagne" />
                <span>Gemological Transparency &amp; Lab Verification</span>
              </div>
              <p className="leading-relaxed text-[11px] text-stone">
                All specifications reflect documented physical inspection in Bangkok. Independent laboratory identification memos (GIT, AIGS, Lotus Gemology) are arranged upon client request prior to dispatch.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Gemological Specs, Overview & Enquiry Section */}
      <section className="border-t border-border bg-offwhite py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12 sm:space-y-16">
          {/* Full Overview & Lot Description */}
          {(product.fullOverview || product.lotDescription) && (
            <div className="max-w-4xl mx-auto rounded-2xl border border-border bg-ivory p-6 sm:p-8 shadow-subtle space-y-4">
              <h2 className="font-heading text-2xl font-bold text-forest-deep">
                Commercial Overview
              </h2>
              {product.fullOverview && (
                <p className="text-sm leading-relaxed text-ink whitespace-pre-line">
                  {product.fullOverview}
                </p>
              )}
              {product.lotDescription && (
                <div className="border-t border-border pt-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-forest-deep">
                    Lot Composition &amp; Sorting Notes
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-stone whitespace-pre-line">
                    {product.lotDescription}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Gemological Specs Table */}
          <div className="max-w-4xl mx-auto">
            <SpecTable product={product} />
          </div>

          {/* Editorial Geological & Lapidary Context (shown when populated) */}
          {(product.geologicalContext || product.lapidaryCharacteristics) && (
            <div className="max-w-4xl mx-auto grid gap-6 sm:gap-8 grid-cols-1 md:grid-cols-2">
              {product.geologicalContext && (
                <div className="rounded-2xl border border-border bg-ivory p-6 sm:p-8 shadow-subtle space-y-3">
                  <h3 className="font-heading text-xl font-bold text-forest-deep">
                    Geological Source &amp; Matrix
                  </h3>
                  <p className="text-xs leading-relaxed text-stone">{product.geologicalContext}</p>
                </div>
              )}

              {product.lapidaryCharacteristics && (
                <div className="rounded-2xl border border-border bg-ivory p-6 sm:p-8 shadow-subtle space-y-3">
                  <h3 className="font-heading text-xl font-bold text-forest-deep">
                    Lapidary &amp; Optical Notes
                  </h3>
                  <p className="text-xs leading-relaxed text-stone">
                    {product.lapidaryCharacteristics}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Commercial Applications (when populated) */}
          {product.commercialApplications.length > 0 && (
            <div className="max-w-4xl mx-auto rounded-2xl border border-border bg-ivory p-6 sm:p-8 shadow-subtle">
              <h3 className="font-heading text-xl font-bold text-forest-deep">
                Recommended Commercial Applications
              </h3>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 text-xs text-stone">
                {product.commercialApplications.map((app, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-champagne shrink-0 mt-1.5 inline-block" />
                    <span>{app}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Buyer FAQs (when populated) */}
          {product.faqs.length > 0 && (
            <div className="max-w-4xl mx-auto space-y-6">
              <div>
                <h3 className="font-heading text-2xl font-bold text-forest-deep sm:text-3xl">
                  Frequently Asked Questions
                </h3>
              </div>
              <FaqAccordion items={product.faqs} />
            </div>
          )}

          {/* Inline Trade Enquiry Form */}
          <div id="enquire-form" className="max-w-3xl mx-auto pt-6">
            {previewMode ? (
              <div className="rounded-2xl border border-dashed border-champagne bg-ivory p-6 text-center text-xs text-stone">
                <p className="font-semibold text-forest-deep">
                  Trade Enquiry Form — Linked to {product.name} ({product.lotReference})
                </p>
                <p className="mt-1">
                  Enquiry submissions are enabled when published on the live storefront.
                </p>
              </div>
            ) : (
              <EnquiryForm
                initialGemstone={`${product.name} (${product.lotReference})`}
                gemstoneId={isValidUuid(product.id) ? product.id : undefined}
              />
            )}
          </div>

          {/* Related Gemstones Strip */}
          {relatedProducts.length > 0 && !previewMode && (
            <div className="max-w-7xl mx-auto pt-8 border-t border-border">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-8">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-forest">
                    Explore Other Holdings
                  </span>
                  <h3 className="font-heading text-2xl font-bold text-forest-deep">
                    Related Gemstone Materials
                  </h3>
                </div>
                <Link
                  href={categoryBackLink}
                  className="text-xs font-bold uppercase tracking-wider text-forest hover:text-champagne transition-colors"
                >
                  View Category Inventory &rarr;
                </Link>
              </div>

              <div className="grid gap-6 sm:gap-8 grid-cols-1 sm:grid-cols-2">
                {relatedProducts.map((gem) => (
                  <ProductCard key={gem.slug} product={gem} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {!previewMode && !isSold && (
        <StickyMobileActionBar productTitle={product.name} lotReference={product.lotReference} />
      )}
    </div>
  );
}
