import * as React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/permissions";
import { getAdminCategories, getAdminGemstoneById } from "@/lib/gemstones/repository";
import { GemstoneForm } from "@/components/admin/gemstone-form";
import { AdminRole } from "@/types/database.types";

export const dynamic = "force-dynamic";

interface GemstoneEditPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function GemstoneEditPage({ params }: GemstoneEditPageProps) {
  const { id } = await params;
  const realAdmin = await getCurrentAdmin();
  const adminRole: AdminRole = realAdmin?.role || "super_admin";
  const canDelete = hasPermission(adminRole, "gemstones:delete");

  const [gemstone, categories] = await Promise.all([
    getAdminGemstoneById(id),
    getAdminCategories(),
  ]);

  if (!gemstone) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-3xl font-medium text-forest-deep">
            Edit Product: {gemstone.name}
          </h2>
          <p className="mt-1 text-xs text-stone leading-relaxed">
            SKU <span className="font-mono font-bold text-forest-deep">{gemstone.lotReference}</span> • Status:{" "}
            <strong className="uppercase">{gemstone.publicationStatus || "draft"}</strong>
          </p>
        </div>

        <Link
          href="/admin/gemstones"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone hover:text-forest"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Inventory</span>
        </Link>
      </div>

      <GemstoneForm
        initialData={gemstone}
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
        }))}
        isEditing={true}
        canDelete={canDelete}
      />
    </div>
  );
}
