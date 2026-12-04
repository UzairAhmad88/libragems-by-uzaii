import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getCurrentAdmin } from "@/lib/auth/session";
import { canManageGemstones, hasPermission } from "@/lib/auth/permissions";
import {
  buildGemstoneUpsertInputFromRecord,
  deleteAdminGemstone,
  getAdminGemstoneById,
  patchAdminGemstoneStatus,
  updateAdminGemstone,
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
    // Safe no-op in Vitest
  }
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const safeId = (id ?? "").trim();
    if (!safeId) {
      return NextResponse.json({ success: false, error: "Product ID is required." }, { status: 400 });
    }

    const admin = await getCurrentAdmin();
    if (!admin) {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Active administrative session required." },
        { status: 401 }
      );
    }

    if (!hasPermission(admin.role, "gemstones:read")) {
      return NextResponse.json(
        { success: false, error: `Forbidden. Role '${admin.role}' cannot access product details.` },
        { status: 403 }
      );
    }

    const gemstone = await getAdminGemstoneById(safeId);
    if (!gemstone) {
      return NextResponse.json({ success: false, error: "Product not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, gemstone });
  } catch (err) {
    console.error("[Admin Gemstone GET] Error:", err);
    return NextResponse.json({ success: false, error: "Failed to load gemstone." }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const safeId = (id ?? "").trim();
    if (!safeId) {
      return NextResponse.json({ success: false, error: "Product ID is required." }, { status: 400 });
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
          error: `Forbidden. Role '${admin.role}' cannot modify gemstone products.`,
        },
        { status: 403 }
      );
    }

    let json: Record<string, unknown>;
    try {
      json = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Malformed JSON payload." },
        { status: 400 }
      );
    }

    if (!json || typeof json !== "object" || Array.isArray(json)) {
      return NextResponse.json(
        { success: false, error: "Request payload must be a JSON object." },
        { status: 400 }
      );
    }

    // Quick status / availability update from listing page
    if (json.quickPatch === true) {
      const pub =
        typeof json.publicationStatus === "string" &&
        ["draft", "published", "unpublished"].includes(json.publicationStatus)
          ? (json.publicationStatus as "draft" | "published" | "unpublished")
          : undefined;
      const avail =
        typeof json.availabilityStatus === "string" &&
        ["available", "unavailable", "in_stock", "reserved", "sold", "archived"].includes(
          json.availabilityStatus
        )
          ? (json.availabilityStatus as
              | "available"
              | "unavailable"
              | "in_stock"
              | "reserved"
              | "sold"
              | "archived")
          : undefined;

      if (!pub && !avail) {
        return NextResponse.json(
          { success: false, error: "Provide a valid publicationStatus or availabilityStatus." },
          { status: 400 }
        );
      }

      if (pub === "published") {
        const existing = await getAdminGemstoneById(safeId);
        if (!existing) {
          return NextResponse.json({ success: false, error: "Product not found." }, { status: 404 });
        }
        const candidateInput = buildGemstoneUpsertInputFromRecord({
          ...existing,
          publicationStatus: "published",
        });
        const pubCheck = validateGemstoneForPublish(candidateInput);
        if (!pubCheck.valid) {
          return NextResponse.json(
            {
              success: false,
              error: "Product cannot be published until all required details and at least 1 image are provided.",
              fieldErrors: pubCheck.errors,
            },
            { status: 400 }
          );
        }
      }

      const updated = await patchAdminGemstoneStatus(
        safeId,
        { publicationStatus: pub, availabilityStatus: avail },
        admin.id
      );
      revalidateCatalogueRoutes(updated.slug);
      return NextResponse.json({ success: true, gemstone: updated });
    }

    // Full product update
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

    const updated = await updateAdminGemstone(safeId, parsed.data, admin.id);
    revalidateCatalogueRoutes(updated.slug);
    return NextResponse.json({ success: true, gemstone: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update gemstone product.";
    const status = message.includes("not found") ? 404 : message.includes("Duplicate") ? 409 : 500;
    return NextResponse.json({ success: false, error: message }, { status });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const safeId = (id ?? "").trim();
    if (!safeId) {
      return NextResponse.json({ success: false, error: "Product ID is required." }, { status: 400 });
    }

    const admin = await getCurrentAdmin();
    if (!admin) {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Active administrative session required." },
        { status: 401 }
      );
    }

    if (!hasPermission(admin.role, "gemstones:delete")) {
      return NextResponse.json(
        {
          success: false,
          error: `Forbidden. Role '${admin.role}' does not have delete permission. Use Unpublished or Archived instead.`,
        },
        { status: 403 }
      );
    }

    const existing = await getAdminGemstoneById(safeId);
    const result = await deleteAdminGemstone(safeId, admin.id);
    revalidateCatalogueRoutes(existing?.slug);

    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete gemstone product.";
    const status = message.includes("not found") ? 404 : 500;
    return NextResponse.json({ success: false, error: message }, { status });
  }
}
