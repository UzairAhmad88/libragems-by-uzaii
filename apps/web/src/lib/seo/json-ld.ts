import React from "react";
import { getCanonicalUrl, getSiteUrl } from "./site-url";
import { Gemstone } from "@/types/gemstone";
import { InsightArticle } from "@/types/insight";

/**
 * Shared brand name spelling variants for Google Search entity resolution & Site Names.
 * Helps Google connect spaced, unspaced, singular/plural, and regional search queries
 * (e.g. "LibraGems", "Libra Gems", "Libra Gem", "LibraGems Bangkok") to libragems1.com.
 */
export const BRAND_ALTERNATE_NAMES = [
  "LibraGems",
  "Libra Gems",
  "Libra Gems & Trading Co.",
  "Libra Gems & Trading Co., Ltd.",
  "Libra Gems Trading",
  "LibraGems Trading",
  "Libra Gem",
  "LibraGem",
  "Libra Gemstones",
  "LibraGems Bangkok",
  "Libra Gems Bangkok",
  "Libra Gems Thailand",
  "LibraGems1",
  "libragems1.com",
] as const;

const GEMSTONE_ALTERNATE_NAMES: Record<string, string[]> = {
  "afghanistan-rubellite": [
    "Afghan Rubellite",
    "Rubellite Tourmaline",
    "Red Tourmaline",
    "Pink Tourmaline",
    "Natural Cut Rubellite",
    "Afghanistan Tourmaline",
    "LibraGems Rubellite",
  ],
  "faceted-hessonite-garnet": [
    "Faceted Hessonite",
    "Ceylon Hessonite Garnet",
    "Gomed Gemstone",
    "Gomedh Stone",
    "Grossular Garnet",
    "Cinnamon Stone",
    "Natural Hessonite Garnet",
  ],
  "wholesale-tourmaline-lot": [
    "Wholesale Tourmaline Lot",
    "Tourmaline & Garnet Parcel",
    "Calibrated Gemstone Lot",
    "Faceted Gemstone Parcel",
    "Bangkok Wholesale Gem Lot",
    "LibraGems Wholesale Lot",
  ],
  "hessonite-garnet": [
    "Rough Hessonite Garnet",
    "Ceylon Hessonite",
    "Raw Hessonite",
    "Gomed Rough",
    "Gomedak",
    "Grossularite Garnet Rough",
    "Commercial Rough Hessonite",
  ],
  turquoise: [
    "Natural Matrix Turquoise",
    "Matrix Turquoise",
    "Feroza Stone",
    "Firoza Gemstone",
    "Stabilized Turquoise Slabs",
    "Turquoise Rough & Cabochon",
    "Commercial Turquoise",
  ],
};

/**
 * Renders a secure, minified JSON-LD script tag.
 */
export function JsonLd({ data }: { data: Record<string, unknown> | Array<Record<string, unknown>> }) {
  return React.createElement("script", {
    type: "application/ld+json",
    dangerouslySetInnerHTML: { __html: JSON.stringify(data) },
  });
}

/**
 * Organization Schema
 * Built exclusively on verified business information (Bangkok, Thailand jurisdiction).
 * Includes alternateName array so Google Knowledge Graph unifies all brand spelling variants.
 */
export function createOrganizationSchema() {
  const siteUrl = getSiteUrl();

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${siteUrl}/#organization`,
    name: "Libra Gems & Trading Co., Ltd.",
    legalName: "Libra Gems & Trading Co., Ltd.",
    alternateName: [...BRAND_ALTERNATE_NAMES],
    disambiguatingDescription:
      "LibraGems (Libra Gems & Trading Co., Ltd.) is an international B2B gemstone wholesale house in Bang Rak, Bangkok, Thailand (libragems1.com).",
    url: siteUrl,
    logo: {
      "@type": "ImageObject",
      url: `${siteUrl}/images/branding/real-gem-icon.png`,
      width: 512,
      height: 512,
    },
    image: `${siteUrl}/images/gemstones/hero-editorial-inventory.jpg`,
    telephone: "+66 84 667 4833",
    email: "info@libragems1.com",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Charoen Krung Road, Bang Rak",
      addressLocality: "Bangkok",
      addressRegion: "Bangkok",
      postalCode: "10500",
      addressCountry: "TH",
    },
    contactPoint: {
      "@type": "ContactPoint",
      telephone: "+66 84 667 4833",
      email: "info@libragems1.com",
      contactType: "Trading Desk & Wholesale Inquiries",
      areaServed: "Worldwide",
      availableLanguage: ["English", "Thai"],
    },
    knowsAbout: [
      "Gemstone Trading",
      "Wholesale Gemstones",
      "Natural Gemstones",
      "Gem Stones",
      "Rough Gemstones",
      "Mineral Specimens",
      "Cut Gemstones",
      "Faceted Gemstones",
      "Grossular Hessonite Garnet",
      "Hessonite Garnet",
      "Gomed Gemstone",
      "Cinnamon Stone",
      "Turquoise",
      "Natural Matrix Turquoise",
      "Feroza Stone",
      "Rubellite Tourmaline",
      "Afghanistan Rubellite",
      "CIBJO Treatment Standards",
      "Lapidary Yield Science",
      "Bangkok Gemstone Wholesale",
    ],
  };
}

/**
 * LocalBusiness / WholesaleStore Schema
 * Captures the verified Bangkok physical trading presence in Bang Rak gem district.
 */
export function createLocalBusinessSchema() {
  const siteUrl = getSiteUrl();

  return {
    "@context": "https://schema.org",
    "@type": ["LocalBusiness", "WholesaleStore"],
    "@id": `${siteUrl}/#localbusiness`,
    parentOrganization: {
      "@id": `${siteUrl}/#organization`,
    },
    name: "Libra Gems & Trading Co., Ltd.",
    alternateName: [
      "Libra Gems Bangkok Trading Desk",
      "LibraGems",
      "Libra Gems",
      "LibraGems Bangkok",
      "Libra Gems Thailand",
      "Libra Gems & Trading Co.",
      "Libra Gem",
      "LibraGem",
    ],
    url: siteUrl,
    logo: `${siteUrl}/images/branding/real-gem-icon.png`,
    image: `${siteUrl}/images/gemstones/hero-editorial-inventory.jpg`,
    telephone: "+66 84 667 4833",
    email: "info@libragems1.com",
    priceRange: "$$$$",
    currenciesAccepted: "USD, THB, EUR",
    paymentAccepted: "Bank Wire Transfer, Commercial Escrow",
    areaServed: "Worldwide",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Charoen Krung Road, Bang Rak",
      addressLocality: "Bangkok",
      addressRegion: "Bangkok",
      postalCode: "10500",
      addressCountry: "TH",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 13.7234,
      longitude: 100.518,
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "09:00",
        closes: "18:00",
      },
    ],
  };
}

/**
 * WebSite Schema
 * Represents the official web presence and signals Google Site Name spelling variations.
 * Intentionally omits SearchAction because internal search is not yet implemented.
 */
export function createWebSiteSchema() {
  const siteUrl = getSiteUrl();

  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    name: "LibraGems",
    alternateName: [
      "Libra Gems",
      "Libra Gems & Trading Co.",
      "Libra Gems & Trading Co., Ltd.",
      "Libra Gems & Trading Platform",
      "LibraGems Bangkok",
      "Libra Gems Bangkok",
      "Libra Gems Thailand",
      "LibraGems Trading",
      "Libra Gems Trading",
      "LibraGem",
      "Libra Gem",
      "Libra Gemstones",
      "LibraGems1",
    ],
    url: siteUrl,
    inLanguage: "en",
    description:
      "International B2B gemstone trading and commercial supply based in Bangkok, Thailand.",
    keywords:
      "LibraGems, Libra Gems, Wholesale Gemstones Bangkok, Rough Gemstones, Cut Gemstones, Mineral Specimens",
    publisher: {
      "@id": `${siteUrl}/#organization`,
      "@type": "Organization",
      name: "Libra Gems & Trading Co., Ltd.",
      url: siteUrl,
    },
  };
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

/**
 * BreadcrumbList Schema
 * Generates Google-compliant breadcrumb structured data.
 */
export function createBreadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => {
      const position = index + 1;
      const url = item.href ? getCanonicalUrl(item.href) : undefined;

      const listItem: Record<string, unknown> = {
        "@type": "ListItem",
        position,
        name: item.label,
      };

      if (url) {
        listItem.item = url;
      }

      return listItem;
    }),
  };
}

/**
 * ContactPage Schema (links cleanly to the global #localbusiness and #website entities
 * without duplicating LocalBusiness JSON-LD).
 */
export function createContactPageSchema() {
  const siteUrl = getSiteUrl();
  const contactUrl = getCanonicalUrl("/contact");

  return {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    "@id": `${contactUrl}#contactpage`,
    url: contactUrl,
    name: "Contact Gemstone Trading Desk | Libra Gems & Trading Co., Ltd.",
    isPartOf: {
      "@id": `${siteUrl}/#website`,
    },
    about: {
      "@id": `${siteUrl}/#localbusiness`,
    },
    mainEntity: {
      "@id": `${siteUrl}/#localbusiness`,
    },
  };
}

/**
 * B2B Gemstone Product Schema
 * Strictly grounded in physical visible data.
 * Includes alternateName aliases so Google Search matches international trade & spelling variants.
 * Emits Schema.org Offer ONLY when a real numeric public price is displayed (never emits fake $0 or
 * incomplete USD Offer markup for enquiry-only B2B listings). Never fabricates ratings or unverified origin.
 */
export function createGemstoneProductSchema(gemstone: Gemstone) {
  const siteUrl = getSiteUrl();
  const pageUrl = getCanonicalUrl(`/gemstones/${gemstone.slug}`);
  const imageUrls = (gemstone.images || [])
    .map((img) => img.src?.trim())
    .filter((src): src is string => Boolean(src))
    .map((src) => getCanonicalUrl(src));
  const resolvedImage =
    imageUrls.length > 1
      ? imageUrls
      : imageUrls[0] || `${siteUrl}/images/gemstones/hero-editorial-inventory.jpg`;

  const alternateNames = GEMSTONE_ALTERNATE_NAMES[gemstone.slug] ?? [
    ...(gemstone.species ? [gemstone.species] : []),
    ...(gemstone.variety ? [gemstone.variety] : []),
  ];

  const isPublicPrice =
    (gemstone.pricingMode === "public_price" ||
      (Boolean(gemstone.isPriceVisible) && gemstone.enquiryOnly === false)) &&
    typeof gemstone.priceAmount === "number" &&
    gemstone.priceAmount > 0;
  const isAvailable =
    !gemstone.availabilityStatus ||
    gemstone.availabilityStatus === "available" ||
    gemstone.availabilityStatus === "in_stock";

  const additionalProperties: Array<{ "@type": "PropertyValue"; name: string; value: string }> = [
    ...(gemstone.species ? [{ "@type": "PropertyValue" as const, name: "Species", value: gemstone.species }] : []),
    ...(gemstone.hardness ? [{ "@type": "PropertyValue" as const, name: "Hardness", value: gemstone.hardness }] : []),
    ...(gemstone.specificGravity
      ? [{ "@type": "PropertyValue" as const, name: "Specific Gravity", value: gemstone.specificGravity }]
      : []),
    { "@type": "PropertyValue", name: "CIBJO Treatment Code", value: gemstone.treatment.cibjoCode },
    { "@type": "PropertyValue", name: "Treatment Disclosure", value: gemstone.treatment.name },
    {
      "@type": "PropertyValue",
      name: "Availability Status",
      value: isAvailable ? "Available (In Stock)" : "Currently Unavailable",
    },
    {
      "@type": "PropertyValue",
      name: "Trading Model",
      value: isPublicPrice ? "Direct Wholesale Listed Price" : "Wholesale B2B / Enquiry for Price",
    },
  ];

  if (gemstone.variety) {
    additionalProperties.push({
      "@type": "PropertyValue",
      name: "Variety",
      value: gemstone.variety,
    });
  }

  if (gemstone.refractiveIndex) {
    additionalProperties.push({
      "@type": "PropertyValue",
      name: "Refractive Index",
      value: gemstone.refractiveIndex,
    });
  }

  if (gemstone.origin?.country && gemstone.origin.status !== "unverified") {
    additionalProperties.push({
      "@type": "PropertyValue",
      name: "Origin",
      value: gemstone.origin.country,
    });
  }

  const offers: Record<string, unknown> | undefined = isPublicPrice
    ? {
        "@type": "Offer",
        url: pageUrl,
        price: gemstone.priceAmount,
        priceCurrency: gemstone.priceCurrency || "USD",
        availability: isAvailable ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        itemCondition: "https://schema.org/NewCondition",
        seller: {
          "@type": "Organization",
          "@id": `${siteUrl}/#organization`,
          name: "Libra Gems & Trading Co., Ltd.",
        },
      }
    : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${pageUrl}#product`,
    name: gemstone.name,
    ...(alternateNames.length > 0 ? { alternateName: alternateNames } : {}),
    description: gemstone.fullOverview || gemstone.shortDescription,
    image: resolvedImage,
    url: pageUrl,
    sku: gemstone.lotReference,
    category: gemstone.form,
    brand: {
      "@type": "Brand",
      name: "Libra Gems & Trading Co., Ltd.",
      alternateName: "LibraGems",
    },
    additionalProperty: additionalProperties,
    ...(offers ? { offers } : {}),
  };
}

const MONTH_NAME_TO_INDEX: Record<string, string> = {
  january: "01",
  february: "02",
  march: "03",
  april: "04",
  may: "05",
  june: "06",
  july: "07",
  august: "08",
  september: "09",
  october: "10",
  november: "11",
  december: "12",
};

function parseInsightIsoDate(rawDate?: string): string | undefined {
  if (!rawDate) return undefined;
  const trimmed = rawDate.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return trimmed.slice(0, 10);
  const match = /^([A-Za-z]+)\s+(\d{4})$/.exec(trimmed);
  if (match) {
    const monthNum = MONTH_NAME_TO_INDEX[match[1].toLowerCase()];
    if (monthNum) {
      return `${match[2]}-${monthNum}-01`;
    }
  }
  return undefined;
}

/**
 * Educational Article Schema (for Gemstone Insights)
 */
export function createArticleSchema(article: InsightArticle) {
  const siteUrl = getSiteUrl();
  const articleUrl = getCanonicalUrl(`/insights/${article.slug}`);
  const isoDate = parseInsightIsoDate(article.publishedDate);

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${articleUrl}#article`,
    headline: article.title,
    description: article.excerpt,
    image: `${siteUrl}/images/gemstones/hero-editorial-inventory.jpg`,
    url: articleUrl,
    ...(isoDate ? { datePublished: isoDate, dateModified: isoDate } : {}),
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
    isPartOf: {
      "@id": `${siteUrl}/#website`,
    },
    author: {
      "@type": "Organization",
      name: "Libra Gems Gemological Trading Desk",
      url: siteUrl,
    },
    publisher: {
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: "Libra Gems & Trading Co., Ltd.",
      url: siteUrl,
      logo: {
        "@type": "ImageObject",
        url: `${siteUrl}/images/branding/real-gem-icon.png`,
        width: 512,
        height: 512,
      },
    },
    articleSection: article.categoryLabel,
    keywords: [
      article.categoryLabel,
      "Gemstone Education",
      "Gemological Testing",
      "Bangkok Gemstone Trade",
    ],
  };
}

/**
 * CollectionPage Schema for Gemstone Catalogue, Material Category Hubs, and Insights Index
 */
export function createCollectionPageSchema(
  gemstones: Gemstone[],
  options?: { title?: string; description?: string; path?: string }
) {
  const siteUrl = getSiteUrl();
  const catalogueUrl = getCanonicalUrl(options?.path || "/gemstones");

  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${catalogueUrl}#collectionpage`,
    name: options?.title || "LibraGems Wholesale Gemstone Catalogue",
    description:
      options?.description ||
      "Physical commercial gemstone inventory held in Bangkok: rough grossular hessonite garnet, matrix turquoise, and precision-cut rubellite tourmaline.",
    url: catalogueUrl,
    isPartOf: {
      "@id": `${siteUrl}/#website`,
    },
    about: {
      "@id": `${siteUrl}/#organization`,
    },
    ...(gemstones.length > 0
      ? {
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: gemstones.length,
            itemListElement: gemstones.map((gem, index) => ({
              "@type": "ListItem",
              position: index + 1,
              url: getCanonicalUrl(`/gemstones/${gem.slug}`),
              name: gem.name,
            })),
          },
        }
      : {}),
  };
}

/**
 * CollectionPage Schema for the Gemstone Insights Index (/insights)
 */
export function createInsightsCollectionSchema(articles: InsightArticle[]) {
  const siteUrl = getSiteUrl();
  const insightsUrl = getCanonicalUrl("/insights");

  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${insightsUrl}#collectionpage`,
    name: "Gemstone Market Insights & Gemology Intelligence | Libra Gems",
    description:
      "Educational guides on CIBJO treatment disclosure, lapidary cutting yields, geographic origin analysis, and Bangkok laboratory testing protocols.",
    url: insightsUrl,
    isPartOf: {
      "@id": `${siteUrl}/#website`,
    },
    publisher: {
      "@id": `${siteUrl}/#organization`,
    },
    ...(articles.length > 0
      ? {
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: articles.length,
            itemListElement: articles.map((article, index) => ({
              "@type": "ListItem",
              position: index + 1,
              url: getCanonicalUrl(`/insights/${article.slug}`),
              name: article.title,
            })),
          },
        }
      : {}),
  };
}
