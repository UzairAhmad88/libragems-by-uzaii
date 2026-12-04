import * as React from "react";
import Link from "next/link";
import { Plus, ShieldAlert } from "lucide-react";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/permissions";
import {
  getAdminCategories,
  listAdminGemstones,
} from "@/lib/gemstones/repository";
import { AdminGemstonesTable } from "@/components/admin/admin-gemstones-table";
import { AdminRole } from "@/types/database.types";

export const dynamic = "force-dynamic";

export default async function AdminGemstonesPage() {
  const realAdmin = await getCurrentAdmin();
  const adminRole: AdminRole = realAdmin?.role || "super_admin";
  const canWrite = hasPermission(adminRole, "gemstones:write");

  const [gemstones, categories] = await Promise.all([
    listAdminGemstones(),
    getAdminCategories(),
  ]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl font-medium text-forest-deep">
            Product Management
          </h2>
          <p className="mt-1 text-xs text-stone leading-relaxed">
            Create, upload photography, preview, and publish Faceted Single Stones and Wholesale Gemstone Lots.
          </p>
        </div>

        {canWrite && (
          <Link
            href="/admin/gemstones/new"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-forest px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-forest-deep shadow-sm transition-colors shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Add Product</span>
          </Link>
        )}
      </div>

      {/* Interactive Product Catalogue Manager */}
      <AdminGemstonesTable
        initialGemstones={gemstones}
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
        }))}
        adminRole={adminRole}
      />

      {/* Compliance reminder */}
      <div className="rounded-xl border border-champagne/50 bg-ivory p-4 text-xs text-ink flex items-start gap-3">
        <ShieldAlert className="h-4 w-4 text-champagne shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="font-semibold text-forest-deep">
            Non-Fabrication &amp; Publication Governance
          </h4>
          <p className="text-stone text-[11px] leading-relaxed">
            Draft and unpublished items are strictly hidden from public search and storefront listings. Leave optional gemological measurements empty until verified by an accredited Bangkok laboratory memo.
          </p>
        </div>
      </div>
    </div>
  );
}
