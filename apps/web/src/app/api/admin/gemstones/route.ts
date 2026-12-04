import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getCurrentAdmin } from "@/lib/auth/session";
import { canManageGemstones, hasPermission } from "@/lib/auth/permissions";
import {
  createAdminGemstone,
  listAdminGemstones,
} from "@/lib/gemstones/repository";
import {
  gemstoneUpsertSchema,
  validateGemstoneForPublish,
} from "@/lib/gemstones/validation";

export const dynamic = "force-dynamic";

function revalidateCatalogueRoutes(slug?: string) {
  try {
    revalidatePath("/");
    revalidatePath("/gemstones");
    revalidatePath("/gemstones/faceted-single-stones");
    revalidatePath("/gemstones/gemstone-lots");
    revalidatePath("/sitemap.xml");
    if (slug) {
      revalidatePath(`/gemstones/${slug}`);
    }
  } catch {
    // Revalidation throws outside Next request render lifecycle (e.g., Vitest); safe no-op
  }
}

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
        { success: false, error: `Forbidden. Role '${admin.role}' cannot read product inventory.` },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const gemstones = await listAdminGemstones({
      search: searchParams.get("search") || undefined,
      categoryId: searchParams.get("categoryId") || undefined,
      publicationStatus: searchParams.get("publicationStatus") || undefined,
      availabilityStatus: searchParams.get("availabilityStatus") || undefined,
    });

    return NextResponse.json({ success: true, gemstones });
  } catch (err) {
    console.error("[Admin Gemstones GET] Error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to load gemstone inventory." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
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
          error: `Forbidden. Role '${admin.role}' does not have permission to create or edit gemstone products.`,
        },
        { status: 403 }
      );
    }

    let json: unknown;
    try {
      json = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Malformed JSON payload." },
        { status: 400 }
      );
    }

    const parsed = gemstoneUpsertSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Validation failed. Please review the highlighted fields.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    if (parsed.data.publicationStatus === "published") {
      const pubCheck = validateGemstoneForPublish(parsed.data);
      if (!pubCheck.valid) {
        return NextResponse.json(
          {
            success: false,
            error: "Complete all required fields and upload at least 1 photo before publishing.",
            fieldErrors: pubCheck.errors,
          },
          { status: 400 }
        );
      }
    }

    const created = await createAdminGemstone(parsed.data, admin.id);
    revalidateCatalogueRoutes(created.slug);

    return NextResponse.json(
      { success: true, gemstone: created },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create gemstone product.";
    const status = message.includes("Duplicate SKU") ? 409 : 500;
    return NextResponse.json({ success: false, error: message }, { status });
  }
}
