import * as React from "react";
import Link from "next/link";
import { ExternalLink, CheckCircle2 } from "lucide-react";
import { getAdminCategories, listAdminGemstones } from "@/lib/gemstones/repository";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const [categories, allGemstones] = await Promise.all([
    getAdminCategories(),
    listAdminGemstones(),
  ]);

  const enrichedCategories = categories.map((cat) => {
    const matching = allGemstones.filter(
      (g) => g.categoryId === cat.id || g.catalogCategory === cat.slug
    );
    return {
      ...cat,
      lot_count: matching.length,
      publicHref:
        cat.slug === "faceted-single-stones"
          ? "/gemstones/faceted-single-stones"
          : cat.slug === "gemstone-lots"
          ? "/gemstones/gemstone-lots"
          : "/gemstones",
    };
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h2 className="font-serif text-3xl font-medium text-forest-deep">
          Gemstone Categories
        </h2>
        <p className="mt-1 text-xs text-stone leading-relaxed">
          Taxonomic classifications organizing LibraGems international gemstone catalogue for search indexing and customer navigation.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-white shadow-subtle">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-ivory/60 text-stone uppercase tracking-wider font-semibold text-[10px]">
                <th className="p-3.5">Order</th>
                <th className="p-3.5">Category Name</th>
                <th className="p-3.5">Slug</th>
                <th className="p-3.5">Scope &amp; Description</th>
                <th className="p-3.5">Listed Products</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Public View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {enrichedCategories.map((cat) => (
                <tr key={cat.id} className="hover:bg-ivory/30 transition-colors">
                  <td className="p-3.5 font-mono text-stone">{cat.display_order}</td>
                  <td className="p-3.5 font-medium text-forest-deep text-sm">{cat.name}</td>
                  <td className="p-3.5 font-mono text-stone">{cat.slug}</td>
                  <td className="p-3.5 text-stone max-w-md">{cat.description || "Commercial trading classification"}</td>
                  <td className="p-3.5 font-medium text-ink">
                    {cat.lot_count} {cat.lot_count === 1 ? "Product" : "Products"}
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold border ${
                        cat.is_active
                          ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                          : "bg-stone/10 text-stone border-border"
                      }`}
                    >
                      {cat.is_active ? "ACTIVE" : "INACTIVE"}
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    <Link
                      href={cat.publicHref}
                      target="_blank"
                      className="inline-flex items-center gap-1 font-medium text-forest hover:text-forest-deep"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>View Live</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-champagne/40 bg-ivory p-4 text-xs text-ink flex items-start gap-3">
        <CheckCircle2 className="h-4 w-4 text-forest shrink-0 mt-0.5" />
        <p className="text-stone leading-relaxed text-[11px]">
          Categories determine the relevant specification fields in Product Management (for example, showing lot size, stone count, and colour range for Gemstone Lots) as well as public website routing.
        </p>
      </div>
    </div>
  );
}
