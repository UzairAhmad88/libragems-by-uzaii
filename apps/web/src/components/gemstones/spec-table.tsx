import { GemstoneProduct } from "@/types/gemstone";
import { Badge } from "@/components/ui/badge";

export interface SpecTableProps {
  product: GemstoneProduct;
}

export function SpecTable({ product }: SpecTableProps) {
  const originVariant =
    product.origin.status === "verified"
      ? "verified"
      : product.origin.status === "trade_consensus"
      ? "accent"
      : "pending";

  const treatmentVariant =
    product.treatment.cibjoCode === "N"
      ? "untreated"
      : product.treatment.cibjoCode === "T"
      ? "stabilized"
      : "default";

  const rows: Array<{ label: string; content: React.ReactNode }> = [];

  if (product.species || product.variety) {
    rows.push({
      label: "Species / Variety",
      content: (
        <span className="text-sm font-medium text-forest-deep">
          {[product.species, product.variety].filter(Boolean).join(" • ")}
        </span>
      ),
    });
  }

  if (product.cutStyle) {
    rows.push({
      label: "Cut / Shape",
      content: <span className="text-sm font-medium text-ink">{product.cutStyle}</span>,
    });
  }

  if (product.chemicalFormula) {
    rows.push({
      label: "Chemical Formula",
      content: <span className="text-sm font-mono text-ink">{product.chemicalFormula}</span>,
    });
  }

  if (product.crystalSystem) {
    rows.push({
      label: "Crystal System",
      content: <span className="text-sm text-ink">{product.crystalSystem}</span>,
    });
  }

  if (product.hardness) {
    rows.push({
      label: "Mohs Hardness",
      content: <span className="text-sm font-medium tabular-nums text-ink">{product.hardness}</span>,
    });
  }

  if (product.specificGravity) {
    rows.push({
      label: "Specific Gravity (SG)",
      content: (
        <span className="text-sm font-medium tabular-nums text-ink">{product.specificGravity}</span>
      ),
    });
  }

  if (product.refractiveIndex) {
    rows.push({
      label: "Refractive Index (RI)",
      content: (
        <span className="text-sm font-medium tabular-nums text-ink">{product.refractiveIndex}</span>
      ),
    });
  }

  if (product.lotWeight || product.moq) {
    rows.push({
      label: "Weight & MOQ",
      content: (
        <span className="text-sm font-medium tabular-nums text-forest-deep">
          {[
            product.lotWeight,
            product.moq ? `Minimum Order: ${product.moq}` : "",
          ]
            .filter(Boolean)
            .join(" — ")}
        </span>
      ),
    });
  }

  if (product.lotId || product.stoneCount || product.individualWeightRange || product.colorRange) {
    rows.push({
      label: "Lot Composition",
      content: (
        <div className="space-y-1 text-sm text-ink">
          {product.lotId && (
            <p>
              <strong className="font-semibold text-forest-deep">Lot ID:</strong>{" "}
              <span className="font-mono">{product.lotId}</span>
            </p>
          )}
          {product.stoneCount && (
            <p>
              <strong className="font-semibold text-forest-deep">Number of Stones:</strong>{" "}
              {product.stoneCount} stones
            </p>
          )}
          {product.individualWeightRange && (
            <p>
              <strong className="font-semibold text-forest-deep">Individual Weight Range:</strong>{" "}
              {product.individualWeightRange}
            </p>
          )}
          {product.colorRange && (
            <p>
              <strong className="font-semibold text-forest-deep">Colour Range:</strong>{" "}
              {product.colorRange}
            </p>
          )}
        </div>
      ),
    });
  }

  if (product.dimensionsOrSieve) {
    rows.push({
      label: "Dimensions / Sizing",
      content: <span className="text-sm text-ink">{product.dimensionsOrSieve}</span>,
    });
  }

  if (product.colorTone || product.clarityDescription) {
    rows.push({
      label: "Colour & Clarity",
      content: (
        <div className="text-sm text-ink">
          {product.colorTone && <span className="font-medium text-forest-deep">{product.colorTone}</span>}
          {product.clarityDescription && (
            <span className="block mt-0.5 text-xs text-stone">{product.clarityDescription}</span>
          )}
        </div>
      ),
    });
  }

  if (product.origin.country || product.origin.importedFrom || product.origin.disclosureNote) {
    rows.push({
      label: "Geographic Origin & Import",
      content: (
        <div className="text-sm text-ink">
          <div className="flex flex-wrap items-center gap-2">
            {product.origin.country && (
              <span className="font-medium text-forest-deep">{product.origin.country}</span>
            )}
            {product.origin.region && (
              <span className="text-xs text-stone">({product.origin.region})</span>
            )}
            {product.origin.importedFrom && (
              <span className="text-xs text-stone">• Imported from: {product.origin.importedFrom}</span>
            )}
            <Badge variant={originVariant}>
              {product.origin.status === "verified"
                ? "Verified Provenance"
                : product.origin.status === "trade_consensus"
                ? "Trade Consensus"
                : "Origin Unverified"}
            </Badge>
          </div>
          {product.origin.disclosureNote && (
            <p className="mt-1 text-xs text-stone leading-relaxed">
              {product.origin.disclosureNote}
            </p>
          )}
        </div>
      ),
    });
  }

  rows.push({
    label: "CIBJO Treatment Status",
    content: (
      <div className="text-sm text-ink">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={treatmentVariant}>
            {product.treatment.name} (Code {product.treatment.cibjoCode})
          </Badge>
        </div>
        {product.treatment.disclosure && (
          <p className="mt-1 text-xs text-stone leading-relaxed">
            {product.treatment.disclosure}
          </p>
        )}
      </div>
    ),
  });

  rows.push({
    label: "Laboratory Certification",
    content: (
      <div className="text-sm text-ink">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-forest-deep">
            {product.certification.status === "certified"
              ? "Certified Report Attached"
              : product.certification.status === "pending_verification"
              ? "Independent Memo Arranged Upon Sale"
              : "Independent Memo Available on Request"}
          </span>
          {product.certification.memoReference && (
            <span className="font-mono text-xs text-stone">
              Ref: {product.certification.memoReference}
            </span>
          )}
        </div>
        {(product.certification.note || product.certification.availableLabs.length > 0) && (
          <p className="mt-1 text-xs text-stone leading-relaxed">
            {product.certification.note}{" "}
            {product.certification.availableLabs.length > 0 && (
              <>Available Bangkok testing labs: {product.certification.availableLabs.join(", ")}.</>
            )}
          </p>
        )}
      </div>
    ),
  });

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-ivory shadow-subtle">
      <div className="border-b border-border bg-offwhite px-4 sm:px-6 py-3 sm:py-4">
        <h3 className="font-heading text-lg font-bold text-forest-deep">
          Gemological &amp; Physical Specifications
        </h3>
        <p className="mt-0.5 text-xs text-stone">
          Documented physical specifications and commercial trading disclosures.
        </p>
      </div>

      <div className="divide-y divide-border">
        {rows.map((row, idx) => (
          <div
            key={row.label}
            className={`grid grid-cols-1 gap-1 px-4 sm:px-6 py-3 sm:py-3.5 sm:grid-cols-3 sm:gap-4 ${
              idx % 2 === 1 ? "bg-ivory/40" : ""
            }`}
          >
            <dt className="text-xs font-semibold uppercase tracking-wider text-stone">
              {row.label}
            </dt>
            <dd className="sm:col-span-2">{row.content}</dd>
          </div>
        ))}
      </div>
    </div>
  );
}
