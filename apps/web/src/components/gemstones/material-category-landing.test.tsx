import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { GEMSTONE_PRODUCTS } from "@/data/gemstones";
import { MATERIAL_CATEGORY_HUBS } from "@/data/categories";

const mockGetPublishedGemstones = vi.fn();

vi.mock("@/lib/gemstones/repository", () => ({
  getPublishedGemstones: (...args: unknown[]) => mockGetPublishedGemstones(...args),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/gemstones",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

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

import RoughGemstonesPage, { metadata as roughMetadata } from "@/app/gemstones/rough/page";
import CutGemstonesPage, { metadata as cutMetadata } from "@/app/gemstones/cut/page";
import MineralSpecimensPage, { metadata as mineralMetadata } from "@/app/gemstones/mineral/page";
import StoneBeadsPage, { metadata as beadsMetadata } from "@/app/gemstones/beads/page";
import {
  buildMaterialCategoryMetadata,
  MaterialCategoryLanding,
} from "./material-category-landing";
import { CatalogueGrid } from "./catalogue-grid";

describe("Material Category Hubs (/gemstones/rough, /cut, /mineral, /beads)", () => {
  beforeEach(() => {
    mockGetPublishedGemstones.mockReset();
    mockGetPublishedGemstones.mockResolvedValue(GEMSTONE_PRODUCTS);
  });

  it("exports unique canonical, indexable metadata for all four category routes", () => {
    const pages = [
      { slug: "rough", metadata: roughMetadata },
      { slug: "cut", metadata: cutMetadata },
      { slug: "mineral", metadata: mineralMetadata },
      { slug: "beads", metadata: beadsMetadata },
    ] as const;

    const titles = new Set<string>();
    const descriptions = new Set<string>();
    const canonicals = new Set<string>();

    for (const entry of pages) {
      expect(entry.metadata.alternates?.canonical).toBe(
        `https://libragems1.com/gemstones/${entry.slug}`
      );
      expect(entry.metadata.robots).toMatchObject({ index: true, follow: true });
      expect(entry.metadata.openGraph?.url).toBe(
        `https://libragems1.com/gemstones/${entry.slug}`
      );

      titles.add(String(entry.metadata.title));
      descriptions.add(String(entry.metadata.description));
      canonicals.add(String(entry.metadata.alternates?.canonical));

      expect(buildMaterialCategoryMetadata(entry.slug).title).toBe(entry.metadata.title);
    }

    expect(titles.size).toBe(4);
    expect(descriptions.size).toBe(4);
    expect(canonicals.size).toBe(4);
  });

  it("wires each Next.js route page to MaterialCategoryLanding with the matching slug", async () => {
    const roughRouteEl = await RoughGemstonesPage();
    const cutRouteEl = await CutGemstonesPage();
    const mineralRouteEl = await MineralSpecimensPage();
    const beadsRouteEl = await StoneBeadsPage();

    expect(roughRouteEl.props).toEqual({ slug: "rough" });
    expect(cutRouteEl.props).toEqual({ slug: "cut" });
    expect(mineralRouteEl.props).toEqual({ slug: "mineral" });
    expect(beadsRouteEl.props).toEqual({ slug: "beads" });
  });

  it("renders rough category hub with H1, filtered rough lots, individual links, and related hubs", async () => {
    const jsx = await MaterialCategoryLanding({ slug: "rough" });
    render(jsx);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Rough Gemstones for Commercial Cutting"
    );

    const main = screen.getByRole("main");
    const links = within(main)
      .getAllByRole("link")
      .map((el) => el.getAttribute("href"));
    expect(links).toContain("/gemstones");
    expect(links).toContain("/gemstones/hessonite-garnet");
    expect(links).not.toContain("/gemstones/afghanistan-rubellite");
    expect(links).toContain("/gemstones/cut");
    expect(links).toContain("/gemstones/mineral");
    expect(links).toContain("/gemstones/beads");
    expect(links).toContain("/gemstones/faceted-single-stones");
    expect(links).toContain("/gemstones/gemstone-lots");

    const footerLinks = within(screen.getByRole("contentinfo"))
      .getAllByRole("link")
      .map((el) => el.getAttribute("href"));
    expect(footerLinks).toContain("/gemstones/rough");
    expect(footerLinks).toContain("/gemstones/cut");
    expect(footerLinks).toContain("/gemstones/mineral");
    expect(footerLinks).toContain("/gemstones/beads");
  });

  it("renders cut and mineral hubs with accurately filtered published gemstone listings", async () => {
    const cutJsx = await MaterialCategoryLanding({ slug: "cut" });
    const cutView = render(cutJsx);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Cut & Faceted Gemstones"
    );
    const cutLinks = within(screen.getByRole("main"))
      .getAllByRole("link")
      .map((el) => el.getAttribute("href"));
    expect(cutLinks).toContain("/gemstones/afghanistan-rubellite");
    expect(cutLinks).not.toContain("/gemstones/hessonite-garnet");
    cutView.unmount();

    const mineralJsx = await MaterialCategoryLanding({ slug: "mineral" });
    render(mineralJsx);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Natural Mineral Specimens & Matrix Slabs"
    );
    const mineralLinks = within(screen.getByRole("main"))
      .getAllByRole("link")
      .map((el) => el.getAttribute("href"));
    expect(mineralLinks).toContain("/gemstones/turquoise");
    expect(mineralLinks).not.toContain("/gemstones/afghanistan-rubellite");
  });

  it("handles empty categories cleanly (Stone Beads) and links back to catalogue & sourcing", async () => {
    const beadsJsx = await MaterialCategoryLanding({ slug: "beads" });
    render(beadsJsx);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Stone Beads & Calibrated Material"
    );
    expect(
      screen.getByText(/Bespoke & Custom Sourcing Available for Stone Beads/i)
    ).toBeInTheDocument();

    const links = screen.getAllByRole("link").map((el) => el.getAttribute("href"));
    expect(links).toContain("/gemstones");
    expect(links).toContain("/gemstones/rough");
    expect(links).toContain("/contact?gemstone=Stone%20Beads%20%26%20Calibrated%20Material");
    expect(MATERIAL_CATEGORY_HUBS).toHaveLength(4);
  });

  it("renders internal links to all four dedicated category hubs in CatalogueGrid and filters by tab", () => {
    render(<CatalogueGrid initialGemstones={GEMSTONE_PRODUCTS} />);

    const links = screen.getAllByRole("link").map((el) => el.getAttribute("href"));
    expect(links).toContain("/gemstones/rough");
    expect(links).toContain("/gemstones/cut");
    expect(links).toContain("/gemstones/mineral");
    expect(links).toContain("/gemstones/beads");

    fireEvent.click(screen.getByRole("tab", { name: "Rough Gemstones" }));
    const filteredLinks = screen.getAllByRole("link").map((el) => el.getAttribute("href"));
    expect(filteredLinks).toContain("/gemstones/hessonite-garnet");
    expect(filteredLinks).not.toContain("/gemstones/afghanistan-rubellite");
  });
});
