import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { getCurrentAdmin } from "@/lib/auth/session";
import { canManageGemstones } from "@/lib/auth/permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured, isSupabaseConfigured } from "@/lib/supabase/config";
import {
  detectImageMimeType,
  GEMSTONE_STORAGE_BUCKET,
  getExtensionForMimeType,
  MAX_IMAGE_FILE_SIZE_BYTES,
  resolveGemstoneImageUrl,
} from "@/lib/gemstones/constants";
import {
  buildSeoUploadFilename,
  hasUnsafeUploadFilename,
  sanitizeUploadFolderHint,
} from "@/lib/gemstones/image-seo";

export const dynamic = "force-dynamic";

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
          error: `Forbidden. Role '${admin.role}' does not have permission to upload product media.`,
        },
        { status: 403 }
      );
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid multipart form-data upload." },
        { status: 400 }
      );
    }

    const fileEntry = formData.get("file");
    if (!fileEntry || typeof fileEntry === "string" || typeof fileEntry.arrayBuffer !== "function") {
      return NextResponse.json(
        { success: false, error: "An image file field ('file') is required." },
        { status: 400 }
      );
    }

    if (fileEntry.size === 0) {
      return NextResponse.json(
        { success: false, error: "Uploaded file is empty." },
        { status: 400 }
      );
    }

    if (fileEntry.size > MAX_IMAGE_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { success: false, error: "Image exceeds the 10 MB maximum file size limit." },
        { status: 413 }
      );
    }

    const arrayBuf = await fileEntry.arrayBuffer();
    const bytes = new Uint8Array(arrayBuf);
    const verifiedMime = detectImageMimeType(bytes);

    if (!verifiedMime) {
      return NextResponse.json(
        {
          success: false,
          error: "Unsupported or invalid image format. Only authentic JPEG, PNG, and WebP photos are allowed.",
        },
        { status: 400 }
      );
    }

    const rawFileName = String((fileEntry as File).name || "");
    const rawFolderInput = formData.get("folderHint");
    const folderStr = typeof rawFolderInput === "string" ? rawFolderInput : "";

    if (hasUnsafeUploadFilename(rawFileName) || hasUnsafeUploadFilename(folderStr)) {
      return NextResponse.json(
        { success: false, error: "Unsafe filename or storage folder path rejected." },
        { status: 400 }
      );
    }

    const productNameInput = formData.get("productName");
    const viewTypeInput = formData.get("viewType");
    const ext = getExtensionForMimeType(verifiedMime);
    const rawFolder = sanitizeUploadFolderHint(folderStr);
    const uniqueSuffix = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
    const fileName = buildSeoUploadFilename({
      productName: typeof productNameInput === "string" ? productNameInput : undefined,
      viewType: typeof viewTypeInput === "string" ? viewTypeInput : undefined,
      originalFilename: rawFileName || "gemstone",
      extension: ext,
      uniqueSuffix,
    });
    const objectKey = `products/${rawFolder}/${fileName}`;

    if (isSupabaseConfigured()) {
      const adminClient = isSupabaseAdminConfigured() ? createAdminClient() : null;
      if (!adminClient) {
        return NextResponse.json(
          { success: false, error: "Server storage service-role credentials are missing." },
          { status: 500 }
        );
      }

      const { error: uploadError } = await adminClient.storage
        .from(GEMSTONE_STORAGE_BUCKET)
        .upload(objectKey, bytes, {
          contentType: verifiedMime,
          upsert: false,
          cacheControl: "31536000",
        });

      if (uploadError) {
        return NextResponse.json(
          { success: false, error: `Storage upload failed: ${uploadError.message}` },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        storagePath: objectKey,
        publicUrl: resolveGemstoneImageUrl(objectKey),
        mimeType: verifiedMime,
        sizeBytes: fileEntry.size,
      });
    }

    // Local development fallback storage inside public/uploads/gemstones
    const uploadsDir = path.resolve(process.cwd(), "public/uploads/gemstones");
    fs.mkdirSync(uploadsDir, { recursive: true });
    const localFilePath = path.join(uploadsDir, fileName);
    fs.writeFileSync(localFilePath, bytes);

    const publicUrl = `/uploads/gemstones/${fileName}`;
    return NextResponse.json({
      success: true,
      storagePath: publicUrl,
      publicUrl,
      mimeType: verifiedMime,
      sizeBytes: fileEntry.size,
    });
  } catch (err) {
    console.error("[Admin Upload POST] Error:", err);
    return NextResponse.json(
      { success: false, error: "Unexpected error uploading product image." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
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
        { success: false, error: `Forbidden. Role '${admin.role}' cannot delete uploaded media.` },
        { status: 403 }
      );
    }

    let body: { storagePath?: unknown };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: "Malformed JSON payload." }, { status: 400 });
    }

    const storagePath = typeof body.storagePath === "string" ? body.storagePath.trim() : "";
    if (!storagePath || storagePath.includes("..")) {
      return NextResponse.json({ success: false, error: "Invalid storage path." }, { status: 400 });
    }

    if (isSupabaseConfigured() && storagePath.startsWith("products/")) {
      const adminClient = createAdminClient();
      if (adminClient) {
        await adminClient.storage.from(GEMSTONE_STORAGE_BUCKET).remove([storagePath]);
      }
    } else if (!isSupabaseConfigured() && storagePath.startsWith("/uploads/gemstones/")) {
      const fileName = path.basename(storagePath);
      const localPath = path.resolve(process.cwd(), "public/uploads/gemstones", fileName);
      if (fs.existsSync(localPath)) {
        fs.unlinkSync(localPath);
      }
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[Admin Upload DELETE] Error:", err);
    return NextResponse.json({ success: false, error: "Failed to remove image." }, { status: 500 });
  }
}
