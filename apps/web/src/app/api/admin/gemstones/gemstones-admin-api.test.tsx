import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";
import { render, screen } from "@testing-library/react";
import * as sessionModule from "@/lib/auth/session";
import { CATEGORY_IDS } from "@/lib/gemstones/constants";
import {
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
import { POST as handleUploadImage, DELETE as handleDeleteImage } from "./upload/route";
import { GET as handleNextSku } from "./next-sku/route";
import { POST as handlePublicEnquiry } from "@/app/api/enquiries/route";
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

// Valid minimal image byte sequences matching real magic headers
const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
const WEBP_BYTES = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, // RIFF
  0x18, 0x00, 0x00, 0x00,
  0x57, 0x45, 0x42, 0x50, // WEBP
  0x56, 0x50, 0x38, 0x20,
]);

const createdUploadPaths: string[] = [];

function makeUploadRequest(fileBytes: Uint8Array, fileName: string, mimeType: string, folderHint = "test") {
  const formData = new FormData();
  const file = new File([fileBytes], fileName, { type: mimeType });
  if (typeof file.arrayBuffer !== "function") {
    Object.defineProperty(file, "arrayBuffer", {
      value: async () => fileBytes.buffer.slice(fileBytes.byteOffset, fileBytes.byteOffset + fileBytes.byteLength),
    });
  }
  formData.append("file", file);
  formData.append("folderHint", folderHint);
  return {
    formData: async () => formData,
  } as unknown as NextRequest;
}

describe("LibraGems Product Management System (E2E Workflow & RBAC)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    resetLocalGemstonesStore();
  });

  afterAll(() => {
    // Clean up any temporary test files written to local fallback public/uploads/gemstones
    for (const storagePath of createdUploadPaths) {
      if (typeof storagePath === "string" && storagePath.startsWith("/uploads/gemstones/")) {
        const localPath = path.resolve(process.cwd(), "public/uploads/gemstones", path.basename(storagePath));
        if (fs.existsSync(localPath)) {
          fs.unlinkSync(localPath);
        }
      }
    }
  });

  describe("RBAC & Security Enforcement", () => {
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

      const deleteRes = await handleDeleteGemstone(
        new NextRequest("http://localhost:3000/api/admin/gemstones/afghanistan-rubellite", { method: "DELETE" }),
        { params: Promise.resolve({ id: "afghanistan-rubellite" }) }
      );
      expect(deleteRes.status).toBe(401);
    });

    it("rejects enquiry_manager role with 403 Forbidden on gemstone write, upload, and delete", async () => {
      vi.spyOn(sessionModule, "getCurrentAdmin").mockResolvedValue(ENQUIRY_MANAGER);

      const createRes = await handleCreateGemstone(
        new NextRequest("http://localhost:3000/api/admin/gemstones", {
          method: "POST",
          body: JSON.stringify({ name: "Test Spinel" }),
        })
      );
      expect(createRes.status).toBe(403);

      const uploadRes = await handleUploadImage(makeUploadRequest(PNG_BYTES, "stone.png", "image/png"));
      expect(uploadRes.status).toBe(403);

      const patchRes = await handleUpdateGemstone(
        new NextRequest("http://localhost:3000/api/admin/gemstones/afghanistan-rubellite", {
          method: "PATCH",
          body: JSON.stringify({ quickPatch: true, availabilityStatus: "reserved" }),
        }),
        { params: Promise.resolve({ id: "afghanistan-rubellite" }) }
      );
      expect(patchRes.status).toBe(403);
    });

    it("allows product_manager to create/edit/upload, but forbids permanent DELETE (403)", async () => {
      vi.spyOn(sessionModule, "getCurrentAdmin").mockResolvedValue(PRODUCT_MANAGER);

      const skuRes = await handleNextSku(
        new NextRequest(
          `http://localhost:3000/api/admin/gemstones/next-sku?categoryId=${CATEGORY_IDS.FACETED_SINGLE_STONES}`
        )
      );
      expect(skuRes.status).toBe(200);
      const skuJson = await skuRes.json();
      expect(skuJson.sku).toMatch(/^LG-FS-\d{4}-\d{3}$/);

      const delRes = await handleDeleteGemstone(
        new NextRequest("http://localhost:3000/api/admin/gemstones/afghanistan-rubellite", { method: "DELETE" }),
        { params: Promise.resolve({ id: "afghanistan-rubellite" }) }
      );
      expect(delRes.status).toBe(403);
    });
  });

  describe("Image Upload Validation & Multi-Image Ordering", () => {
    it("accepts authentic JPEG, PNG, and WebP images and rejects SVG/script spoofed files", async () => {
      vi.spyOn(sessionModule, "getCurrentAdmin").mockResolvedValue(PRODUCT_MANAGER);

      const jpegRes = await handleUploadImage(makeUploadRequest(JPEG_BYTES, "gem-1.jpg", "image/jpeg"));
      expect(jpegRes.status).toBe(200);
      const jpegData = await jpegRes.json();
      expect(jpegData.success).toBe(true);
      expect(jpegData.mimeType).toBe("image/jpeg");
      expect(jpegData.publicUrl).toMatch(/^\/uploads\/gemstones\/.+\.jpg$/);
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

      // Spoofed SVG disguised as JPEG must be rejected by magic-byte inspection
      const spoofedBytes = new TextEncoder().encode("<svg onload=alert(1)></svg>");
      const badRes = await handleUploadImage(makeUploadRequest(spoofedBytes, "malicious.jpg", "image/jpeg"));
      expect(badRes.status).toBe(400);
      const badJson = await badRes.json();
      expect(badJson.error).toContain("JPEG, PNG, and WebP");

      // Clean delete upload endpoint works
      const delImgRes = await handleDeleteImage(
        new NextRequest("http://localhost:3000/api/admin/gemstones/upload", {
          method: "DELETE",
          body: JSON.stringify({ storagePath: webpData.storagePath }),
        })
      );
      expect(delImgRes.status).toBe(200);
    });
  });

  describe("Complete Lifecycle: Draft, Preview, Publish, Edit, Availability, Unpublish, Delete & Enquiry", () => {
    it("supports Faceted Single Stone draft creation without fake specs, preview isolation, cover selection, publish, availability transitions, unpublish, and deletion", async () => {
      vi.spyOn(sessionModule, "getCurrentAdmin").mockResolvedValue(SUPER_ADMIN);

      // 1. Generate next SKU for Faceted Single Stone
      const skuRes = await handleNextSku(
        new NextRequest(
          `http://localhost:3000/api/admin/gemstones/next-sku?categoryId=${CATEGORY_IDS.FACETED_SINGLE_STONES}`
        )
      );
      const { sku } = await skuRes.json();
      expect(sku).toMatch(/^LG-FS-\d{4}-\d{3}$/);

      // 2. Save DRAFT with optional specs intentionally left blank (zero fabrication)
      const draftRes = await handleCreateGemstone(
        new NextRequest("http://localhost:3000/api/admin/gemstones", {
          method: "POST",
          body: JSON.stringify({
            name: "Mogok Pigeon Blood Ruby 2.45ct",
            slug: "mogok-pigeon-blood-ruby-245ct",
            referenceCode: sku,
            categoryId: CATEGORY_IDS.FACETED_SINGLE_STONES,
            variety: "Ruby",
            species: "Corundum",
            form: "cut_stone",
            lotWeight: "2.45",
            weightUnit: "ct",
            weightDisplay: "2.45 ct",
            cutStyle: "Cushion Mixed Cut",
            colorTone: "Vivid Crimson Red",
            originCountry: "Myanmar",
            importedFrom: "Myanmar",
            publicationStatus: "draft",
            availabilityStatus: "in_stock",
            privateDetails: {
              supplierName: "Secret Burmese Syndicate Ltd",
              costNotes: "$4,200/ct net cost",
            },
          }),
        })
      );
      expect(draftRes.status).toBe(201);
      const { gemstone: draftProduct } = await draftRes.json();
      expect(draftProduct.publicationStatus).toBe("draft");
      expect(draftProduct.chemicalFormula).toBe("");
      expect(draftProduct.refractiveIndex).toBe("");
      expect(draftProduct.privateDetails?.supplierName).toBe("Secret Burmese Syndicate Ltd");

      // 3. Draft must NOT appear in public catalog, public slug lookup, or sitemap
      expect(await getPublishedGemstoneBySlug("mogok-pigeon-blood-ruby-245ct")).toBeNull();
      const pubListWhileDraft = await getPublishedGemstones();
      expect(pubListWhileDraft.some((g) => g.slug === "mogok-pigeon-blood-ruby-245ct")).toBe(false);
      const sitemapWhileDraft = await sitemap();
      expect(sitemapWhileDraft.some((e) => e.url.endsWith("/mogok-pigeon-blood-ruby-245ct"))).toBe(false);

      // 4. Preview renders the draft via GemstoneDetailView without fabricating blank specs
      render(<GemstoneDetailView product={draftProduct} previewMode={true} />);
      expect(
        screen.getByRole("heading", { name: "Mogok Pigeon Blood Ruby 2.45ct" })
      ).toBeInTheDocument();
      expect(screen.getByText(/Live Public Presentation Preview/i)).toBeInTheDocument();
      expect(screen.queryByText(/Secret Burmese Syndicate/i)).not.toBeInTheDocument();

      // 5. Attempting to publish the draft WITHOUT photos or descriptions fails with 400
      const failPublishRes = await handleUpdateGemstone(
        new NextRequest(`http://localhost:3000/api/admin/gemstones/${draftProduct.id}`, {
          method: "PATCH",
          body: JSON.stringify({ quickPatch: true, publicationStatus: "published" }),
        }),
        { params: Promise.resolve({ id: draftProduct.id }) }
      );
      expect(failPublishRes.status).toBe(400);
      const failPublishJson = await failPublishRes.json();
      expect(failPublishJson.fieldErrors.images).toBeDefined();

      // 6. Upload 2 images and select the 2nd image as cover (isPrimary: true)
      const img1Res = await handleUploadImage(makeUploadRequest(JPEG_BYTES, "ruby-side.jpg", "image/jpeg"));
      const img1 = await img1Res.json();
      const img2Res = await handleUploadImage(makeUploadRequest(PNG_BYTES, "ruby-table.png", "image/png"));
      const img2 = await img2Res.json();
      createdUploadPaths.push(img1.storagePath, img2.storagePath);

      // 7. Edit & Publish with real images and required details
      const publishRes = await handleUpdateGemstone(
        new NextRequest(`http://localhost:3000/api/admin/gemstones/${draftProduct.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            name: "Mogok Unheated Ruby 2.45ct",
            slug: "mogok-pigeon-blood-ruby-245ct",
            referenceCode: sku,
            categoryId: CATEGORY_IDS.FACETED_SINGLE_STONES,
            variety: "Ruby",
            species: "Corundum",
            form: "cut_stone",
            lotWeight: "2.45",
            weightUnit: "ct",
            weightDisplay: "2.45 ct",
            shortDescription: "Natural unheated Mogok ruby showing balanced crystal brilliance and vivid crimson saturation.",
            description: "Natural unheated 2.45 carat Mogok ruby faceted in Bangkok with clean table symmetry and documented provenance.",
            priceAmount: 18500,
            priceCurrency: "USD",
            isPriceVisible: true,
            enquiryOnly: false,
            publicationStatus: "published",
            availabilityStatus: "in_stock",
            images: [
              { storagePath: img1.storagePath, altText: "Ruby side profile", isPrimary: false, viewType: "pavilion" },
              { storagePath: img2.storagePath, altText: "Ruby crown table cover", isPrimary: true, viewType: "table" },
            ],
            privateDetails: {
              supplierName: "Secret Burmese Syndicate Ltd",
              costNotes: "$4,200/ct net cost",
            },
          }),
        }),
        { params: Promise.resolve({ id: draftProduct.id }) }
      );
      expect(publishRes.status).toBe(200);
      const { gemstone: publishedProduct } = await publishRes.json();
      expect(publishedProduct.publicationStatus).toBe("published");
      // Primary image (img2) must be ordered first
      expect(publishedProduct.images[0].src).toBe(img2.publicUrl);

      // 8. Verify publicly visible & private details are strictly omitted from public queries
      const publicFetched = await getPublishedGemstoneBySlug("mogok-pigeon-blood-ruby-245ct");
      expect(publicFetched).not.toBeNull();
      expect(publicFetched?.name).toBe("Mogok Unheated Ruby 2.45ct");
      expect(publicFetched?.images[0].src).toBe(img2.publicUrl);
      expect((publicFetched as unknown as Record<string, unknown>).privateDetails).toBeUndefined();

      const singleStoneList = await getPublishedGemstones({ catalogSection: "faceted-single-stones" });
      expect(singleStoneList.some((g) => g.id === draftProduct.id)).toBe(true);

      const liveSitemap = await sitemap();
      expect(liveSitemap.some((e) => e.url.endsWith("/mogok-pigeon-blood-ruby-245ct"))).toBe(true);

      // 9. Change availability to Reserved then Sold and verify clear UI badges
      const reservedRes = await handleUpdateGemstone(
        new NextRequest(`http://localhost:3000/api/admin/gemstones/${draftProduct.id}`, {
          method: "PATCH",
          body: JSON.stringify({ quickPatch: true, availabilityStatus: "reserved" }),
        }),
        { params: Promise.resolve({ id: draftProduct.id }) }
      );
      const { gemstone: reservedProduct } = await reservedRes.json();
      render(<ProductCard product={reservedProduct} />);
      expect(screen.getAllByText(/Reserved/i).length).toBeGreaterThan(0);

      const soldRes = await handleUpdateGemstone(
        new NextRequest(`http://localhost:3000/api/admin/gemstones/${draftProduct.id}`, {
          method: "PATCH",
          body: JSON.stringify({ quickPatch: true, availabilityStatus: "sold" }),
        }),
        { params: Promise.resolve({ id: draftProduct.id }) }
      );
      const { gemstone: soldProduct } = await soldRes.json();
      render(<GemstoneDetailView product={soldProduct} />);
      expect(screen.getByText(/This material has been sold/i)).toBeInTheDocument();

      // 10. Submit an enquiry linked to this newly created product ID & name
      const enquiryRes = await handlePublicEnquiry(
        new NextRequest("http://localhost:3000/api/enquiries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: "Claire Moreau",
            businessEmail: "c.moreau@place-vendome.fr",
            companyName: "Maison Moreau Paris",
            gemstoneInterest: `${publishedProduct.name} (${publishedProduct.lotReference})`,
            gemstoneId: publishedProduct.id,
            message: "Requesting high-resolution loupe video and AIGS report availability.",
          }),
        })
      );
      expect(enquiryRes.status).toBe(200);
      const enquiryJson = await enquiryRes.json();
      expect(enquiryJson.success).toBe(true);
      expect(enquiryJson.referenceNumber).toMatch(/^ENQ-\d{4}-\d{5}$/);

      // 11. Unpublish product -> disappears immediately from public catalog, detail query & sitemap
      const unpubRes = await handleUpdateGemstone(
        new NextRequest(`http://localhost:3000/api/admin/gemstones/${draftProduct.id}`, {
          method: "PATCH",
          body: JSON.stringify({ quickPatch: true, publicationStatus: "unpublished" }),
        }),
        { params: Promise.resolve({ id: draftProduct.id }) }
      );
      expect(unpubRes.status).toBe(200);
      expect(await getPublishedGemstoneBySlug("mogok-pigeon-blood-ruby-245ct")).toBeNull();
      const postUnpubSitemap = await sitemap();
      expect(postUnpubSitemap.some((e) => e.url.endsWith("/mogok-pigeon-blood-ruby-245ct"))).toBe(false);

      // 12. Delete product (super_admin) -> gone from admin inventory too
      const delRes = await handleDeleteGemstone(
        new NextRequest(`http://localhost:3000/api/admin/gemstones/${draftProduct.id}`, {
          method: "DELETE",
        }),
        { params: Promise.resolve({ id: draftProduct.id }) }
      );
      expect(delRes.status).toBe(200);

      const getDeletedRes = await handleGetGemstone(
        new NextRequest(`http://localhost:3000/api/admin/gemstones/${draftProduct.id}`),
        { params: Promise.resolve({ id: draftProduct.id }) }
      );
      expect(getDeletedRes.status).toBe(404);
    });

    it("supports Gemstone Lot creation with lotId, stoneCount, individualWeightRange, colorRange, and lotDescription", async () => {
      vi.spyOn(sessionModule, "getCurrentAdmin").mockResolvedValue(PRODUCT_MANAGER);

      const imgRes = await handleUploadImage(makeUploadRequest(WEBP_BYTES, "spinel-lot.webp", "image/webp"));
      const imgData = await imgRes.json();
      createdUploadPaths.push(imgData.storagePath);

      const createLotRes = await handleCreateGemstone(
        new NextRequest("http://localhost:3000/api/admin/gemstones", {
          method: "POST",
          body: JSON.stringify({
            name: "Luc Yen Cobalt Blue Spinel Matched Lot",
            slug: "luc-yen-cobalt-spinel-lot",
            referenceCode: "LG-LOT-2026-991",
            categoryId: CATEGORY_IDS.GEMSTONE_LOTS,
            species: "Spinel",
            variety: "Blue Spinel",
            form: "faceted_suite_lot",
            lotId: "LOT-VN-2026-88",
            stoneCount: 42,
            lotWeight: "38.5",
            weightUnit: "ct",
            weightDisplay: "38.50 ct total",
            individualWeightRange: "0.75 – 1.15 ct each",
            colorRange: "Cornflower to Electric Cobalt Blue",
            lotDescription: "Matched oval and cushion lot calibrated for pavilion earrings and suite rings.",
            shortDescription: "Matched Vietnamese blue spinel parcel of 42 calibrated faceted stones totaling 38.50 ct.",
            description: "Curated commercial lot of 42 natural untreated blue spinels sourced from northern Vietnam and sorted in Bangkok.",
            publicationStatus: "published",
            availabilityStatus: "in_stock",
            images: [
              { storagePath: imgData.storagePath, altText: "Blue spinel lot parcel photo", isPrimary: true },
            ],
          }),
        })
      );
      expect(createLotRes.status).toBe(201);
      const { gemstone: createdLot } = await createLotRes.json();

      expect(createdLot.catalogCategory).toBe("gemstone-lots");
      expect(createdLot.lotId).toBe("LOT-VN-2026-88");
      expect(createdLot.stoneCount).toBe(42);
      expect(createdLot.individualWeightRange).toBe("0.75 – 1.15 ct each");

      const lotPublicList = await getPublishedGemstones({ catalogSection: "gemstone-lots" });
      expect(lotPublicList.some((g) => g.slug === "luc-yen-cobalt-spinel-lot")).toBe(true);

      // Render lot details and verify lot composition card appears
      render(<GemstoneDetailView product={createdLot} />);
      expect(screen.getByText("Wholesale Lot Specifications")).toBeInTheDocument();
      expect(screen.getAllByText("42 pcs").length).toBeGreaterThan(0);
      expect(screen.getAllByText("LOT-VN-2026-88").length).toBeGreaterThan(0);
    });
  });
});
