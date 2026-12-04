import type { Metadata } from "next";
import {
  buildMaterialCategoryMetadata,
  MaterialCategoryLanding,
} from "@/components/gemstones/material-category-landing";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMaterialCategoryMetadata("mineral");

export default async function MineralSpecimensPage() {
  return <MaterialCategoryLanding slug="mineral" />;
}
