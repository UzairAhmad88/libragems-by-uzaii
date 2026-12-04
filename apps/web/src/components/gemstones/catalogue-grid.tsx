"use client";

import * as React from "react";
import Link from "next/link";
import { GemstoneProduct } from "@/types/gemstone";
import { ProductCard } from "@/components/gemstones/product-card";
import { CatalogueListTracker } from "@/components/analytics/google-analytics";
import { matchesMaterialCategory } from "@/data/categories";
import { cn } from "@/lib/utils";

export interface CatalogueGridProps {
  initialGemstones: GemstoneProduct[];
}

export function CatalogueGrid({ initialGemstones }: CatalogueGridProps) {
  const [selectedCategory, setSelectedCategory] = React.useState<string>("all");

  const categories = [
    { id: "all", label: "All Gemstones" },
    { id: "faceted-single-stones", label: "Faceted Single Stones" },
    { id: "gemstone-lots", label: "Gemstone Lots" },
    { id: "rough", label: "Rough Gemstones" },
    { id: "mineral", label: "Minerals & Rough" },
  ];

  const filteredGemstones = React.useMemo(() => {
    if (selectedCategory === "all") return initialGemstones;
    if (selectedCategory === "faceted-single-stones") {
      return initialGemstones.filter((g) => g.catalogCategory === "faceted-single-stones");
    }
    if (selectedCategory === "gemstone-lots") {
      return initialGemstones.filter((g) => g.catalogCategory === "gemstone-lots");
    }
    if (selectedCategory === "rough" || selectedCategory === "mineral") {
      return initialGemstones.filter((g) => matchesMaterialCategory(g, selectedCategory));
    }
    return initialGemstones.filter(
      (g) => g.category === selectedCategory || g.catalogCategory === selectedCategory
    );
  }, [initialGemstones, selectedCategory]);

  return (
    <div>
      <CatalogueListTracker
        listId={selectedCategory === "all" ? "catalogue_all" : `catalogue_${selectedCategory}`}
        listName="Wholesale Gemstone Catalogue"
        items={filteredGemstones.map((g) => ({
          itemId: g.lotReference,
          itemName: g.name,
          category: g.catalogCategory || g.category,
        }))}
      />
      {/* Category Filter Pills */}
      <div
        role="tablist"
        aria-label="Gemstone category filter"
        className="flex flex-wrap items-center gap-2 border-b border-border pb-5 sm:pb-6"
      >
        {categories.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedCategory(cat.id)}
              className={cn(
                "rounded-full px-4 sm:px-5 py-2 text-xs font-bold uppercase tracking-wider transition-all duration-200 focus-visible:outline-champagne min-h-[44px]",
                isSelected
                  ? "bg-forest-deep text-champagne border border-forest-deep shadow-sm"
                  : "bg-ivory border border-border text-stone hover:border-forest/50 hover:text-forest-deep"
              )}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Grid count summary + crawlable category links */}
      <div className="mt-5 sm:mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-stone">
        <span>
          Showing {filteredGemstones.length} of {initialGemstones.length} catalogued materials
        </span>
        <div className="flex flex-wrap items-center gap-3 text-[11px]">
          <span className="text-stone/70">Dedicated Hubs:</span>
          <Link href="/gemstones/rough" className="font-medium text-forest hover:underline">
            Rough
          </Link>
          <Link href="/gemstones/cut" className="font-medium text-forest hover:underline">
            Cut
          </Link>
          <Link href="/gemstones/mineral" className="font-medium text-forest hover:underline">
            Minerals
          </Link>
          <Link href="/gemstones/beads" className="font-medium text-forest hover:underline">
            Beads
          </Link>
        </div>
      </div>

      {/* Product Grid */}
      {filteredGemstones.length > 0 ? (
        <div className="mt-8 grid gap-6 sm:gap-8 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {filteredGemstones.map((gem, idx) => (
            <ProductCard key={gem.slug} product={gem} priority={idx === 0} />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-border bg-white p-10 text-center space-y-2">
          <p className="font-heading text-lg font-bold text-forest-deep">
            No Published Gemstones in This Category
          </p>
          <p className="text-xs text-stone">
            Select another category filter or contact our Bangkok trading desk for bespoke sourcing.
          </p>
        </div>
      )}
    </div>
  );
}
