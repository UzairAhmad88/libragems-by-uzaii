import * as React from "react";
import { CATEGORY_IDS } from "@/lib/gemstones/constants";
import { getAdminCategories, getNextGeneratedSku } from "@/lib/gemstones/repository";
import { GemstoneForm } from "@/components/admin/gemstone-form";

export const dynamic = "force-dynamic";

export default async function NewGemstonePage() {
  const [categories, defaultSku] = await Promise.all([
    getAdminCategories(),
    getNextGeneratedSku(CATEGORY_IDS.FACETED_SINGLE_STONES),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl font-medium text-forest-deep">
          Add New Gemstone Product
        </h2>
        <p className="mt-1 text-xs text-stone leading-relaxed">
          Enter specifications, upload actual photography, save a draft, preview the public dossier, and publish to the live catalog.
        </p>
      </div>

      <GemstoneForm
        isEditing={false}
        defaultSku={defaultSku}
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
        }))}
      />
    </div>
  );
}
