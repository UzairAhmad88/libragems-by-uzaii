"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Edit3,
  Eye,
  ExternalLink,
  Trash2,
  Loader2,
  AlertTriangle,
  Plus,
  FilterX,
  CheckCircle2,
  Globe,
  EyeOff,
  Copy,
} from "lucide-react";
import { AdminGemstoneRecord } from "@/lib/gemstones/mapper";
import {
  AVAILABILITY_STATUS_OPTIONS,
  CORE_CATEGORY_OPTIONS,
  CURRENCY_OPTIONS,
  isProductAvailable,
  normalizeAvailabilityStatus,
  PUBLICATION_STATUS_OPTIONS,
} from "@/lib/gemstones/constants";
import { AdminRole } from "@/types/database.types";
import { hasPermission } from "@/lib/auth/permissions";

interface CategoryFilterOption {
  id: string;
  name: string;
  slug: string;
}

interface AdminGemstonesTableProps {
  initialGemstones: AdminGemstoneRecord[];
  categories: CategoryFilterOption[];
  adminRole: AdminRole;
}

export function AdminGemstonesTable({
  initialGemstones,
  categories,
  adminRole,
}: AdminGemstonesTableProps) {
  const router = useRouter();
  const [gemstones, setGemstones] = React.useState<AdminGemstoneRecord[]>(initialGemstones);
  const [search, setSearch] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [publicationFilter, setPublicationFilter] = React.useState("all");
  const [availabilityFilter, setAvailabilityFilter] = React.useState("all");

  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<AdminGemstoneRecord | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const canWrite = hasPermission(adminRole, "gemstones:write");
  const canDelete = hasPermission(adminRole, "gemstones:delete");

  const categoryNameMap = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const c of CORE_CATEGORY_OPTIONS) map.set(c.id, c.name);
    for (const c of categories) map.set(c.id, c.name);
    return map;
  }, [categories]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return gemstones.filter((gem) => {
      if (q) {
        const hay = [
          gem.name,
          gem.lotReference,
          gem.variety,
          gem.species,
          gem.origin.country,
          gem.lotId || "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (categoryFilter !== "all") {
        const catSlug = categories.find((c) => c.id === categoryFilter)?.slug;
        const matchesDirect = gem.categoryId === categoryFilter;
        const matchesSection = catSlug && gem.catalogCategory === catSlug;
        if (!matchesDirect && !matchesSection) return false;
      }

      if (publicationFilter !== "all") {
        const pub = gem.publicationStatus || "draft";
        if (pub !== publicationFilter) return false;
      }

      if (availabilityFilter !== "all") {
        const normalizedAvail = normalizeAvailabilityStatus(gem.availabilityStatus);
        if (normalizedAvail !== availabilityFilter) return false;
      }

      return true;
    });
  }, [gemstones, search, categoryFilter, publicationFilter, availabilityFilter, categories]);

  const stats = React.useMemo(() => {
    return {
      total: gemstones.length,
      published: gemstones.filter((g) => g.publicationStatus === "published").length,
      drafts: gemstones.filter((g) => (g.publicationStatus || "draft") === "draft").length,
      unpublished: gemstones.filter((g) => g.publicationStatus === "unpublished").length,
      unavailableCount: gemstones.filter((g) => !isProductAvailable(g.availabilityStatus)).length,
    };
  }, [gemstones]);

  const handleQuickPatch = async (
    gem: AdminGemstoneRecord,
    patch: {
      publicationStatus?: "draft" | "published" | "unpublished";
      availabilityStatus?: "available" | "unavailable";
    }
  ) => {
    setBusyId(gem.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/gemstones/${encodeURIComponent(gem.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quickPatch: true, ...patch }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          message: data.error || "Failed to update product status.",
        });
      } else {
        setGemstones((prev) => prev.map((g) => (g.id === gem.id ? data.gemstone : g)));
        setFeedback({
          type: "success",
          message: `Updated ${gem.lotReference} (${gem.name}).`,
        });
        router.refresh();
      }
    } catch {
      setFeedback({ type: "error", message: "Network error updating product status." });
    } finally {
      setBusyId(null);
    }
  };

  const handleDuplicate = async (gem: AdminGemstoneRecord) => {
    setBusyId(gem.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/gemstones/${encodeURIComponent(gem.id)}/duplicate`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.gemstone) {
        setFeedback({
          type: "error",
          message: data.error || "Failed to duplicate product.",
        });
      } else {
        setGemstones((prev) => [data.gemstone, ...prev]);
        setFeedback({
          type: "success",
          message: `Created draft duplicate ${data.gemstone.lotReference} (${data.gemstone.name}).`,
        });
        router.refresh();
      }
    } catch {
      setFeedback({ type: "error", message: "Network error duplicating product." });
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setBusyId(target.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/gemstones/${encodeURIComponent(target.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: "error", message: data.error || "Failed to delete product." });
      } else {
        setGemstones((prev) => prev.filter((g) => g.id !== target.id));
        setFeedback({
          type: "success",
          message: `Deleted product ${target.lotReference} (${target.name}).`,
        });
        router.refresh();
      }
    } catch {
      setFeedback({ type: "error", message: "Network error deleting product." });
    } finally {
      setBusyId(null);
      setDeleteTarget(null);
    }
  };

  const resetFilters = () => {
    setSearch("");
    setCategoryFilter("all");
    setPublicationFilter("all");
    setAvailabilityFilter("all");
  };

  const publicationBadge = (status?: string) => {
    switch (status) {
      case "published":
        return "bg-emerald-100 text-emerald-800 border-emerald-200";
      case "unpublished":
        return "bg-amber-100 text-amber-900 border-amber-200";
      default:
        return "bg-stone/10 text-stone border-border";
    }
  };

  const availabilityBadge = (status?: string) => {
    return isProductAvailable(status)
      ? "bg-forest/10 text-forest-deep border-forest/20"
      : "bg-stone/15 text-stone border-border";
  };

  const formatAdminPricing = (gem: AdminGemstoneRecord) => {
    const isPublicPrice =
      gem.pricingMode === "public_price" || (Boolean(gem.isPriceVisible) && gem.enquiryOnly === false);
    if (isPublicPrice && typeof gem.priceAmount === "number" && gem.priceAmount > 0) {
      const curr = CURRENCY_OPTIONS.find((c) => c.value === (gem.priceCurrency || "USD"));
      const symbol = curr?.symbol || "$";
      return {
        isPublic: true,
        label: "Public Price",
        value: `${gem.priceCurrency || "USD"} ${symbol}${gem.priceAmount.toLocaleString("en-US")}`,
      };
    }
    return {
      isPublic: false,
      label: "Enquiry for Price",
      value: gem.priceAmount ? `Admin ref: ${gem.priceCurrency || "USD"} ${gem.priceAmount.toLocaleString("en-US")}` : "Price hidden publicly",
    };
  };

  const formatUpdatedDate = (iso?: string) => {
    if (!iso) return "—";
    try {
      return new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(new Date(iso));
    } catch {
      return "—";
    }
  };

  return (
    <div className="space-y-6">
      {/* Status Summary Cards */}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-5">
        <div className="rounded-xl border border-border bg-white p-3.5 shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-stone">
            Total Inventory
          </span>
          <p className="mt-1 font-serif text-2xl font-medium text-forest-deep">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-border bg-white p-3.5 shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
            Published Live
          </span>
          <p className="mt-1 font-serif text-2xl font-medium text-emerald-800">{stats.published}</p>
        </div>
        <div className="rounded-xl border border-border bg-white p-3.5 shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-stone">
            Drafts
          </span>
          <p className="mt-1 font-serif text-2xl font-medium text-ink">{stats.drafts}</p>
        </div>
        <div className="rounded-xl border border-border bg-white p-3.5 shadow-subtle">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-800">
            Unpublished
          </span>
          <p className="mt-1 font-serif text-2xl font-medium text-amber-900">{stats.unpublished}</p>
        </div>
        <div className="rounded-xl border border-border bg-white p-3.5 shadow-subtle col-span-2 sm:col-span-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-stone">
            Unavailable
          </span>
          <p className="mt-1 font-serif text-2xl font-medium text-forest-deep">
            {stats.unavailableCount}
          </p>
        </div>
      </div>

      {/* Feedback Notice */}
      {feedback && (
        <div
          className={`rounded-xl border p-3.5 text-xs flex items-center justify-between gap-3 ${
            feedback.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-red-700 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Multi-Facet Filter Bar */}
      <div className="rounded-xl border border-border bg-white p-4 shadow-subtle">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="h-4 w-4 text-stone absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, SKU, variety, origin, or Lot ID..."
              aria-label="Search products"
              className="w-full rounded-lg border border-border bg-ivory/50 pl-9 pr-3 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="w-full rounded-lg border border-border bg-ivory/50 px-3 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={publicationFilter}
              onChange={(e) => setPublicationFilter(e.target.value)}
              aria-label="Filter by publication status"
              className="w-full rounded-lg border border-border bg-ivory/50 px-3 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            >
              <option value="all">All Statuses</option>
              {PUBLICATION_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.value.charAt(0).toUpperCase() + opt.value.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              aria-label="Filter by availability"
              className="w-full rounded-lg border border-border bg-ivory/50 px-3 py-2 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
            >
              <option value="all">All Availability</option>
              {AVAILABILITY_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label.split(" /")[0]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Empty States or Product Table */}
      {gemstones.length === 0 ? (
        <div className="rounded-xl border border-border bg-white p-12 text-center space-y-3 shadow-subtle">
          <p className="font-serif text-xl text-forest-deep">No gemstone products added yet</p>
          <p className="text-xs text-stone max-w-md mx-auto">
            Create your first Faceted Single Stone or Gemstone Lot with authentic studio photos, specifications, and availability controls.
          </p>
          {canWrite && (
            <Link
              href="/admin/gemstones/new"
              className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-forest-deep"
            >
              <Plus className="h-4 w-4" />
              <span>Add First Product</span>
            </Link>
          )}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-border bg-white p-10 text-center space-y-3 shadow-subtle">
          <p className="font-serif text-lg text-forest-deep">No products match your current filters</p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-ivory px-4 py-2 text-xs font-semibold text-forest-deep hover:border-champagne"
          >
            <FilterX className="h-3.5 w-3.5" />
            <span>Reset Filters</span>
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-white shadow-subtle">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-ivory/60 text-stone uppercase tracking-wider font-semibold text-[10px]">
                  <th className="p-3.5">Product</th>
                  <th className="p-3.5">SKU</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Pricing</th>
                  <th className="p-3.5">Publication</th>
                  <th className="p-3.5">Availability</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((gem) => {
                  const thumb = gem.images?.[0]?.src || "/images/gemstones/hero-editorial-inventory.jpg";
                  const categoryLabel =
                    (gem.categoryId && categoryNameMap.get(gem.categoryId)) ||
                    (gem.catalogCategory === "faceted-single-stones"
                      ? "Faceted Single Stones"
                      : "Gemstone Lots");
                  const pubStatus = gem.publicationStatus || "draft";
                  const availStatus = normalizeAvailabilityStatus(gem.availabilityStatus);
                  const pricingInfo = formatAdminPricing(gem);
                  const isBusy = busyId === gem.id;

                  return (
                    <tr key={gem.id} className="hover:bg-ivory/30 transition-colors">
                      {/* Image + Product Name */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-3 min-w-[220px]">
                          <div className="h-12 w-14 shrink-0 overflow-hidden rounded-lg border border-border bg-offwhite">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={thumb}
                              alt={gem.name}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div>
                            <Link
                              href={`/admin/gemstones/${encodeURIComponent(gem.id)}`}
                              className="font-semibold text-ink hover:text-forest transition-colors line-clamp-1"
                            >
                              {gem.name}
                            </Link>
                            <span className="block text-[11px] text-stone mt-0.5">
                              {gem.variety || gem.species || gem.form}
                              {gem.lotWeight ? ` • ${gem.lotWeight}` : ""}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* SKU */}
                      <td className="p-3.5 font-mono font-bold text-forest-deep whitespace-nowrap">
                        {gem.lotReference}
                      </td>

                      {/* Category */}
                      <td className="p-3.5 text-ink whitespace-nowrap">
                        <span className="inline-block rounded-full bg-ivory px-2.5 py-0.5 text-[11px] font-medium border border-border">
                          {categoryLabel}
                        </span>
                      </td>

                      {/* Pricing Mode */}
                      <td className="p-3.5 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold border ${
                            pricingInfo.isPublic
                              ? "bg-champagne/25 text-forest-deep border-champagne/50"
                              : "bg-ivory text-stone border-border"
                          }`}
                        >
                          {pricingInfo.label}
                        </span>
                        <span className="block text-[10px] text-stone mt-0.5">
                          {pricingInfo.value}
                        </span>
                      </td>

                      {/* Publication Status */}
                      <td className="p-3.5 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold uppercase border ${publicationBadge(
                            pubStatus
                          )}`}
                        >
                          {pubStatus}
                        </span>
                        <span className="block text-[10px] text-stone/80 mt-0.5">
                          {formatUpdatedDate(gem.updatedAt)}
                        </span>
                      </td>

                      {/* Availability */}
                      <td className="p-3.5 whitespace-nowrap">
                        {canWrite ? (
                          <select
                            aria-label={`Availability for ${gem.name}`}
                            value={availStatus}
                            disabled={isBusy}
                            onChange={(e) =>
                              handleQuickPatch(gem, {
                                availabilityStatus: e.target.value as "available" | "unavailable",
                              })
                            }
                            className={`rounded px-2 py-1 text-[10px] font-semibold uppercase border focus:outline-none ${availabilityBadge(
                              availStatus
                            )}`}
                          >
                            {AVAILABILITY_STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold uppercase border ${availabilityBadge(
                              availStatus
                            )}`}
                          >
                            {availStatus === "available" ? "Available" : "Unavailable"}
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin text-forest" />}

                          <Link
                            href={`/admin/gemstones/${encodeURIComponent(gem.id)}`}
                            className="inline-flex items-center gap-1 rounded-md border border-border bg-ivory px-2.5 py-1 font-medium text-forest-deep hover:border-forest transition-colors"
                            title="Edit Product"
                          >
                            <Edit3 className="h-3 w-3" />
                            <span>Edit</span>
                          </Link>

                          <Link
                            href={`/admin/gemstones/${encodeURIComponent(gem.id)}/preview`}
                            className="inline-flex items-center gap-1 rounded-md border border-border bg-white px-2.5 py-1 font-medium text-stone hover:text-ink transition-colors"
                            title="Preview Public Presentation"
                          >
                            <Eye className="h-3 w-3" />
                            <span>Preview</span>
                          </Link>

                          {canWrite && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleQuickPatch(gem, {
                                  publicationStatus:
                                    pubStatus === "published" ? "unpublished" : "published",
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-border bg-white px-2 py-1 text-[11px] font-medium text-forest hover:border-champagne transition-colors"
                              title={
                                pubStatus === "published"
                                  ? "Unpublish from live website"
                                  : "Publish to live website"
                              }
                            >
                              {pubStatus === "published" ? (
                                <>
                                  <EyeOff className="h-3 w-3 text-amber-700" />
                                  <span>Unpublish</span>
                                </>
                              ) : (
                                <>
                                  <Globe className="h-3 w-3 text-emerald-700" />
                                  <span>Publish</span>
                                </>
                              )}
                            </button>
                          )}

                          {canWrite && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDuplicate(gem)}
                              aria-label={`Duplicate ${gem.name}`}
                              className="inline-flex items-center gap-1 rounded-md border border-border bg-white px-2 py-1 text-[11px] font-medium text-ink hover:border-champagne transition-colors"
                              title="Duplicate Product Safely as Draft"
                            >
                              <Copy className="h-3 w-3 text-stone" />
                              <span>Duplicate</span>
                            </button>
                          )}

                          {pubStatus === "published" && (
                            <Link
                              href={`/gemstones/${gem.slug}`}
                              target="_blank"
                              className="inline-flex items-center justify-center rounded-md border border-border bg-white p-1.5 text-stone hover:text-forest transition-colors"
                              title="Open Live Public Page"
                            >
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          )}

                          {canDelete && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setDeleteTarget(gem)}
                              aria-label={`Delete ${gem.name}`}
                              className="inline-flex items-center justify-center rounded-md border border-red-200 bg-red-50 p-1.5 text-red-700 hover:bg-red-100 transition-colors"
                              title="Delete Product"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm product deletion"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-medium text-ink">
                  Delete Gemstone Product?
                </h3>
                <p className="mt-1 text-xs text-stone leading-relaxed">
                  You are about to permanently delete{" "}
                  <strong className="text-ink">{deleteTarget.name}</strong> (SKU:{" "}
                  <span className="font-mono font-bold">{deleteTarget.lotReference}</span>) and remove its uploaded product images. Existing customer enquiries will remain preserved.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={busyId === deleteTarget.id}
                className="rounded-full border border-border px-4 py-2 text-xs font-semibold text-stone hover:bg-ivory"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={busyId === deleteTarget.id}
                className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-5 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {busyId === deleteTarget.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Delete Permanently</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
