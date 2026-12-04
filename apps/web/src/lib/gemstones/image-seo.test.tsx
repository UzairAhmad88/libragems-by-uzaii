import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { getGemstoneBySlug } from "@/data/gemstones";
import {
  buildSeoUploadFilename,
  getSitemapProductImages,
  hasUnsafeUploadFilename,
  resolveGemstoneImageAlt,
  sanitizeUploadFolderHint,
} from "./image-seo";

vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} src={src} />
  ),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import { GemstoneEmblem } from "@/components/ui/gemstone-emblem";
import { ProductCard } from "@/components/gemstones/product-card";
import { ProductGallery } from "@/components/gemstones/product-gallery";

describe("Image SEO Helpers, Components & Sitemap Image Validation", () => {
  it("normalizes uploaded filenames to lowercase kebab-case preserving extension cleanly", () => {
    const fn1 = buildSeoUploadFilename({
      productName: "Afghanistan Rubellite (Cut Stone)!",
      viewType: "table",
      originalFilename: "IMG_2026 final photo!!.PNG",
      extension: "webp",
      uniqueSuffix: "1733350000-ab12cd",
    });

    expect(fn1).toMatch(
      /^afghanistan-rubellite-cut-stone-table-[a-z0-9-]+\.webp$/
    );
    expect(fn1).not.toContain("--");
    expect(fn1).not.toMatch(/[A-Z\s!()]/);

    // Keeps descriptive original filename stem when productName is not supplied
    const fn2 = buildSeoUploadFilename({
      originalFilename: "Natural Turquoise Rough Stone Detail.JPG",
      extension: "jpg",
      uniqueSuffix: "abc123",
    });
    expect(fn2).toBe("natural-turquoise-rough-stone-detail-abc123.jpg");

    // Collapses generic camera stems cleanly when productName is supplied
    const fn3 = buildSeoUploadFilename({
      productName: "Hessonite Garnet Wholesale Lot",
      viewType: "overview",
      originalFilename: "IMG_9981.jpg",
      extension: "jpg",
      uniqueSuffix: "u1",
    });
    expect(fn3).toBe("hessonite-garnet-wholesale-lot-overview-u1.jpg");
  });

  it("prevents collisions with distinct unique suffixes and detects unsafe path traversal", () => {
    const first = buildSeoUploadFilename({
      productName: "Ceylon Hessonite",
      extension: "jpg",
      uniqueSuffix: "1001-aa11",
    });
    const second = buildSeoUploadFilename({
      productName: "Ceylon Hessonite",
      extension: "jpg",
      uniqueSuffix: "1002-bb22",
    });
    expect(first).not.toBe(second);

    expect(hasUnsafeUploadFilename("../secret.jpg")).toBe(true);
    expect(hasUnsafeUploadFilename("folder\\stone.png")).toBe(true);
    expect(hasUnsafeUploadFilename("sub/dir.webp")).toBe(true);
    expect(hasUnsafeUploadFilename("stone.jpg\0.png")).toBe(true);
    expect(hasUnsafeUploadFilename("Rubellite Front (2).jpg")).toBe(false);

    expect(sanitizeUploadFolderHint("  Faceted Single Stones!! ")).toBe("faceted-single-stones");
    expect(sanitizeUploadFolderHint("")).toBe("catalog");
  });

  it("normalizes missing, empty, generic, and overly long product image alt text safely", () => {
    // Missing / empty / generic alt replaced with product + view context
    expect(
      resolveGemstoneImageAlt({
        alt: "",
        productName: "Afghanistan Cut-Stone Rubellite",
        viewType: "table",
      })
    ).toBe("Afghanistan Cut-Stone Rubellite — table view");

    expect(
      resolveGemstoneImageAlt({
        alt: "image1",
        productName: "Natural Turquoise Slab",
        viewType: "matrix",
      })
    ).toBe("Natural Turquoise Slab — matrix view");

    expect(
      resolveGemstoneImageAlt({
        alt: "gemstone photo",
        productName: "Ceylon Hessonite Garnet",
        caption: "Natural cinnamon-amber color under 5500K daylight",
      })
    ).toBe("Ceylon Hessonite Garnet — Natural cinnamon-amber color under 5500K daylight");

    // Genuine descriptive alt is preserved verbatim when <= 140 chars
    expect(
      resolveGemstoneImageAlt({
        alt: "Precision cushion-cut Ceylon hessonite garnet crown view",
        productName: "Ceylon Hessonite",
      })
    ).toBe("Precision cushion-cut Ceylon hessonite garnet crown view");

    // Overly long descriptions (> 140 chars) are truncated cleanly
    const overlong = resolveGemstoneImageAlt({
      alt: "Natural gemstone ".repeat(12),
      productName: "Ruby",
    });
    expect(overlong.length).toBeLessThanOrEqual(140);
    expect(overlong.endsWith("...")).toBe(true);
  });

  it("renders decorative brand emblem with empty alt='' and descriptive alt on ProductCard & ProductGallery", () => {
    const emblemRender = render(<GemstoneEmblem />);
    const decorativeImg = emblemRender.container.querySelector("img");
    expect(decorativeImg).not.toBeNull();
    expect(decorativeImg?.getAttribute("alt")).toBe("");
    emblemRender.unmount();

    const rubellite = getGemstoneBySlug("afghanistan-rubellite")!;
    const cardRender = render(
      <ProductCard
        product={{
          ...rubellite,
          images: [
            {
              src: "/images/gemstones/rubellite-single-faceted-master.jpg",
              alt: "image1",
              caption: "",
              view: "table",
            },
          ],
        }}
      />
    );
    expect(
      screen.getByAltText("Afghanistan Cut-Stone Rubellite — table view")
    ).toBeInTheDocument();
    cardRender.unmount();

    render(
      <ProductGallery
        productName="Afghanistan Cut-Stone Rubellite"
        images={[
          {
            src: "/images/gemstones/rubellite-single-faceted-master.jpg",
            alt: "",
            caption: "",
            view: "table",
          },
          {
            src: "/images/gemstones/rubellite-profile-view.jpg",
            alt: "gemstone photo",
            caption: "",
            view: "pavilion",
          },
        ]}
      />
    );
    expect(
      screen.getAllByAltText("Afghanistan Cut-Stone Rubellite — table view").length
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByAltText("Afghanistan Cut-Stone Rubellite — pavilion view")
    ).toBeInTheDocument();
  });

  it("extracts canonical deduplicated sitemap image URLs and excludes invalid/private/placeholder paths", () => {
    const garnet = getGemstoneBySlug("hessonite-garnet")!;
    const imgs = getSitemapProductImages({
      ...garnet,
      socialImagePath: garnet.images[0].src, // duplicate should not repeat
      images: [
        ...garnet.images,
        { src: "", alt: "empty", caption: "", view: "overview" },
        { src: "data:image/png;base64,AAA", alt: "data uri", caption: "", view: "overview" },
        { src: "/admin/secret-preview.jpg", alt: "admin path", caption: "", view: "overview" },
        { src: "/api/admin/gemstones/upload", alt: "api path", caption: "", view: "overview" },
        { src: "/images/placeholder-stone.jpg", alt: "placeholder", caption: "", view: "overview", isPlaceholder: true },
        garnet.images[0], // explicit duplicate
      ],
    });

    expect(imgs.length).toBeGreaterThan(0);
    expect(imgs.length).toBe(new Set(imgs).size);
    expect(imgs.every((u) => u.startsWith("https://libragems1.com/"))).toBe(true);
    expect(imgs.some((u) => u.includes("/admin") || u.includes("/api") || u.includes("placeholder"))).toBe(false);
  });
});
