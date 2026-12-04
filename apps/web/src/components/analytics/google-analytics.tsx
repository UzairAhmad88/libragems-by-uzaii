"use client";

import * as React from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import {
  resolveGaMeasurementId,
  trackContactClick,
  trackViewItem,
  trackViewItemList,
} from "@/lib/analytics/ga4";

export function GoogleAnalytics() {
  const pathname = usePathname();
  const gaId = resolveGaMeasurementId();

  // Never load or fire public GA4 tracking inside the administration portal
  if (!gaId || pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`}
        strategy="afterInteractive"
      />
      <Script id="google-analytics-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${gaId}', {
            anonymize_ip: true
          });
        `}
      </Script>
    </>
  );
}

/**
 * Non-visual client tracker emitting a single `view_item` GA4 event per product detail page view.
 */
export function ProductViewTracker({
  itemId,
  itemName,
  category,
  pricingMode,
  disabled = false,
}: {
  itemId: string;
  itemName: string;
  category?: string;
  pricingMode?: string;
  disabled?: boolean;
}) {
  const lastTrackedKeyRef = React.useRef<string>("");

  React.useEffect(() => {
    if (disabled) return;
    const key = `${itemId}:${itemName}`;
    if (lastTrackedKeyRef.current === key) return;
    lastTrackedKeyRef.current = key;
    trackViewItem({ itemId, itemName, category, pricingMode });
  }, [disabled, itemId, itemName, category, pricingMode]);

  return null;
}

/**
 * Non-visual client tracker emitting a deduplicated `view_item_list` GA4 event
 * on public catalogue and category hubs.
 */
export function CatalogueListTracker({
  listId,
  listName,
  items,
}: {
  listId: string;
  listName: string;
  items: Array<{ itemId: string; itemName: string; category?: string }>;
}) {
  const lastTrackedListRef = React.useRef<string>("");

  React.useEffect(() => {
    const key = `${listId}:${items.map((i) => i.itemId).join(",")}`;
    if (lastTrackedListRef.current === key) return;
    lastTrackedListRef.current = key;
    trackViewItemList({ listId, listName, items });
  }, [listId, listName, items]);

  return null;
}

export function TrackedContactAnchor({
  href,
  channel,
  placement,
  itemId,
  className,
  children,
}: {
  href: string;
  channel: "email" | "contact_page";
  placement: string;
  itemId?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      onClick={() => trackContactClick({ channel, placement, itemId })}
      className={className}
    >
      {children}
    </a>
  );
}
