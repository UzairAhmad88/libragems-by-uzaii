import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth/session";
import { canManageGemstones } from "@/lib/auth/permissions";
import { duplicateAdminGemstone } from "@/lib/gemstones/repository";

export const dynamic = "force-dynamic";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const safeId = (id ?? "").trim();
    if (!safeId) {
      return NextResponse.json(
        { success: false, error: "Source product ID is required." },
        { status: 400 }
      );
    }

    const admin = await getCurrentAdmin();
    if (!admin) {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Active administrative session required." },
        { status: 401 }
      );
    }

    if (!canManageGemstones(admin.role)) {
      return NextResponse.json(
        {
          success: false,
          error: `Forbidden. Role '${admin.role}' cannot duplicate gemstone products.`,
        },
        { status: 403 }
      );
    }

    const duplicated = await duplicateAdminGemstone(safeId, admin.id);
    return NextResponse.json({ success: true, gemstone: duplicated }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to duplicate gemstone product.";
    const status = message.includes("not found") ? 404 : 500;
    return NextResponse.json({ success: false, error: message }, { status });
  }
}
