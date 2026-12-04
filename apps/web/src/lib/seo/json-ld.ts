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
      "LibraGems, Libra Gems, Libra Gems & Trading Co., LibraGem, Libra Gem, Libra Gemstones, LibraGems1, LibraGems Bangkok, Wholesale Gemstones Bangkok, Natural Gemstones, Gem Stones, Rough Gemstones, Cut Gemstones, Hessonite Garnet, Gomed, Rubellite Tourmaline, Natural Turquoise, Feroza",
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
 * B2B Gemstone Product Schema
 * Strictly grounded in physical visible data.
 * Includes alternateName aliases so Google Search matches international trade & spelling variants.
 * Does NOT emit fake $0 prices, fake ratings, or fabricated consumer return policies.
 */
export function createGemstoneProductSchema(gemstone: Gemstone) {
  const siteUrl = getSiteUrl();
  const pageUrl = getCanonicalUrl(`/gemstones/${gemstone.slug}`);
  const imageUrl = gemstone.images[0]?.src
    ? getCanonicalUrl(gemstone.images[0].src)
    : `${siteUrl}/images/gemstones/hero-editorial-inventory.jpg`;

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
      name: "Trading Model",
      value: isPublicPrice ? "Direct Wholesale Listed Price" : "Wholesale B2B / Price on Application",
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

  const offers: Record<string, unknown> = {
    "@type": "Offer",
    url: pageUrl,
    priceCurrency: isPublicPrice ? gemstone.priceCurrency || "USD" : "USD",
    availability: isAvailable ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    itemCondition: "https://schema.org/NewCondition",
    seller: {
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: "Libra Gems & Trading Co., Ltd.",
    },
  };

  if (isPublicPrice) {
    offers.price = gemstone.priceAmount;
  } else {
    offers.priceSpecification = {
      "@type": "PriceSpecification",
      priceCurrency: "USD",
      description: "B2B Wholesale / Enquiry for Price upon parcel inquiry",
    };
  }

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: gemstone.name,
    alternateName: alternateNames,
    description: gemstone.fullOverview || gemstone.shortDescription,
    image: imageUrl,
    url: pageUrl,
    sku: gemstone.lotReference,
    category: gemstone.form,
    brand: {
      "@type": "Brand",
      name: "Libra Gems & Trading Co., Ltd.",
      alternateName: "LibraGems",
    },
    additionalProperty: additionalProperties,
    offers,
  };
}

/**
 * Educational Article Schema (for Gemstone Insights)
 */
export function createArticleSchema(article: InsightArticle) {
  const siteUrl = getSiteUrl();
  const articleUrl = getCanonicalUrl(`/insights/${article.slug}`);

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.excerpt,
    url: articleUrl,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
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
      "LibraGems",
      "Libra Gems",
      "Gemstone Education",
      "Gemological Testing",
      "Bangkok Gemstone Trade",
    ],
  };
}

/**
 * CollectionPage Schema for the Wholesale Gemstone Catalogue and Category Collections
 */
export function createCollectionPageSchema(
  gemstones: Gemstone[],
  options?: { title?: string; description?: string; path?: string }
) {
  const catalogueUrl = getCanonicalUrl(options?.path || "/gemstones");

  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: options?.title || "LibraGems Wholesale Gemstone Catalogue",
    description:
      options?.description ||
      "Physical commercial gemstone inventory held in Bangkok: rough grossular hessonite garnet, matrix turquoise, and precision-cut rubellite tourmaline.",
    url: catalogueUrl,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: gemstones.map((gem, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: getCanonicalUrl(`/gemstones/${gem.slug}`),
        name: gem.name,
      })),
    },
  };
}
