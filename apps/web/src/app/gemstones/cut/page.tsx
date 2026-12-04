import type { Metadata } from "next";
import {
  buildMaterialCategoryMetadata,
  MaterialCategoryLanding,
} from "@/components/gemstones/material-category-landing";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMaterialCategoryMetadata("cut");

export default async function CutGemstonesPage() {
  return <MaterialCategoryLanding slug="cut" />;
}
