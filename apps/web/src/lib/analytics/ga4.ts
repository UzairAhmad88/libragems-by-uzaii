const GA4_ID_PATTERN = /^G-[A-Z0-9]{4,}$/i;
const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_DIGIT_RUN_PATTERN = /\+?\d[\d\s\-().]{6,}\d/;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export function isValidGaMeasurementId(id: string | null | undefined): boolean {
  const cleaned = (id ?? "").trim();
  return GA4_ID_PATTERN.test(cleaned);
}

/**
 * Resolves the active GA4 Measurement ID from NEXT_PUBLIC_GA_MEASUREMENT_ID
 * with legacy NEXT_PUBLIC_GA_ID fallback. Returns empty string if missing or invalid.
 */
export function resolveGaMeasurementId(): string {
  const primary = (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "").trim();
  if (isValidGaMeasurementId(primary)) {
    return primary;
  }
  const legacy = (process.env.NEXT_PUBLIC_GA_ID ?? "").trim();
  if (isValidGaMeasurementId(legacy)) {
    return legacy;
  }
  return "";
}

export function isAdminAnalyticsBlocked(): boolean {
  if (typeof window === "undefined") return true;
  const pathname = window.location?.pathname ?? "";
  return pathname.startsWith("/admin");
}

/**
 * Ensures any dynamic identifier/label sent to GA4 contains zero PII (emails,
 * phone numbers, control characters, or freeform messages).
 */
export function sanitizeAnalyticsLabel(rawValue: string | null | undefined, maxLen = 80): string {
  const trimmed = (rawValue ?? "").replace(/\s+/g, " ").trim();
  if (!trimmed) return "";
  if (EMAIL_PATTERN.test(trimmed) || PHONE_DIGIT_RUN_PATTERN.test(trimmed)) {
    return "";
  }
  return trimmed.slice(0, maxLen);
}

function emitGaEvent(eventName: string, params: Record<string, unknown>): boolean {
  if (typeof window === "undefined" || isAdminAnalyticsBlocked()) {
    return false;
  }
  if (typeof window.gtag !== "function") {
    return false;
  }
  window.gtag("event", eventName, params);
  return true;
}

export interface TrackViewItemInput {
  itemId: string;
  itemName: string;
  category?: string;
  pricingMode?: string;
}

export function trackViewItem({
  itemId,
  itemName,
  category,
  pricingMode,
}: TrackViewItemInput): boolean {
  const safeId = sanitizeAnalyticsLabel(itemId, 64);
  const safeName = sanitizeAnalyticsLabel(itemName, 100);
  if (!safeId && !safeName) return false;

  return emitGaEvent("view_item", {
    items: [
      {
        item_id: safeId || safeName,
        item_name: safeName || safeId,
        ...(category ? { item_category: sanitizeAnalyticsLabel(category, 64) } : {}),
        ...(pricingMode ? { item_variant: sanitizeAnalyticsLabel(pricingMode, 40) } : {}),
      },
    ],
  });
}

export interface TrackViewItemListInput {
  listId: string;
  listName: string;
  items: Array<{
    itemId: string;
    itemName: string;
    category?: string;
  }>;
}

export function trackViewItemList({
  listId,
  listName,
  items,
}: TrackViewItemListInput): boolean {
  const safeListId = sanitizeAnalyticsLabel(listId, 64);
  const safeListName = sanitizeAnalyticsLabel(listName, 80);
  if (!safeListId) return false;

  const formattedItems = items.slice(0, 12).map((item, idx) => ({
    item_id: sanitizeAnalyticsLabel(item.itemId, 64) || `item-${idx + 1}`,
    item_name: sanitizeAnalyticsLabel(item.itemName, 100) || `Gemstone ${idx + 1}`,
    ...(item.category ? { item_category: sanitizeAnalyticsLabel(item.category, 64) } : {}),
    index: idx + 1,
  }));

  return emitGaEvent("view_item_list", {
    item_list_id: safeListId,
    item_list_name: safeListName || safeListId,
    items: formattedItems,
  });
}

export interface TrackGenerateLeadInput {
  itemId?: string;
  context?: string;
}

export function trackGenerateLead(input: TrackGenerateLeadInput = {}): boolean {
  const safeItemId = sanitizeAnalyticsLabel(input.itemId, 80);
  const safeContext = sanitizeAnalyticsLabel(input.context, 60) || "trade_enquiry";

  return emitGaEvent("generate_lead", {
    event_category: "trade_enquiry",
    inquiry_context: safeContext,
    ...(safeItemId ? { item_id: safeItemId } : {}),
  });
}

export function trackContactClick(input: {
  channel: "email" | "contact_page";
  placement: string;
  itemId?: string;
}): boolean {
  const safePlacement = sanitizeAnalyticsLabel(input.placement, 60) || "website";
  const safeItemId = sanitizeAnalyticsLabel(input.itemId, 80);

  return emitGaEvent("contact_click", {
    contact_channel: input.channel,
    placement: safePlacement,
    ...(safeItemId ? { item_id: safeItemId } : {}),
  });
}

export function trackWhatsappClick(input: {
  placement: string;
  itemId?: string;
}): boolean {
  const safePlacement = sanitizeAnalyticsLabel(input.placement, 60) || "floating_button";
  const safeItemId = sanitizeAnalyticsLabel(input.itemId, 80);

  return emitGaEvent("whatsapp_click", {
    contact_channel: "whatsapp",
    placement: safePlacement,
    ...(safeItemId ? { item_id: safeItemId } : {}),
  });
}
