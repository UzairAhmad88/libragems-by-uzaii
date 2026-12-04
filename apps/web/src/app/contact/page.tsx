import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Mail, MapPin, Phone, Clock, Video } from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { TrackedContactAnchor } from "@/components/analytics/google-analytics";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { JsonLd, createBreadcrumbSchema, createContactPageSchema } from "@/lib/seo/json-ld";
import { getPublishedGemstones } from "@/lib/gemstones/repository";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact Gemstone Trading Desk | Bangkok Office | Libra Gems",
  description:
    "Direct commercial communication with Libra Gems & Trading Co., Ltd. in Bangkok. Submit wholesale parcel inquiries, lot splits, or schedule an in-person viewing.",
  path: "/contact",
});

interface ContactPageProps {
  searchParams?: Promise<{ gemstone?: string }>;
}

export default async function ContactPage({ searchParams }: ContactPageProps) {
  const resolvedParams = searchParams ? await searchParams : {};
  const publishedGemstones = await getPublishedGemstones();
  const availableGemstones = publishedGemstones.map((g) => ({
    label: `${g.name} (${g.lotReference})`,
    value: `${g.name} (${g.lotReference})`,
  }));
  const initialGemstone =
    typeof resolvedParams?.gemstone === "string" ? resolvedParams.gemstone : "";

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Contact Trading Desk" },
  ];

  return (
    <>
      <JsonLd data={[createBreadcrumbSchema(breadcrumbs), createContactPageSchema()]} />
      <SiteHeader />

      <main id="main-content" className="flex-1">
        {/* Header Hero (Deep Forest Green) */}
        <section className="border-b border-forest-mid bg-forest-deep py-12 sm:py-16 lg:py-20 text-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-ivory/70 [&_a]:text-ivory/80 [&_a:hover]:text-champagne [&_span]:text-champagne">
              <Breadcrumbs items={breadcrumbs} />
            </div>

            <div className="mt-6 max-w-3xl space-y-4">
              <span className="text-xs font-bold uppercase tracking-[0.22em] text-champagne">
                Direct Commercial Communications
              </span>
              <h1 className="font-heading text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl md:text-5xl lg:text-6xl">
                Contact our trading desk in Bangkok.
              </h1>
              <p className="text-sm leading-relaxed text-ivory/85 md:text-base lg:text-lg">
                Submit specific parcel inquiries, request calibrated lot splits, or arrange an
                in-person private viewing at our showroom on Charoen Krung Road in Bang Rak.
              </p>
            </div>
          </div>
        </section>

        {/* Two-Column Split Layout */}
        <section className="border-b border-border bg-offwhite py-12 sm:py-16 lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-8 lg:gap-12 lg:grid-cols-12 lg:items-start">
              {/* Left Column: Direct Corporate Channels (5 cols) */}
              <div className="lg:col-span-5 space-y-6 sm:space-y-8">
                {/* Physical Location */}
                <div className="rounded-2xl border border-border bg-ivory p-5 sm:p-7 shadow-subtle space-y-3 hover:border-champagne transition-all duration-300">
                  <div className="flex items-center gap-2.5 text-forest font-bold text-xs uppercase tracking-wider">
                    <MapPin className="h-4 w-4 text-champagne" />
                    <span>Registered Trading Office</span>
                  </div>
                  <h2 className="font-heading text-xl sm:text-2xl font-bold text-forest-deep">
                    Bangkok Showroom
                  </h2>
                  <p className="text-xs leading-relaxed text-stone">
                    Libra Gems &amp; Trading Co., Ltd.
                    <br />
                    1394 Charoen Krung Road, Bang Rak
                    <br />
                    Bangkok 10500, Thailand
                  </p>
                  <p className="text-[11px] text-stone/80 pt-1">
                    Located in the historic Bangkok gem district near the Chao Phraya River.
                  </p>
                </div>

                {/* Direct Communications */}
                <div className="rounded-2xl border border-border bg-ivory p-5 sm:p-7 shadow-subtle space-y-4 hover:border-champagne transition-all duration-300">
                  <h2 className="font-heading text-lg sm:text-xl font-bold text-forest-deep">
                    Verified Direct Channels
                  </h2>

                  <div className="space-y-3 text-xs text-stone">
                    <div className="flex items-start gap-3">
                      <Mail className="h-4 w-4 text-forest shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-forest-deep">Corporate Email</p>
                        <TrackedContactAnchor
                          href="mailto:info@libragems1.com"
                          channel="email"
                          placement="contact_page_card"
                          className="text-forest font-medium hover:underline"
                        >
                          info@libragems1.com
                        </TrackedContactAnchor>
                        <p className="text-[11px] text-stone/75">Monitored during trading hours</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 border-t border-border pt-3">
                      <Phone className="h-4 w-4 text-forest shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-forest-deep">Office Landline (Bangkok)</p>
                        <p className="font-mono text-ink">+66 2 238 1934</p>
                        <p className="text-[11px] text-stone/75">
                          Status: Pending re-verification before production link activation.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 border-t border-border pt-3">
                      <Clock className="h-4 w-4 text-forest shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-forest-deep">Trading Desk Hours</p>
                        <p className="text-ink">Monday – Friday: 09:00 – 18:00 (UTC+7)</p>
                        <p className="text-[11px] text-stone/75">
                          Saturday by appointment • Closed Sunday &amp; Thai National Holidays
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Showroom Viewing Guidelines */}
                <div className="rounded-2xl border border-border bg-ivory p-7 space-y-3 shadow-subtle">
                  <div className="flex items-center gap-2 text-forest-deep font-heading text-lg font-bold">
                    <Video className="h-5 w-5 text-forest" />
                    <span>Private Viewing Appointments</span>
                  </div>
                  <p className="text-xs leading-relaxed text-stone">
                    To maintain security and dedicated gemological attention, physical showroom
                    examinations are conducted on an appointment-only basis. Please submit your
                    scheduled dates and material requirements at least 48 hours in advance.
                  </p>
                  <div className="pt-1 flex flex-wrap gap-3 text-xs font-semibold text-forest">
                    <Link href="/gemstones" className="hover:underline">
                      Browse Active Catalogue
                    </Link>
                    <span className="text-border">•</span>
                    <Link
                      href="/insights/what-buyers-should-request-from-supplier"
                      className="hover:underline"
                    >
                      Buyer Verification Checklist
                    </Link>
                  </div>
                </div>
              </div>

              {/* Right Column: Interactive B2B Web Enquiry Form (7 cols) */}
              <div className="lg:col-span-7">
                <Suspense
                  fallback={
                    <div className="h-96 rounded-2xl border border-border bg-ivory p-8 animate-pulse" />
                  }
                >
                  <EnquiryForm
                    initialGemstone={initialGemstone}
                    availableGemstones={availableGemstones}
                  />
                </Suspense>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
