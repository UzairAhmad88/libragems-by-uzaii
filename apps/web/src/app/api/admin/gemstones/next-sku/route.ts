import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/permissions";
import { CATEGORY_IDS } from "@/lib/gemstones/constants";
import { getNextGeneratedSku } from "@/lib/gemstones/repository";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const admin = await getCurrentAdmin();
    if (!admin) {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Active administrative session required." },
        { status: 401 }
      );
    }

    if (!hasPermission(admin.role, "gemstones:read")) {
      return NextResponse.json(
        { success: false, error: `Forbidden. Role '${admin.role}' cannot generate product SKUs.` },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get("categoryId") || CATEGORY_IDS.FACETED_SINGLE_STONES;
    const sku = await getNextGeneratedSku(categoryId);

    return NextResponse.json({ success: true, sku });
  } catch (err) {
    console.error("[Admin Next SKU] Error:", err);
    return NextResponse.json({ success: false, error: "Failed to generate SKU." }, { status: 500 });
  }
}
