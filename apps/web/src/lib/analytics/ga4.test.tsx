import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import {
  isValidGaMeasurementId,
  resolveGaMeasurementId,
  sanitizeAnalyticsLabel,
  trackContactClick,
  trackGenerateLead,
  trackViewItem,
  trackWhatsappClick,
} from "./ga4";

const mockUsePathname = vi.fn<() => string>();

vi.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

vi.mock("next/script", () => ({
  default: ({
    src,
    id,
    children,
  }: {
    src?: string;
    id?: string;
    children?: ReactNode;
  }) => (
    <script data-testid="ga-script" data-src={src ?? ""} id={id}>
      {children}
    </script>
  ),
}));

import {
  GoogleAnalytics,
  ProductViewTracker,
  CatalogueListTracker,
  TrackedContactAnchor,
} from "@/components/analytics/google-analytics";
import { FloatingWhatsAppButton } from "@/components/ui/floating-whatsapp-button";

describe("Google Analytics 4 & Privacy-Safe Conversion Tracking", () => {
  const originalPrimary = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const originalLegacy = process.env.NEXT_PUBLIC_GA_ID;
  let mockGtag: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    delete process.env.NEXT_PUBLIC_GA_ID;
    mockUsePathname.mockReturnValue("/");
    window.history.pushState({}, "", "/gemstones/afghanistan-rubellite");
    mockGtag = vi.fn();
    window.gtag = mockGtag;
  });

  afterEach(() => {
    if (originalPrimary === undefined) delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    else process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = originalPrimary;
    if (originalLegacy === undefined) delete process.env.NEXT_PUBLIC_GA_ID;
    else process.env.NEXT_PUBLIC_GA_ID = originalLegacy;
    window.history.pushState({}, "", "/");
    delete window.gtag;
  });

  it("disables analytics cleanly when GA4 Measurement ID is missing or invalid", () => {
    expect(resolveGaMeasurementId()).toBe("");
    const emptyRender = render(<GoogleAnalytics />);
    expect(emptyRender.container).toBeEmptyDOMElement();
    emptyRender.unmount();

    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "not-a-valid-id";
    expect(isValidGaMeasurementId("not-a-valid-id")).toBe(false);
    expect(resolveGaMeasurementId()).toBe("");
    const invalidRender = render(<GoogleAnalytics />);
    expect(invalidRender.container).toBeEmptyDOMElement();
  });

  it("loads GA4 scripts once on public routes using NEXT_PUBLIC_GA_MEASUREMENT_ID or legacy fallback", () => {
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "G-LIBRA9988";
    expect(resolveGaMeasurementId()).toBe("G-LIBRA9988");

    const { container, rerender } = render(<GoogleAnalytics />);
    let scripts = container.querySelectorAll('script[data-testid="ga-script"]');
    expect(scripts).toHaveLength(2);
    expect(scripts[0].getAttribute("data-src")).toBe(
      "https://www.googletagmanager.com/gtag/js?id=G-LIBRA9988"
    );
    expect(scripts[1].textContent).toContain("anonymize_ip: true");

    // Legacy NEXT_PUBLIC_GA_ID fallback still supported when primary unset
    delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    process.env.NEXT_PUBLIC_GA_ID = "G-LEGACY1234";
    rerender(<GoogleAnalytics />);
    scripts = container.querySelectorAll('script[data-testid="ga-script"]');
    expect(scripts).toHaveLength(2);
    expect(scripts[0].getAttribute("data-src")).toBe(
      "https://www.googletagmanager.com/gtag/js?id=G-LEGACY1234"
    );
  });

  it("blocks analytics scripts and conversion events on /admin routes and preview mode", () => {
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "G-LIBRA9988";
    mockUsePathname.mockReturnValue("/admin/dashboard");
    window.history.pushState({}, "", "/admin/dashboard");

    const { container } = render(<GoogleAnalytics />);
    expect(container).toBeEmptyDOMElement();

    expect(
      trackViewItem({ itemId: "LG-RUB-01", itemName: "Rubellite" })
    ).toBe(false);
    expect(trackGenerateLead({ itemId: "LG-RUB-01" })).toBe(false);
    expect(trackWhatsappClick({ placement: "floating_button" })).toBe(false);
    expect(trackContactClick({ channel: "email", placement: "site_footer" })).toBe(false);
    expect(mockGtag).not.toHaveBeenCalled();

    // Also disabled inside product preview mode even on public pathname helper
    window.history.pushState({}, "", "/gemstones/afghanistan-rubellite");
    render(
      <ProductViewTracker
        itemId="LG-RUB-01"
        itemName="Afghanistan Cut Rubellite"
        disabled={true}
      />
    );
    expect(mockGtag).not.toHaveBeenCalled();
  });

  it("scrubs PII from analytics labels and emits clean view_item, view_item_list, contact_click, and whatsapp_click events", () => {
    expect(sanitizeAnalyticsLabel("buyer@example.com")).toBe("");
    expect(sanitizeAnalyticsLabel("+66 84 667 4833")).toBe("");
    expect(sanitizeAnalyticsLabel("LG-RUB-AFGHAN")).toBe("LG-RUB-AFGHAN");

    // Product view tracker fires once cleanly
    const viewRender = render(
      <ProductViewTracker
        itemId="LG-RUB-AFGHAN"
        itemName="Afghanistan Cut-Stone Rubellite"
        category="faceted-single-stones"
        pricingMode="enquiry_for_price"
      />
    );
    viewRender.rerender(
      <ProductViewTracker
        itemId="LG-RUB-AFGHAN"
        itemName="Afghanistan Cut-Stone Rubellite"
        category="faceted-single-stones"
        pricingMode="enquiry_for_price"
      />
    );
    expect(mockGtag).toHaveBeenCalledTimes(1);
    expect(mockGtag).toHaveBeenCalledWith("event", "view_item", {
      items: [
        {
          item_id: "LG-RUB-AFGHAN",
          item_name: "Afghanistan Cut-Stone Rubellite",
          item_category: "faceted-single-stones",
          item_variant: "enquiry_for_price",
        },
      ],
    });
    viewRender.unmount();

    // List view tracker fires view_item_list cleanly
    mockGtag.mockClear();
    render(
      <CatalogueListTracker
        listId="category_rough"
        listName="Rough Gemstones"
        items={[
          { itemId: "LG-HG-01", itemName: "Rough Hessonite Garnet", category: "rough" },
        ]}
      />
    );
    expect(mockGtag).toHaveBeenCalledWith(
      "event",
      "view_item_list",
      expect.objectContaining({
        item_list_id: "category_rough",
        item_list_name: "Rough Gemstones",
      })
    );

    // TrackedContactAnchor & FloatingWhatsAppButton emit click events without PII
    mockGtag.mockClear();
    render(
      <TrackedContactAnchor
        href="mailto:info@libragems1.com"
        channel="email"
        placement="site_footer"
      >
        Email Desk
      </TrackedContactAnchor>
    );
    const emailLink = screen.getByRole("link", { name: "Email Desk" });
    emailLink.addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(emailLink);
    expect(mockGtag).toHaveBeenCalledWith("event", "contact_click", {
      contact_channel: "email",
      placement: "site_footer",
    });

    mockGtag.mockClear();
    mockUsePathname.mockReturnValue("/gemstones/afghanistan-rubellite");
    render(<FloatingWhatsAppButton />);
    const waLink = screen.getByRole("link", { name: /contact libra gems on whatsapp/i });
    waLink.addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(waLink);
    expect(mockGtag).toHaveBeenCalledWith("event", "whatsapp_click", {
      contact_channel: "whatsapp",
      placement: "product_floating_button",
      item_id: "afghanistan-rubellite",
    });

    // Generate lead strips PII if accidentally passed
    mockGtag.mockClear();
    trackGenerateLead({
      itemId: "user@secret-email.com",
      context: "catalogue_enquiry",
    });
    expect(mockGtag).toHaveBeenCalledWith("event", "generate_lead", {
      event_category: "trade_enquiry",
      inquiry_context: "catalogue_enquiry",
    });
  });
});
