import { GemstoneProduct } from "@/types/gemstone";
import { resolveGemstoneImageUrl } from "@/lib/gemstones/constants";
import { getCanonicalUrl } from "@/lib/seo/site-url";

const GENERIC_STEM_PATTERN =
  /^(?:img|image|photo|pic|picture|dsc|pxl|dcim|mvimg|screenshot|untitled|file|gem|gemstone|stone|asset)[-_ ]*\d*$/i;

const GENERIC_ALT_PATTERN =
  /^(?:img|image|photo|pic|picture|gemstone(?:\s+photo|\s+image)?|product(?:\s+photo|\s+image)?|stone(?:\s+photo)?|placeholder|thumbnail|untitled|dsc\d*|pxl\d*)[-_.\s#]*\d*$/i;

const VALID_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp"]);

/**
 * Checks whether a user-supplied filename or folder hint contains unsafe
 * path traversal characters, directory separators, or null bytes.
 */
export function hasUnsafeUploadFilename(rawValue: string | null | undefined): boolean {
  if (!rawValue) return false;
  const val = String(rawValue);
  return (
    val.includes("..") ||
    val.includes("/") ||
    val.includes("\\") ||
    val.includes("\0")
  );
}

/**
 * Converts arbitrary input into lowercase ASCII kebab-case with repeated
 * separators collapsed and edge hyphens trimmed.
 */
export function toSeoKebabSlug(raw: string, maxLength = 50): string {
  const normalized = raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!normalized) return "";
  return normalized.slice(0, maxLength).replace(/-+$/g, "");
}

export function sanitizeUploadFolderHint(rawFolder: string | null | undefined): string {
  const cleaned = toSeoKebabSlug(String(rawFolder ?? ""), 48);
  return cleaned || "catalog";
}

export interface BuildSeoUploadFilenameOptions {
  productName?: string | null;
  viewType?: string | null;
  originalFilename?: string | null;
  extension: string;
  uniqueSuffix?: string;
}

/**
 * Builds a deterministic, collision-resistant, lowercase kebab-case filename
 * grounded strictly in verified product/view context and original file basename.
 */
export function buildSeoUploadFilename({
  productName,
  viewType,
  originalFilename,
  extension,
  uniqueSuffix,
}: BuildSeoUploadFilenameOptions): string {
  const cleanExt = extension.toLowerCase().replace(/[^a-z0-9]/g, "");
  const safeExt = VALID_EXTENSIONS.has(cleanExt) ? cleanExt : "jpg";

  const productSlug = productName ? toSeoKebabSlug(productName, 44) : "";
  const viewSlug = viewType ? toSeoKebabSlug(viewType, 20) : "";

  const baseWithoutExt = String(originalFilename ?? "")
    .split(/[\\/]/)
    .pop()
    ?.replace(/\.[^.]+$/, "") ?? "";
  const rawStemSlug = toSeoKebabSlug(baseWithoutExt, 36);
  const stemIsGeneric = !rawStemSlug || GENERIC_STEM_PATTERN.test(baseWithoutExt.trim());

  const parts: string[] = [];
  if (productSlug) {
    parts.push(productSlug);
  }
  if (viewSlug && (!productSlug || !productSlug.includes(viewSlug))) {
    parts.push(viewSlug);
  }
  if (rawStemSlug && (!productSlug || (!stemIsGeneric && !productSlug.includes(rawStemSlug)))) {
    parts.push(rawStemSlug);
  }

  const baseSlug =
    parts.join("-").replace(/-{2,}/g, "-").slice(0, 72).replace(/-+$/g, "") || "gemstone";

  const suffixSlug = uniqueSuffix ? toSeoKebabSlug(uniqueSuffix, 24) : "";
  return suffixSlug ? `${baseSlug}-${suffixSlug}.${safeExt}` : `${baseSlug}.${safeExt}`;
}

export interface ResolveGemstoneAltOptions {
  alt?: string | null;
  productName: string;
  viewType?: string | null;
  caption?: string | null;
}

/**
 * Ensures every gemstone product image renders concise, factual alt text,
 * replacing missing, empty, generic ("image1", "gemstone photo"), or overly long
 * values with a grounded product-and-view description without fabricating specs.
 */
export function resolveGemstoneImageAlt({
  alt,
  productName,
  viewType,
  caption,
}: ResolveGemstoneAltOptions): string {
  const safeProduct = productName.trim() || "Wholesale Gemstone";
  const rawAlt = (alt ?? "").replace(/\s+/g, " ").trim();
  const isGenericAlt = !rawAlt || rawAlt.length < 5 || GENERIC_ALT_PATTERN.test(rawAlt);

  if (!isGenericAlt) {
    if (rawAlt.length <= 140) return rawAlt;
    return `${rawAlt.slice(0, 137).trimEnd()}...`;
  }

  const cleanCaption = (caption ?? "").replace(/\s+/g, " ").trim();
  if (
    cleanCaption &&
    cleanCaption.length >= 6 &&
    cleanCaption.length <= 120 &&
    !GENERIC_ALT_PATTERN.test(cleanCaption)
  ) {
    return cleanCaption.toLowerCase().includes(safeProduct.toLowerCase())
      ? cleanCaption
      : `${safeProduct} — ${cleanCaption}`.slice(0, 140);
  }

  const cleanView = (viewType ?? "").trim().toLowerCase();
  return cleanView ? `${safeProduct} — ${cleanView} view` : `${safeProduct} wholesale gemstone view`;
}

/**
 * Extracts validated, canonical, deduplicated public image URLs for a published
 * gemstone sitemap entry. Excludes empty values, data URIs, placeholders,
 * and private /admin or /api paths.
 */
export function getSitemapProductImages(gemstone: GemstoneProduct, maxImages = 5): string[] {
  const candidates = [
    ...(gemstone.images || []).map((img) => (img.isPlaceholder ? "" : img.src)),
    gemstone.socialImagePath || "",
  ];

  const seen = new Set<string>();
  const validUrls: string[] = [];

  for (const raw of candidates) {
    const trimmed = (raw ?? "").trim();
    if (!trimmed) continue;
    if (trimmed.startsWith("data:") || trimmed.startsWith("blob:")) continue;
    if (trimmed.includes("..")) continue;
    if (trimmed.startsWith("/admin") || trimmed.startsWith("/api")) continue;
    if (trimmed.toLowerCase().includes("placeholder")) continue;

    const resolved = /^https?:\/\//i.test(trimmed) || trimmed.startsWith("/")
      ? trimmed
      : resolveGemstoneImageUrl(trimmed);

    const absolute = /^https?:\/\//i.test(resolved)
      ? resolved
      : resolved.startsWith("/")
      ? getCanonicalUrl(resolved)
      : "";

    if (!absolute) continue;

    try {
      const parsed = new URL(absolute);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") continue;
      if (parsed.pathname.startsWith("/admin") || parsed.pathname.startsWith("/api")) continue;
      const canonical = parsed.toString();
      if (!seen.has(canonical)) {
        seen.add(canonical);
        validUrls.push(canonical);
      }
    } catch {
      continue;
    }

    if (validUrls.length >= maxImages) break;
  }

  return validUrls;
}
