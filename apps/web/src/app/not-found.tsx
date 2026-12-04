import Link from "next/link";
import { ArrowRight, Compass, Mail } from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";

export default function NotFound() {
  return (
    <>
      <SiteHeader />

      <main id="main-content" className="flex-1 bg-ivory py-16 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 text-center space-y-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-champagne/50 bg-white px-4 py-1 text-xs font-bold uppercase tracking-widest text-forest-deep">
            <Compass className="h-3.5 w-3.5 text-champagne" />
            <span>404 — Page Not Found</span>
          </span>

          <h1 className="font-heading text-3xl sm:text-5xl font-extrabold tracking-tight text-forest-deep">
            Requested Gemstone or Page Unavailable
          </h1>

          <p className="text-sm sm:text-base text-stone leading-relaxed max-w-xl mx-auto">
            This offering may have moved, been unpublished from live inventory, or entered via an outdated address. Explore our active wholesale categories or contact our Bangkok desk.
          </p>

          <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/gemstones"
              className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-forest px-6 text-xs font-bold uppercase tracking-wider text-white hover:bg-forest-deep transition-colors"
            >
              <span>Browse Full Catalogue</span>
              <ArrowRight className="h-4 w-4 text-champagne" />
            </Link>
            <Link
              href="/gemstones/faceted-single-stones"
              className="inline-flex min-h-[46px] items-center rounded-full border border-border bg-white px-5 text-xs font-semibold uppercase tracking-wider text-forest-deep hover:border-champagne transition-colors"
            >
              Faceted Single Stones
            </Link>
            <Link
              href="/gemstones/gemstone-lots"
              className="inline-flex min-h-[46px] items-center rounded-full border border-border bg-white px-5 text-xs font-semibold uppercase tracking-wider text-forest-deep hover:border-champagne transition-colors"
            >
              Gemstone Lots
            </Link>
            <Link
              href="/contact"
              className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-forest/30 bg-ivory px-5 text-xs font-semibold uppercase tracking-wider text-forest hover:bg-white transition-colors"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Contact Desk</span>
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
