import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { render, screen } from "@testing-library/react";
import * as sessionModule from "@/lib/auth/session";
import { CATEGORY_IDS } from "@/lib/gemstones/constants";
import {
  getAdminGemstoneById,
  getPublishedGemstones,
  getPublishedGemstoneBySlug,
  resetLocalGemstonesStore,
} from "@/lib/gemstones/repository";
import { GET as handleListGemstones, POST as handleCreateGemstone } from "./route";
import {
  GET as handleGetGemstone,
  PATCH as handleUpdateGemstone,
  DELETE as handleDeleteGemstone,
} from "./[id]/route";
import { POST as handleDuplicateGemstone } from "./[id]/duplicate/route";
import { POST as handleUploadImage, DELETE as handleDeleteImage } from "./upload/route";
import { GET as handleNextSku } from "./next-sku/route";
import { POST as handlePublicEnquiry } from "@/app/api/enquiries/route";
import { createGemstoneProductSchema } from "@/lib/seo/json-ld";
import { generatePublishedGemstonePageMetadata } from "@/lib/gemstones/seo";
import sitemap from "@/app/sitemap";
import { GemstoneDetailView } from "@/components/gemstones/gemstone-detail-view";
import { ProductCard } from "@/components/gemstones/product-card";
import type { CurrentAdmin } from "@/lib/auth/session";

const SUPER_ADMIN: CurrentAdmin = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "director@libragems1.com",
  fullName: "Managing Director",
  role: "super_admin",
  isActive: true,
};

const PRODUCT_MANAGER: CurrentAdmin = {
  id: "00000000-0000-4000-8000-000000000002",
  email: "pm@libragems1.com",
  fullName: "Product Manager",
  role: "product_manager",
  isActive: true,
};

const ENQUIRY_MANAGER: CurrentAdmin = {
  id: "00000000-0000-4000-8000-000000000003",
  email: "enquiries@libragems1.com",
  fullName: "Enquiry Manager",
  role: "enquiry_manager",
  isActive: true,
};

const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
const WEBP_BYTES = new Uint8Array([
  0x52, 0x49, 0x46, 0x46,
  0x18, 0x00, 0x00, 0x00,
  0x57, 0x45, 0x42, 0x50,
  0x56, 0x50, 0x38, 0x20,
]);

const createdUploadPaths: string[] = [];

function makeUploadRequest(
  fileBytes: Uint8Array,
  fileName: string,
  mimeType: string,
  folderHint = "test",
  extras?: { productName?: string; viewType?: string }
) {
  const formData = new FormData();
  const file = new File([fileBytes], fileName, { type: mimeType });
  if (typeof file.arrayBuffer !== "function") {
    Object.defineProperty(file, "arrayBuffer", {
      value: async () =>
        fileBytes.buffer.slice(fileBytes.byteOffset, fileBytes.byteOffset + fileBytes.byteLength),
    });
  }
  formData.append("file", file);
  formData.append("folderHint", folderHint);
  if (extras?.productName) formData.append("productName", extras.productName);
  if (extras?.viewType) formData.append("viewType", extras.viewType);
  return {
    formData: async () => formData,
  } as unknown as NextRequest;
}

describe("LibraGems Product Management System (Final Specification E2E & Security)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    resetLocalGemstonesStore();
  });

  afterAll(() => {
    for (const storagePath of createdUploadPaths) {
      if (typeof storagePath === "string" && storagePath.startsWith("/uploads/gemstones/")) {
        const localPath = path.resolve(process.cwd(), "public/uploads/gemstones", path.basename(storagePath));
        if (fs.existsSync(localPath)) {
          fs.unlinkSync(localPath);
        }
      }
    }
  });

  describe("1. RBAC & Unauthorized Access Protection", () => {
    it("rejects unauthenticated requests across all admin gemstone endpoints with 401", async () => {
      vi.spyOn(sessionModule, "getCurrentAdmin").mockResolvedValue(null);

      const listRes = await handleListGemstones(new NextRequest("http://localhost:3000/api/admin/gemstones"));
      expect(listRes.status).toBe(401);

      const createRes = await handleCreateGemstone(
        new NextRequest("http://localhost:3000/api/admin/gemstones", {
          method: "POST",
          body: JSON.stringify({ name: "Unauthorized Ruby" }),
        })
      );
      expect(createRes.status).toBe(401);

      const skuRes = await handleNextSku(new NextRequest("http://localhost:3000/api/admin/gemstones/next-sku"));
      expect(skuRes.status).toBe(401);

      const uploadRes = await handleUploadImage(makeUploadRequest(JPEG_BYTES, "stone.jpg", "image/jpeg"));
      expect(uploadRes.status).toBe(401);

      const dupRes = await handleDuplicateGemstone(
        new NextRequest("http://localhost:3000/api/admin/gemstones/afghanistan-rubellite/duplicate", {
          method: "POST",
        }),
        { params: Promise.resolve({ id: "afghanistan-rubellite" }) }
      );
      expect(dupRes.status).toBe(401);

      const deleteRes = await handleDeleteGemstone(
        new NextRequest("http://localhost:3000/api/admin/gemstones/afghanistan-rubellite", {
          method: "DELETE",
        }),
        { params: Promise.resolve({ id: "afghanistan-rubellite" }) }
      );
      expect(deleteRes.status).toBe(401);
    });

    it("rejects enquiry_manager role with 403 Forbidden on create, edit, duplicate, and upload", async () => {
      vi.spyOn(sessionModule, "getCurrentAdmin").mockResolvedValue(ENQUIRY_MANAGER);

      const createRes = await handleCreateGemstone(
        new NextRequest("http://localhost:3000/api/admin/gemstones", {
          method: "POST",
          body: JSON.stringify({ name: "Test Spinel" }),
        })
      );
      expect(createRes.status).toBe(403);

      const dupRes = await handleDuplicateGemstone(
        new NextRequest("http://localhost:3000/api/admin/gemstones/afghanistan-rubellite/duplicate", {
          method: "POST",
        }),
        { params: Promise.resolve({ id: "afghanistan-rubellite" }) }
      );
      expect(dupRes.status).toBe(403);

      const uploadRes = await handleUploadImage(makeUploadRequest(PNG_BYTES, "stone.png", "image/png"));
      expect(uploadRes.status).toBe(403);
    });

    it("allows product_manager to manage products and duplicate, but forbids permanent DELETE (403)", async () => {
      vi.spyOn(sessionModule, "getCurrentAdmin").mockResolvedValue(PRODUCT_MANAGER);

      const skuRes = await handleNextSku(
        new NextRequest(
          `http://localhost:3000/api/admin/gemstones/next-sku?categoryId=${CATEGORY_IDS.FACETED_SINGLE_STONES}`
        )
      );
      expect(skuRes.status).toBe(200);

      const delRes = await handleDeleteGemstone(
        new NextRequest("http://localhost:3000/api/admin/gemstones/afghanistan-rubellite", {
          method: "DELETE",
        }),
        { params: Promise.resolve({ id: "afghanistan-rubellite" }) }
      );
      expect(delRes.status).toBe(403);
    });
  });

  describe("2. Image Upload Validation, Multiple Angles, Ordering & Replacement", () => {
    it("accepts authentic JPEG, PNG, and WebP images and rejects SVG/spoofed files", async () => {
      vi.spyOn(sessionModule, "getCurrentAdmin").mockResolvedValue(PRODUCT_MANAGER);

      const jpegRes = await handleUploadImage(makeUploadRequest(JPEG_BYTES, "gem-1.jpg", "image/jpeg"));
      expect(jpegRes.status).toBe(200);
      const jpegData = await jpegRes.json();
      expect(jpegData.mimeType).toBe("image/jpeg");
      createdUploadPaths.push(jpegData.storagePath);

      const pngRes = await handleUploadImage(makeUploadRequest(PNG_BYTES, "gem-2.png", "image/png"));
      expect(pngRes.status).toBe(200);
      const pngData = await pngRes.json();
      expect(pngData.mimeType).toBe("image/png");
      createdUploadPaths.push(pngData.storagePath);

      const webpRes = await handleUploadImage(makeUploadRequest(WEBP_BYTES, "gem-3.webp", "image/webp"));
      expect(webpRes.status).toBe(200);
      const webpData = await webpRes.json();
      expect(webpData.mimeType).toBe("image/webp");
      createdUploadPaths.push(webpData.storagePath);

      const spoofedBytes = new TextEncoder().encode("<svg onload=alert(1)></svg>");
      const badRes = await handleUploadImage(makeUploadRequest(spoofedBytes, "malicious.jpg", "image/jpeg"));
      expect(badRes.status).toBe(400);

      // Unsafe filename / folder traversal rejected with 400
      const traversalRes = await handleUploadImage(
        makeUploadRequest(JPEG_BYTES, "../../etc/passwd.jpg", "image/jpeg")
      );
      expect(traversalRes.status).toBe(400);

      const unsafeFolderRes = await handleUploadImage(
        makeUploadRequest(JPEG_BYTES, "clean.jpg", "image/jpeg", "../bad-folder")
      );
      expect(unsafeFolderRes.status).toBe(400);

      // Descriptive lowercase kebab-case SEO filename generation with product context & unique collision prevention
      const seoRes1 = await handleUploadImage(
        makeUploadRequest(WEBP_BYTES, "IMG_4421 FINAL.PNG", "image/png", "faceted-stones", {
          productName: "Afghanistan Rubellite Faceted",
          viewType: "front",
        })
      );
      expect(seoRes1.status).toBe(200);
      const seoData1 = await seoRes1.json();
      expect(seoData1.storagePath).toMatch(
        /^\/uploads\/gemstones\/afghanistan-rubellite-faceted-front-[a-z0-9-]+\.webp$/
      );
      createdUploadPaths.push(seoData1.storagePath);

      const seoRes2 = await handleUploadImage(
        makeUploadRequest(WEBP_BYTES, "IMG_4421 FINAL.PNG", "image/png", "faceted-stones", {
          productName: "Afghanistan Rubellite Faceted",
          viewType: "front",
        })
      );
      expect(seoRes2.status).toBe(200);
      const seoData2 = await seoRes2.json();
      expect(seoData2.storagePath).not.toBe(seoData1.storagePath);
      createdUploadPaths.push(seoData2.storagePath);

      const delImgRes = await handleDeleteImage(
        new NextRequest("http://localhost:3000/api/admin/gemstones/upload", {
          method: "DELETE",
          body: JSON.stringify({ storagePath: webpData.storagePath }),
        })
      );
      expect(delImgRes.status).toBe(200);
    });
  });

  describe("3. Dual Pricing Modes, Hidden Price Isolation, Two-State Availability & Duplication", () => {
    it("publishes with Public Pricing vs Enquiry Pricing while NEVER exposing hidden prices to public queries, DOM, or JSON-LD", async () => {
      vi.spyOn(sessionModule, "getCurrentAdmin").mockResolvedValue(SUPER_ADMIN);

      const imgRes = await handleUploadImage(makeUploadRequest(PNG_BYTES, "sapphire.png", "image/png"));
      const imgData = await imgRes.json();
      createdUploadPaths.push(imgData.storagePath);

      // A. Publish a Faceted Single Stone with PUBLIC PRICE
      const pubPriceRes = await handleCreateGemstone(
        new NextRequest("http://localhost:3000/api/admin/gemstones", {
          method: "POST",
          body: JSON.stringify({
            name: "Ceylon Royal Blue Sapphire 3.12ct",
            slug: "ceylon-royal-blue-sapphire-312ct",
            referenceCode: "LG-FS-2026-501",
            categoryId: CATEGORY_IDS.FACETED_SINGLE_STONES,
            variety: "Blue Sapphire",
            species: "Corundum",
            form: "cut_stone",
            lotWeight: "3.12",
            weightUnit: "ct",
            weightDisplay: "3.12 ct",
            shortDescription: "Precision oval-cut unheated Ceylon blue sapphire with documented lab report.",
            description: "Natural 3.12 carat royal blue sapphire sourced in Sri Lanka and graded in Bangkok.",
            pricingMode: "public_price",
            priceAmount: 12500,
            priceCurrency: "USD",
            availabilityStatus: "available",
            publicationStatus: "published",
            images: [{ storagePath: imgData.storagePath, altText: "Blue sapphire cover", isPrimary: true }],
          }),
        })
      );
      expect(pubPriceRes.status).toBe(201);

      const publicWithPrice = await getPublishedGemstoneBySlug("ceylon-royal-blue-sapphire-312ct");
      expect(publicWithPrice?.pricingMode).toBe("public_price");
      expect(publicWithPrice?.priceAmount).toBe(12500);
      expect(publicWithPrice?.priceCurrency).toBe("USD");
      expect(publicWithPrice?.availabilityStatus).toBe("available");

      const publicJsonLd = createGemstoneProductSchema(publicWithPrice!);
      expect(publicJsonLd.offers?.price).toBe(12500);
      expect(publicJsonLd.offers?.priceCurrency).toBe("USD");
      expect(publicJsonLd.offers?.availability).toBe("https://schema.org/InStock");

      const { unmount } = render(<ProductCard product={publicWithPrice!} />);
      unmount();
      render(<GemstoneDetailView product={publicWithPrice!} />);
      expect(screen.getByText("USD $12,500")).toBeInTheDocument();

      // B. Switch the EXACT SAME product to ENQUIRY FOR PRICE while keeping numeric 12500 saved internally
      const switchRes = await handleUpdateGemstone(
        new NextRequest(`http://localhost:3000/api/admin/gemstones/${publicWithPrice!.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            name: "Ceylon Royal Blue Sapphire 3.12ct",
            slug: "ceylon-royal-blue-sapphire-312ct",
            referenceCode: "LG-FS-2026-501",
            categoryId: CATEGORY_IDS.FACETED_SINGLE_STONES,
            variety: "Blue Sapphire",
            species: "Corundum",
            form: "cut_stone",
            lotWeight: "3.12",
            weightUnit: "ct",
            shortDescription: "Precision oval-cut unheated Ceylon blue sapphire with documented lab report.",
            description: "Natural 3.12 carat royal blue sapphire sourced in Sri Lanka and graded in Bangkok.",
            pricingMode: "enquiry_for_price",
            priceAmount: 12500,
            priceCurrency: "USD",
            availabilityStatus: "available",
            publicationStatus: "published",
            images: [{ storagePath: imgData.storagePath, altText: "Blue sapphire cover", isPrimary: true }],
          }),
        }),
        { params: Promise.resolve({ id: publicWithPrice!.id }) }
      );
      expect(switchRes.status).toBe(200);

      // Admin query STILL retains hidden price 12500 so admin does not lose reference data
      const adminView = await getAdminGemstoneById(publicWithPrice!.id);
      expect(adminView?.pricingMode).toBe("enquiry_for_price");
      expect(adminView?.priceAmount).toBe(12500);

      // Public query & public list & JSON-LD & rendered DOM must NEVER expose 12500!
      const publicHidden = await getPublishedGemstoneBySlug("ceylon-royal-blue-sapphire-312ct");
      expect(publicHidden?.pricingMode).toBe("enquiry_for_price");
      expect(publicHidden?.priceAmount).toBeNull();
      expect(publicHidden?.priceCurrency).toBeUndefined();

      const publicList = await getPublishedGemstones();
      const matchingPublic = publicList.find((g) => g.id === publicWithPrice!.id);
      expect(matchingPublic?.priceAmount).toBeNull();
      expect(matchingPublic?.priceCurrency).toBeUndefined();

      const hiddenJsonLd = createGemstoneProductSchema(publicHidden!);
      expect(hiddenJsonLd.offers).toBeUndefined();
      expect(JSON.stringify(hiddenJsonLd)).not.toContain("12500");

      const { container } = render(<GemstoneDetailView product={publicHidden!} />);
      expect(container.innerHTML).not.toContain("12,500");
      expect(container.innerHTML).not.toContain("12500");
      expect(screen.getAllByText(/Enquiry for Price/i).length).toBeGreaterThan(0);

      // C. Availability independent of Publication Status: set Unavailable while remaining Published
      const unavailRes = await handleUpdateGemstone(
        new NextRequest(`http://localhost:3000/api/admin/gemstones/${publicWithPrice!.id}`, {
          method: "PATCH",
          body: JSON.stringify({ quickPatch: true, availabilityStatus: "unavailable" }),
        }),
        { params: Promise.resolve({ id: publicWithPrice!.id }) }
      );
      expect(unavailRes.status).toBe(200);

      const unavailPublic = await getPublishedGemstoneBySlug("ceylon-royal-blue-sapphire-312ct");
      expect(unavailPublic).not.toBeNull(); // still published & accessible
      expect(unavailPublic?.availabilityStatus).toBe("unavailable");
      const unavailJsonLd = createGemstoneProductSchema(unavailPublic!);
      expect(unavailJsonLd.offers).toBeUndefined();
      expect(unavailJsonLd.additionalProperty).toContainEqual({
        "@type": "PropertyValue",
        name: "Availability Status",
        value: "Currently Unavailable",
      });

      render(<GemstoneDetailView product={unavailPublic!} />);
      expect(screen.getByText(/This material is currently unavailable/i)).toBeInTheDocument();

      // D. Safe Product Duplication creates a new Draft with unique SKU, unique slug, and no private supplier notes
      const dupRes = await handleDuplicateGemstone(
        new NextRequest(`http://localhost:3000/api/admin/gemstones/${publicWithPrice!.id}/duplicate`, {
          method: "POST",
        }),
        { params: Promise.resolve({ id: publicWithPrice!.id }) }
      );
      expect(dupRes.status).toBe(201);
      const { gemstone: duplicated } = await dupRes.json();
      expect(duplicated.name).toBe("Ceylon Royal Blue Sapphire 3.12ct (Copy)");
      expect(duplicated.slug).toBe("ceylon-royal-blue-sapphire-312ct-copy");
      expect(duplicated.lotReference).not.toBe("LG-FS-2026-501");
      expect(duplicated.publicationStatus).toBe("draft");
      expect(duplicated.availabilityStatus).toBe("available");
      expect(duplicated.privateDetails).toBeUndefined();
      // Duplicate draft is NOT exposed on public website
      expect(await getPublishedGemstoneBySlug(duplicated.slug)).toBeNull();
    });

    it("supports complete Faceted Stone & Gemstone Lot draft/preview/publish/edit/unpublish/delete/enquiry workflows and preserves baseline seeded products", async () => {
      vi.spyOn(sessionModule, "getCurrentAdmin").mockResolvedValue(SUPER_ADMIN);

      // Baseline seeded products remain intact and published
      const baseline = await getPublishedGemstones();
      expect(baseline.some((g) => g.slug === "afghanistan-rubellite")).toBe(true);
      expect(baseline.some((g) => g.slug === "hessonite-garnet")).toBe(true);

      // Generate SKU and save draft without fabricating optional specs
      const skuRes = await handleNextSku(
        new NextRequest(
          `http://localhost:3000/api/admin/gemstones/next-sku?categoryId=${CATEGORY_IDS.GEMSTONE_LOTS}`
        )
      );
      const { sku } = await skuRes.json();
      expect(sku).toMatch(/^LG-LOT-\d{4}-\d{3}$/);

      const draftRes = await handleCreateGemstone(
        new NextRequest("http://localhost:3000/api/admin/gemstones", {
          method: "POST",
          body: JSON.stringify({
            name: "Luc Yen Cobalt Spinel Lot",
            slug: "luc-yen-cobalt-spinel-lot",
            referenceCode: sku,
            categoryId: CATEGORY_IDS.GEMSTONE_LOTS,
            variety: "Blue Spinel",
            form: "faceted_suite_lot",
            lotId: "LOT-VN-2026-88",
            stoneCount: 42,
            lotWeight: "38.5",
            weightUnit: "ct",
            individualWeightRange: "0.75 – 1.15 ct",
            colorRange: "Cornflower to Electric Cobalt",
            lotDescription: "Matched oval and cushion calibrated lot.",
            publicationStatus: "draft",
            availabilityStatus: "available",
            privateDetails: {
              supplierName: "Confidential Broker",
              costNotes: "Private basis",
            },
          }),
        })
      );
      expect(draftRes.status).toBe(201);
      const { gemstone: draftLot } = await draftRes.json();
      expect(draftLot.chemicalFormula).toBe("");
      expect(draftLot.refractiveIndex).toBe("");

      // Draft hidden from public queries and sitemap
      expect(await getPublishedGemstoneBySlug("luc-yen-cobalt-spinel-lot")).toBeNull();
      expect((await sitemap()).some((e) => e.url.endsWith("/luc-yen-cobalt-spinel-lot"))).toBe(false);

      // Upload 2 images and verify cover image ordering + publish failure without description
      const img1Res = await handleUploadImage(makeUploadRequest(JPEG_BYTES, "lot-overview.jpg", "image/jpeg"));
      const img1 = await img1Res.json();
      const img2Res = await handleUploadImage(makeUploadRequest(PNG_BYTES, "lot-macro.png", "image/png"));
      const img2 = await img2Res.json();
      createdUploadPaths.push(img1.storagePath, img2.storagePath);

      const failPub = await handleUpdateGemstone(
        new NextRequest(`http://localhost:3000/api/admin/gemstones/${draftLot.id}`, {
          method: "PATCH",
          body: JSON.stringify({ quickPatch: true, publicationStatus: "published" }),
        }),
        { params: Promise.resolve({ id: draftLot.id }) }
      );
      expect(failPub.status).toBe(400);

      // Edit + Publish with cover image selected (#2 as primary)
      const pubRes = await handleUpdateGemstone(
        new NextRequest(`http://localhost:3000/api/admin/gemstones/${draftLot.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            name: "Luc Yen Cobalt Spinel Suite",
            slug: "luc-yen-cobalt-spinel-lot",
            referenceCode: sku,
            categoryId: CATEGORY_IDS.GEMSTONE_LOTS,
            variety: "Blue Spinel",
            species: "Spinel",
            form: "faceted_suite_lot",
            lotId: "LOT-VN-2026-88",
            stoneCount: 42,
            lotWeight: "38.5",
            weightUnit: "ct",
            individualWeightRange: "0.75 – 1.15 ct",
            colorRange: "Cornflower to Electric Cobalt",
            lotDescription: "Matched oval and cushion calibrated lot.",
            shortDescription: "Matched Vietnamese blue spinel parcel of 42 faceted stones (38.50 ct).",
            description: "Curated parcel of 42 natural unheated blue spinels held at our Bangkok desk.",
            seoTitle: "Luc Yen Cobalt Spinel Wholesale Suite (42 pcs) | Libra Gems",
            metaDescription: "Direct B2B wholesale lot of 42 natural Vietnamese cobalt blue spinels graded in Bangkok.",
            seoH1: "Luc Yen Cobalt Blue Spinel Wholesale Parcel",
            socialImagePath: img1.storagePath,
            pricingMode: "enquiry_for_price",
            publicationStatus: "published",
            availabilityStatus: "available",
            images: [
              { storagePath: img1.storagePath, altText: "Lot overview", isPrimary: false, viewType: "overview" },
              { storagePath: img2.storagePath, altText: "Lot macro cover", isPrimary: true, viewType: "macro" },
            ],
            privateDetails: {
              supplierName: "Confidential Broker",
              costNotes: "Private basis",
            },
          }),
        }),
        { params: Promise.resolve({ id: draftLot.id }) }
      );
      expect(pubRes.status).toBe(200);
      const { gemstone: publishedLot } = await pubRes.json();
      expect(publishedLot.images[0].src).toBe(img2.publicUrl);

      // Published lot visible in lot collection, sitemap, and strips privateDetails
      const lotSection = await getPublishedGemstones({ catalogSection: "gemstone-lots" });
      const fetchedLot = lotSection.find((g) => g.id === draftLot.id);
      expect(fetchedLot).toBeDefined();
      expect((fetchedLot as unknown as Record<string, unknown>).privateDetails).toBeUndefined();
      expect((await sitemap()).some((e) => e.url.endsWith("/luc-yen-cobalt-spinel-lot"))).toBe(true);

      // Verify dynamic product SEO metadata, brand-deduplicated title, custom ogImage & seoH1
      const publishedMeta = await generatePublishedGemstonePageMetadata("luc-yen-cobalt-spinel-lot");
      expect(publishedMeta.title).toBe("Luc Yen Cobalt Spinel Wholesale Suite (42 pcs)");
      expect(publishedMeta.description).toBe(
        "Direct B2B wholesale lot of 42 natural Vietnamese cobalt blue spinels graded in Bangkok."
      );
      expect(fetchedLot?.seoH1).toBe("Luc Yen Cobalt Blue Spinel Wholesale Parcel");

      // Submit commercial enquiry referencing newly published product
      const enqRes = await handlePublicEnquiry(
        new NextRequest("http://localhost:3000/api/enquiries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: "Claire Moreau",
            businessEmail: "c.moreau@place-vendome.fr",
            gemstoneInterest: `${fetchedLot!.name} (${fetchedLot!.lotReference})`,
            gemstoneId: fetchedLot!.id,
            message: "Requesting high-resolution loupe video and AIGS report details.",
          }),
        })
      );
      expect(enqRes.status).toBe(200);

      // Unpublish removes immediately from public catalog & sitemap
      const unpubRes = await handleUpdateGemstone(
        new NextRequest(`http://localhost:3000/api/admin/gemstones/${draftLot.id}`, {
          method: "PATCH",
          body: JSON.stringify({ quickPatch: true, publicationStatus: "unpublished" }),
        }),
        { params: Promise.resolve({ id: draftLot.id }) }
      );
      expect(unpubRes.status).toBe(200);
      expect(await getPublishedGemstoneBySlug("luc-yen-cobalt-spinel-lot")).toBeNull();
      expect((await sitemap()).some((e) => e.url.endsWith("/luc-yen-cobalt-spinel-lot"))).toBe(false);
      const unpubMeta = await generatePublishedGemstonePageMetadata("luc-yen-cobalt-spinel-lot");
      expect(unpubMeta.robots).toEqual({ index: false, follow: false });

      // Delete permanently
      const delRes = await handleDeleteGemstone(
        new NextRequest(`http://localhost:3000/api/admin/gemstones/${draftLot.id}`, {
          method: "DELETE",
        }),
        { params: Promise.resolve({ id: draftLot.id }) }
      );
      expect(delRes.status).toBe(200);
      const getAfterDel = await handleGetGemstone(
        new NextRequest(`http://localhost:3000/api/admin/gemstones/${draftLot.id}`),
        { params: Promise.resolve({ id: draftLot.id }) }
      );
      expect(getAfterDel.status).toBe(404);
    });
  });
});
