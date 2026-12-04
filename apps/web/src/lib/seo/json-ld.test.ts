import { describe, it, expect } from "vitest";
import {
  BRAND_ALTERNATE_NAMES,
  createOrganizationSchema,
  createLocalBusinessSchema,
  createWebSiteSchema,
  createBreadcrumbSchema,
  createContactPageSchema,
  createGemstoneProductSchema,
  createArticleSchema,
  createCollectionPageSchema,
  createInsightsCollectionSchema,
} from "./json-ld";
import { getGemstoneBySlug, getAllGemstones } from "@/data/gemstones";
import { INSIGHT_ARTICLES } from "@/data/insights";

describe("Schema.org / JSON-LD Structured Data Generators", () => {
  describe("createOrganizationSchema()", () => {
    it("generates verified B2B Organization schema with multi-spelling alternateName variants", () => {
      const schema = createOrganizationSchema();

      expect(schema["@context"]).toBe("https://schema.org");
      expect(schema["@type"]).toBe("Organization");
      expect(schema["@id"]).toBe("https://libragems1.com/#organization");
      expect(schema.name).toBe("Libra Gems & Trading Co., Ltd.");
      expect(schema.legalName).toBe("Libra Gems & Trading Co., Ltd.");
      expect(schema.alternateName).toEqual(
        expect.arrayContaining([
          "LibraGems",
          "Libra Gems",
          "Libra Gems & Trading Co.",
          "Libra Gem",
          "LibraGem",
          "Libra Gemstones",
          "LibraGems Bangkok",
          "LibraGems1",
        ])
      );
      expect(schema.alternateName.length).toBe(BRAND_ALTERNATE_NAMES.length);
      expect(schema.url).toBe("https://libragems1.com");
      expect(schema.logo).toEqual({
        "@type": "ImageObject",
        url: "https://libragems1.com/images/branding/real-gem-icon.png",
        width: 512,
        height: 512,
      });
      expect(schema.address).toEqual({
        "@type": "PostalAddress",
        streetAddress: "Charoen Krung Road, Bang Rak",
        addressLocality: "Bangkok",
        addressRegion: "Bangkok",
        postalCode: "10500",
        addressCountry: "TH",
      });
      expect(schema.contactPoint).toEqual({
        "@type": "ContactPoint",
        telephone: "+66 84 667 4833",
        email: "info@libragems1.com",
        contactType: "Trading Desk & Wholesale Inquiries",
        areaServed: "Worldwide",
        availableLanguage: ["English", "Thai"],
      });

      expect(schema.telephone).toBe("+66 84 667 4833");
      expect((schema as Record<string, unknown>).taxID).toBeUndefined();
    });
  });

  describe("createLocalBusinessSchema()", () => {
    it("generates LocalBusiness & WholesaleStore schema linked to Organization with spelling aliases", () => {
      const schema = createLocalBusinessSchema();

      expect(schema["@context"]).toBe("https://schema.org");
      expect(schema["@type"]).toEqual(["LocalBusiness", "WholesaleStore"]);
      expect(schema["@id"]).toBe("https://libragems1.com/#localbusiness");
      expect(schema.parentOrganization).toEqual({
        "@id": "https://libragems1.com/#organization",
      });
      expect(schema.alternateName).toEqual(
        expect.arrayContaining(["LibraGems", "Libra Gems", "LibraGems Bangkok", "Libra Gem"])
      );
      expect(schema.logo).toBe("https://libragems1.com/images/branding/real-gem-icon.png");
    });
  });

  describe("createWebSiteSchema()", () => {
    it("generates WebSite schema with alternateName Site Name spellings and no non-functional SearchAction", () => {
      const schema = createWebSiteSchema();

      expect(schema["@context"]).toBe("https://schema.org");
      expect(schema["@type"]).toBe("WebSite");
      expect(schema["@id"]).toBe("https://libragems1.com/#website");
      expect(schema.name).toBe("LibraGems");
      expect(schema.alternateName).toEqual(
        expect.arrayContaining([
          "Libra Gems",
          "Libra Gems & Trading Co.",
          "LibraGems Bangkok",
          "LibraGem",
          "Libra Gem",
          "LibraGems1",
        ])
      );
      expect(schema.url).toBe("https://libragems1.com");
      expect(schema.keywords).toContain("LibraGems");
      expect(schema.keywords).toContain("Libra Gems");
      // SearchAction must NOT be emitted until a working search endpoint exists
      expect((schema as Record<string, unknown>).potentialAction).toBeUndefined();
    });
  });

  describe("createBreadcrumbSchema()", () => {
    it("generates sequential 1-based BreadcrumbList structured data", () => {
      const items = [
        { label: "Home", href: "/" },
        { label: "Gemstone Catalogue", href: "/gemstones" },
        { label: "Rough Hessonite Garnet" },
      ];

      const schema = createBreadcrumbSchema(items);

      expect(schema["@context"]).toBe("https://schema.org");
      expect(schema["@type"]).toBe("BreadcrumbList");
      expect(schema.itemListElement).toHaveLength(3);

      expect(schema.itemListElement[0]).toEqual({
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://libragems1.com",
      });

      expect(schema.itemListElement[1]).toEqual({
        "@type": "ListItem",
        position: 2,
        name: "Gemstone Catalogue",
        item: "https://libragems1.com/gemstones",
      });

      expect(schema.itemListElement[2]).toEqual({
        "@type": "ListItem",
        position: 3,
        name: "Rough Hessonite Garnet",
      });
    });
  });

  describe("createGemstoneProductSchema()", () => {
    it("generates valid B2B Product schema with gemological properties, alternateName aliases, and NO fake offers", () => {
      const garnet = getGemstoneBySlug("hessonite-garnet");
      expect(garnet).toBeDefined();

      if (!garnet) return;

      const schema = createGemstoneProductSchema(garnet);

      expect(schema["@context"]).toBe("https://schema.org");
      expect(schema["@type"]).toBe("Product");
      expect(schema.name).toBe(garnet.name);
      expect(schema.alternateName).toEqual(
        expect.arrayContaining(["Rough Hessonite Garnet", "Gomed Rough", "Ceylon Hessonite"])
      );
      expect(schema.sku).toBe(garnet.lotReference);
      expect(schema.category).toBe(garnet.form);
      expect(schema.url).toBe("https://libragems1.com/gemstones/hessonite-garnet");
      expect(schema.brand).toEqual({
        "@type": "Brand",
        name: "Libra Gems & Trading Co., Ltd.",
        alternateName: "LibraGems",
      });

      // Verify physical gemological properties in additionalProperty
      const properties = schema.additionalProperty;
      expect(properties).toEqual(
        expect.arrayContaining([
          { "@type": "PropertyValue", name: "Species", value: garnet.species },
          { "@type": "PropertyValue", name: "Hardness", value: garnet.hardness },
          { "@type": "PropertyValue", name: "CIBJO Treatment Code", value: garnet.treatment.cibjoCode },
          { "@type": "PropertyValue", name: "Trading Model", value: "Wholesale B2B / Enquiry for Price" },
        ])
      );

      // Verify B2B enquiry-only listing emits NO misleading Offer markup, fake prices, or fake ratings
      expect(schema["@id"]).toBe("https://libragems1.com/gemstones/hessonite-garnet#product");
      expect(schema.offers).toBeUndefined();
      expect(properties).toContainEqual({
        "@type": "PropertyValue",
        name: "Availability Status",
        value: "Available (In Stock)",
      });
      expect((schema as Record<string, unknown>).aggregateRating).toBeUndefined();
      expect((schema as Record<string, unknown>).review).toBeUndefined();
    });

    it("emits Offer with exact price, currency, and availability ONLY when publicly priced", () => {
      const rubellite = getGemstoneBySlug("afghanistan-rubellite")!;
      const pricedAvailable = {
        ...rubellite,
        pricingMode: "public_price" as const,
        isPriceVisible: true,
        enquiryOnly: false,
        priceAmount: 4800,
        priceCurrency: "USD" as const,
        availabilityStatus: "available" as const,
      };
      const pricedUnavailable = {
        ...pricedAvailable,
        availabilityStatus: "unavailable" as const,
      };

      const availSchema = createGemstoneProductSchema(pricedAvailable);
      expect(availSchema.offers).toEqual({
        "@type": "Offer",
        url: "https://libragems1.com/gemstones/afghanistan-rubellite",
        price: 4800,
        priceCurrency: "USD",
        availability: "https://schema.org/InStock",
        itemCondition: "https://schema.org/NewCondition",
        seller: {
          "@type": "Organization",
          "@id": "https://libragems1.com/#organization",
          name: "Libra Gems & Trading Co., Ltd.",
        },
      });

      const unavailSchema = createGemstoneProductSchema(pricedUnavailable);
      expect(unavailSchema.offers?.availability).toBe("https://schema.org/OutOfStock");
      expect(unavailSchema.additionalProperty).toContainEqual({
        "@type": "PropertyValue",
        name: "Availability Status",
        value: "Currently Unavailable",
      });
    });

    it("handles missing optional gemological fields and unverified origins without fabricating properties", () => {
      const garnet = getGemstoneBySlug("hessonite-garnet")!;
      const minimalGem = {
        ...garnet,
        slug: "minimal-unverified-lot",
        species: "",
        variety: "",
        hardness: "",
        specificGravity: "",
        refractiveIndex: "",
        images: [],
        origin: {
          country: "Myanmar",
          status: "unverified" as const,
          disclosureNote: "",
        },
      };

      const schema = createGemstoneProductSchema(minimalGem);
      expect(schema.url).toBe("https://libragems1.com/gemstones/minimal-unverified-lot");
      expect(schema.image).toBe("https://libragems1.com/images/gemstones/hero-editorial-inventory.jpg");
      const propNames = schema.additionalProperty.map((p) => p.name);
      expect(propNames).not.toContain("Species");
      expect(propNames).not.toContain("Hardness");
      expect(propNames).not.toContain("Specific Gravity");
      expect(propNames).not.toContain("Refractive Index");
      expect(propNames).not.toContain("Origin");
    });

    it("includes refractiveIndex when present in gemstone specifications", () => {
      const rubellite = getGemstoneBySlug("afghanistan-rubellite");
      expect(rubellite).toBeDefined();
      if (!rubellite) return;

      const schema = createGemstoneProductSchema(rubellite);
      const riProperty = schema.additionalProperty.find(
        (p) => p.name === "Refractive Index"
      );
      expect(riProperty).toBeDefined();
      expect(riProperty?.value).toBe(rubellite.refractiveIndex);
    });
  });

  describe("createArticleSchema() & createInsightsCollectionSchema()", () => {
    it("generates valid Article schema with ISO publication dates for insight articles", () => {
      const article = INSIGHT_ARTICLES[0];
      expect(article).toBeDefined();

      const schema = createArticleSchema(article);

      expect(schema["@context"]).toBe("https://schema.org");
      expect(schema["@type"]).toBe("Article");
      expect(schema["@id"]).toBe(`https://libragems1.com/insights/${article.slug}#article`);
      expect(schema.headline).toBe(article.title);
      expect(schema.description).toBe(article.excerpt);
      expect(schema.datePublished).toBe("2026-10-01");
      expect(schema.dateModified).toBe("2026-10-01");
      expect(schema.url).toBe(`https://libragems1.com/insights/${article.slug}`);
      expect(schema.author).toEqual({
        "@type": "Organization",
        name: "Libra Gems Gemological Trading Desk",
        url: "https://libragems1.com",
      });
      expect(schema.publisher).toEqual({
        "@type": "Organization",
        "@id": "https://libragems1.com/#organization",
        name: "Libra Gems & Trading Co., Ltd.",
        url: "https://libragems1.com",
        logo: {
          "@type": "ImageObject",
          url: "https://libragems1.com/images/branding/real-gem-icon.png",
          width: 512,
          height: 512,
        },
      });
    });

    it("generates CollectionPage schema for the insights index page", () => {
      const schema = createInsightsCollectionSchema(INSIGHT_ARTICLES);
      expect(schema["@type"]).toBe("CollectionPage");
      expect(schema["@id"]).toBe("https://libragems1.com/insights#collectionpage");
      expect(schema.url).toBe("https://libragems1.com/insights");
      expect(schema.mainEntity?.numberOfItems).toBe(INSIGHT_ARTICLES.length);
    });
  });

  describe("createCollectionPageSchema() & Duplicate @id Prevention", () => {
    it("generates CollectionPage schema with populated ItemList and omits mainEntity when empty", () => {
      const gems = getAllGemstones();
      const schema = createCollectionPageSchema(gems, { path: "/gemstones/rough" });

      expect(schema["@context"]).toBe("https://schema.org");
      expect(schema["@type"]).toBe("CollectionPage");
      expect(schema["@id"]).toBe("https://libragems1.com/gemstones/rough#collectionpage");
      expect(schema.url).toBe("https://libragems1.com/gemstones/rough");
      expect(schema.mainEntity?.["@type"]).toBe("ItemList");
      expect(schema.mainEntity?.numberOfItems).toBe(gems.length);
      expect(schema.mainEntity?.itemListElement[0].url).toBe(
        `https://libragems1.com/gemstones/${gems[0].slug}`
      );

      const emptyCategorySchema = createCollectionPageSchema([], { path: "/gemstones/beads" });
      expect(emptyCategorySchema["@type"]).toBe("CollectionPage");
      expect(emptyCategorySchema.url).toBe("https://libragems1.com/gemstones/beads");
      expect(emptyCategorySchema.mainEntity).toBeUndefined();
    });

    it("creates ContactPage referencing #localbusiness without duplicating LocalBusiness and maintains unique @id values", () => {
      const org = createOrganizationSchema();
      const site = createWebSiteSchema();
      const local = createLocalBusinessSchema();
      const contact = createContactPageSchema();
      const product = createGemstoneProductSchema(getAllGemstones()[0]);

      expect(contact["@type"]).toBe("ContactPage");
      expect(contact.mainEntity).toEqual({ "@id": "https://libragems1.com/#localbusiness" });

      const ids = [org["@id"], site["@id"], local["@id"], contact["@id"], product["@id"]];
      expect(new Set(ids).size).toBe(ids.length);
    });
  });
});
