"use client";

import * as React from "react";
import {
  UploadCloud,
  Star,
  ArrowLeft,
  ArrowRight,
  Trash2,
  AlertCircle,
  Loader2,
  RefreshCw,
  Image as ImageIcon,
} from "lucide-react";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  IMAGE_VIEW_OPTIONS,
  MAX_IMAGE_FILE_SIZE_BYTES,
  resolveGemstoneImageUrl,
} from "@/lib/gemstones/constants";
import { ImageViewType } from "@/types/database.types";

export interface UploadedGemImageItem {
  id?: string;
  storagePath: string;
  previewUrl: string;
  altText: string;
  caption: string;
  viewType: ImageViewType;
  displayOrder: number;
  isPrimary: boolean;
  isPlaceholder?: boolean;
}

interface UploadProgressItem {
  tempId: string;
  fileName: string;
  progress: number;
  error?: string;
}

interface GemstoneImageUploaderProps {
  images: UploadedGemImageItem[];
  onChange: (nextImages: UploadedGemImageItem[]) => void;
  productNameHint?: string;
  folderHint?: string;
  isLotCategory?: boolean;
  errorMessage?: string;
}

export function GemstoneImageUploader({
  images,
  onChange,
  productNameHint = "Gemstone",
  folderHint = "catalog",
  isLotCategory = false,
  errorMessage,
}: GemstoneImageUploaderProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const replaceInputRef = React.useRef<HTMLInputElement>(null);
  const replaceTargetIdxRef = React.useRef<number | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const [uploads, setUploads] = React.useState<UploadProgressItem[]>([]);
  const [localError, setLocalError] = React.useState<string | null>(null);

  const uploadSingleFile = (file: File): Promise<UploadedGemImageItem | null> => {
    return new Promise((resolve) => {
      if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
        setLocalError(
          `"${file.name}" rejected: only JPEG, PNG, and WebP photos are supported.`
        );
        resolve(null);
        return;
      }

      if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
        setLocalError(`"${file.name}" exceeds the 10 MB maximum file size.`);
        resolve(null);
        return;
      }

      const tempId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setUploads((prev) => [...prev, { tempId, fileName: file.name, progress: 5 }]);

      const defaultViewType = isLotCategory ? "overview" : "table";
      const xhr = new XMLHttpRequest();
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folderHint", folderHint);
      if (productNameHint) {
        formData.append("productName", productNameHint);
      }
      formData.append("viewType", defaultViewType);

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable) {
          const pct = Math.min(95, Math.max(10, Math.round((evt.loaded / evt.total) * 100)));
          setUploads((prev) =>
            prev.map((u) => (u.tempId === tempId ? { ...u, progress: pct } : u))
          );
        }
      };

      xhr.onload = () => {
        setUploads((prev) => prev.filter((u) => u.tempId !== tempId));
        try {
          const res = JSON.parse(xhr.responseText || "{}");
          if (xhr.status >= 200 && xhr.status < 300 && res.success) {
            const cleanBase = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
            resolve({
              storagePath: res.storagePath,
              previewUrl: res.publicUrl || resolveGemstoneImageUrl(res.storagePath),
              altText: productNameHint
                ? `${productNameHint} — ${cleanBase}`.slice(0, 280)
                : cleanBase,
              caption: "",
              viewType: isLotCategory ? "overview" : "table",
              displayOrder: 0,
              isPrimary: false,
              isPlaceholder: false,
            });
          } else {
            setLocalError(res.error || `Failed to upload "${file.name}".`);
            resolve(null);
          }
        } catch {
          setLocalError(`Unexpected upload response for "${file.name}".`);
          resolve(null);
        }
      };

      xhr.onerror = () => {
        setUploads((prev) => prev.filter((u) => u.tempId !== tempId));
        setLocalError(`Network error uploading "${file.name}".`);
        resolve(null);
      };

      xhr.open("POST", "/api/admin/gemstones/upload");
      xhr.send(formData);
    });
  };

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setLocalError(null);

    const files = Array.from(fileList);
    const uploadedResults: UploadedGemImageItem[] = [];

    for (const file of files) {
      const uploaded = await uploadSingleFile(file);
      if (uploaded) {
        uploadedResults.push(uploaded);
      }
    }

    if (uploadedResults.length > 0) {
      const merged = [...images, ...uploadedResults].map((item, index) => ({
        ...item,
        displayOrder: index + 1,
        isPrimary:
          images.some((existing) => existing.isPrimary)
            ? item.isPrimary
            : index === 0,
      }));
      onChange(merged);
    }
  };

  const setAsPrimary = (index: number) => {
    const next = images.map((img, i) => ({
      ...img,
      isPrimary: i === index,
    }));
    onChange(next);
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    onChange(copy.map((img, i) => ({ ...img, displayOrder: i + 1 })));
  };

  const removeImage = async (index: number) => {
    const target = images[index];
    if (!target) return;

    const remaining = images.filter((_, i) => i !== index);
    const reindexed = remaining.map((img, i) => ({
      ...img,
      displayOrder: i + 1,
      isPrimary: remaining.some((r) => r.isPrimary) ? img.isPrimary : i === 0,
    }));
    onChange(reindexed);

    // Best-effort cleanup of uploaded bucket object if not a static library image
    if (
      target.storagePath &&
      !target.storagePath.startsWith("/images/gemstones/")
    ) {
      fetch("/api/admin/gemstones/upload", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storagePath: target.storagePath }),
      }).catch(() => {});
    }
  };

  const triggerReplaceImage = (index: number) => {
    replaceTargetIdxRef.current = index;
    replaceInputRef.current?.click();
  };

  const handleReplaceFileSelected = async (fileList: FileList | null) => {
    const idx = replaceTargetIdxRef.current;
    replaceTargetIdxRef.current = null;
    if (idx === null || !fileList || fileList.length === 0) return;

    const existing = images[idx];
    if (!existing) return;

    setLocalError(null);
    const uploaded = await uploadSingleFile(fileList[0]);
    if (!uploaded) return;

    const next = images.map((img, i) =>
      i === idx
        ? {
            ...img,
            storagePath: uploaded.storagePath,
            previewUrl: uploaded.previewUrl,
            altText: img.altText || uploaded.altText,
            isPlaceholder: false,
          }
        : img
    );
    onChange(next);

    if (
      existing.storagePath &&
      !existing.storagePath.startsWith("/images/gemstones/")
    ) {
      fetch("/api/admin/gemstones/upload", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storagePath: existing.storagePath }),
      }).catch(() => {});
    }
  };

  const updateField = (
    index: number,
    patch: Partial<Pick<UploadedGemImageItem, "altText" | "caption" | "viewType">>
  ) => {
    onChange(images.map((img, i) => (i === index ? { ...img, ...patch } : img)));
  };

  return (
    <div className="space-y-4">
      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 sm:p-8 text-center cursor-pointer transition-colors ${
          isDragging
            ? "border-forest bg-forest/5"
            : "border-border bg-ivory/40 hover:border-champagne hover:bg-ivory"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <input
          ref={replaceInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            handleReplaceFileSelected(e.target.files);
            e.target.value = "";
          }}
        />
        <div className="h-11 w-11 rounded-full bg-forest/10 flex items-center justify-center text-forest mb-3">
          <UploadCloud className="h-5 w-5" />
        </div>
        <p className="text-sm font-semibold text-forest-deep">
          {isLotCategory
            ? "Click or drag-and-drop Lot Photographs here"
            : "Click or drag-and-drop Gemstone Photographs here"}
        </p>
        <p className="mt-1 text-xs text-stone">
          JPEG, PNG, or WebP • Max 10 MB per photo • Upload multiple angles (table, profile, scale, macro)
        </p>
      </div>

      {/* Errors */}
      {(localError || errorMessage) && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />
          <span>{localError || errorMessage}</span>
        </div>
      )}

      {/* Active Uploads Progress */}
      {uploads.length > 0 && (
        <div className="space-y-2">
          {uploads.map((u) => (
            <div
              key={u.tempId}
              className="rounded-lg border border-border bg-white p-3 text-xs space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-medium text-ink truncate">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-forest" />
                  {u.fileName}
                </span>
                <span className="font-mono text-[11px] font-bold text-forest-deep">
                  {u.progress}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-beige">
                <div
                  className="h-full bg-forest transition-all duration-150"
                  style={{ width: `${u.progress}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Uploaded Images Gallery Grid */}
      {images.length === 0 ? (
        <div className="rounded-xl border border-border/70 bg-ivory/30 p-6 text-center text-xs text-stone flex flex-col items-center gap-2">
          <ImageIcon className="h-6 w-6 text-stone/50" />
          <p>
            No images uploaded yet. You can save as a Draft without images, or upload at least 1 real photo before publishing.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((img, idx) => (
            <div
              key={`${img.storagePath}-${idx}`}
              className={`rounded-xl border bg-white p-3 shadow-subtle flex flex-col gap-3 ${
                img.isPrimary ? "border-champagne ring-1 ring-champagne/40" : "border-border"
              }`}
            >
              {/* Preview Image */}
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-offwhite border border-border/60">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.previewUrl || resolveGemstoneImageUrl(img.storagePath)}
                  alt={img.altText || productNameHint}
                  className="h-full w-full object-cover"
                />

                <div className="absolute left-2 top-2 flex items-center gap-1.5">
                  <span className="rounded bg-forest-deep/85 px-2 py-0.5 text-[10px] font-bold text-white">
                    #{idx + 1}
                  </span>
                  {img.isPrimary && (
                    <span className="inline-flex items-center gap-1 rounded bg-champagne px-2 py-0.5 text-[10px] font-bold text-forest-deep shadow-sm">
                      <Star className="h-3 w-3 fill-current" />
                      Cover
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => removeImage(idx)}
                  aria-label={`Remove image ${idx + 1}`}
                  className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-red-600/90 text-white hover:bg-red-700 transition-colors shadow-sm"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Cover & Order Controls */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setAsPrimary(idx)}
                  disabled={img.isPrimary}
                  className={`flex-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                    img.isPrimary
                      ? "bg-champagne/20 text-forest-deep cursor-default"
                      : "border border-border bg-ivory text-forest-deep hover:border-champagne"
                  }`}
                >
                  {img.isPrimary ? "Primary Cover Image" : "Set as Cover"}
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => triggerReplaceImage(idx)}
                    title="Replace image"
                    aria-label={`Replace image ${idx + 1}`}
                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-border bg-ivory px-2 text-[10px] font-semibold text-forest-deep hover:border-champagne"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Replace</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => moveImage(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move left"
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-ivory text-ink hover:bg-beige disabled:opacity-40"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveImage(idx, 1)}
                    disabled={idx === images.length - 1}
                    aria-label="Move right"
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-ivory text-ink hover:bg-beige disabled:opacity-40"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* View Type */}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone">
                  View Angle
                </label>
                <select
                  value={img.viewType}
                  onChange={(e) =>
                    updateField(idx, { viewType: e.target.value as ImageViewType })
                  }
                  className="mt-1 block w-full rounded-lg border border-border bg-ivory/60 px-2.5 py-1.5 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
                >
                  {IMAGE_VIEW_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Descriptive Alt Text */}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone">
                  Descriptive Alt Text *
                </label>
                <input
                  type="text"
                  value={img.altText}
                  onChange={(e) => updateField(idx, { altText: e.target.value })}
                  placeholder="Describe color, cut angle, and scale..."
                  className="mt-1 block w-full rounded-lg border border-border bg-ivory/60 px-2.5 py-1.5 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
                />
              </div>

              {/* Optional Caption */}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone">
                  Caption (Optional)
                </label>
                <input
                  type="text"
                  value={img.caption}
                  onChange={(e) => updateField(idx, { caption: e.target.value })}
                  placeholder="Shown under 5500K daylight..."
                  className="mt-1 block w-full rounded-lg border border-border bg-ivory/60 px-2.5 py-1.5 text-xs text-ink focus:border-forest focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
