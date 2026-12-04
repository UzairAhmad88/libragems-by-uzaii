import * as React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Edit3, ExternalLink } from "lucide-react";
import { getAdminGemstoneById } from "@/lib/gemstones/repository";
import { GemstoneDetailView } from "@/components/gemstones/gemstone-detail-view";

export const dynamic = "force-dynamic";

interface GemstonePreviewPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function AdminGemstonePreviewPage({ params }: GemstonePreviewPageProps) {
  const { id } = await params;
  const gemstone = await getAdminGemstoneById(id);

  if (!gemstone) {
    notFound();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-white p-4 shadow-subtle">
        <div className="flex items-center gap-4">
          <Link
            href="/admin/gemstones"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone hover:text-forest"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Products</span>
          </Link>
          <span className="text-border">|</span>
          <span className="text-xs font-medium text-ink">
            Previewing <strong className="text-forest-deep">{gemstone.name}</strong> ({gemstone.lotReference})
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/admin/gemstones/${encodeURIComponent(gemstone.id)}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-ivory px-4 py-1.5 text-xs font-semibold text-forest-deep hover:border-forest"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>Edit Product</span>
          </Link>
          {gemstone.publicationStatus === "published" && gemstone.availabilityStatus !== "archived" && (
            <Link
              href={`/gemstones/${gemstone.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-1.5 text-xs font-semibold text-white hover:bg-forest-deep"
            >
              <span>Open Live Page</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-offwhite shadow-subtle">
        <GemstoneDetailView product={gemstone} previewMode={true} />
      </div>
    </div>
  );
}
