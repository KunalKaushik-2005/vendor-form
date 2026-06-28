import { Button } from "@/components/ui/button";
import { FileText, Loader2, Pencil, Send } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { calcFinalPrice, type VendorFormData } from "@/lib/vendor-form";
import type { ProgressState } from "@/lib/vendor-upload";

interface Props {
  data: VendorFormData;
  onEdit: () => void;
  onSubmit: () => void;
  submitting: boolean;
  progress: ProgressState;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-border/60 py-2 last:border-0 sm:flex-row sm:items-baseline sm:gap-4 sm:py-2.5">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground sm:w-44 sm:shrink-0">
        {label}
      </dt>
      <dd className="text-sm text-foreground">{value || <span className="text-muted-foreground">—</span>}</dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="mb-3 text-base font-semibold text-card-foreground sm:text-lg">{title}</h2>
      <dl>{children}</dl>
    </section>
  );
}

export function Step2Review({ data, onEdit, onSubmit, submitting, progress }: Props) {
  const finalPrice = calcFinalPrice(data.mrp, data.discount);

  const dims = (l: string, w: string, h: string, u: string) =>
    l || w || h ? `${l || "—"} × ${w || "—"} × ${h || "—"} ${u}` : "";

  const stages = ["images", "datasheet", "catalogue", "saving", "done"] as const;
  const stageIndex = Math.max(0, stages.indexOf(progress.stage as typeof stages[number]));
  const pct = progress.stage === "done" ? 100 : Math.round(((stageIndex + 0.5) / stages.length) * 100);

  const handleSubmit = () => {
    if (submitting) return;
    onSubmit();
  };

  return (
    <div className="space-y-5">
      <Section title="Company Information">
        <Row label="Company Name" value={data.companyName} />
        <Row label="Contact Person" value={data.contactPerson} />
        <Row label="Email" value={data.email} />
        <Row label="Phone" value={data.phone} />
      </Section>

      <Section title="Product Information">
        <Row label="Product Name" value={data.productName} />
        <Row label="Brand" value={data.brandName} />
        <Row label="Category" value={data.category} />
        <Row label="Subcategory" value={data.subcategory} />
        <Row
          label="Description"
          value={data.description && <span className="whitespace-pre-wrap">{data.description}</span>}
        />
        <Row
          label="Specifications"
          value={data.specifications && <span className="whitespace-pre-wrap">{data.specifications}</span>}
        />
      </Section>

      <Section title="Product Size">
        <Row
          label="Dimensions"
          value={dims(data.productLength, data.productWidth, data.productHeight, data.productSizeUnit)}
        />
      </Section>

      <Section title="Packing Size">
        <Row
          label="Dimensions"
          value={dims(data.packLength, data.packWidth, data.packHeight, data.packSizeUnit)}
        />
        <Row label="Weight" value={data.packWeight ? `${data.packWeight} ${data.packWeightUnit}` : ""} />
      </Section>

      <Section title="Pricing">
        <Row label="MRP" value={data.mrp ? `₹ ${(+data.mrp).toFixed(2)}` : ""} />
        <Row label="GST" value={data.gst ? `${data.gst}%` : ""} />
        <Row label="Discount" value={data.discount ? `${data.discount}%` : ""} />
        <Row
          label="Final Price"
          value={<span className="text-base font-semibold text-primary">₹ {finalPrice.toFixed(2)}</span>}
        />
      </Section>

      <Section title="Product Images">
        {data.images.length === 0 ? (
          <p className="text-sm text-muted-foreground">No images uploaded.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {data.images.map((img) => (
              <div key={img.id} className="overflow-hidden rounded-lg border border-border bg-muted">
                <img src={img.url} alt={img.file.name} className="aspect-square w-full object-cover" />
                <p className="truncate px-2 py-1.5 text-xs text-muted-foreground">{img.file.name}</p>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title="Documents">
        <div className="space-y-2">
          <DocRow label="Datasheet" file={data.datasheet} />
          <DocRow label="Catalogue" file={data.catalogue} />
        </div>
      </Section>

      {submitting && (
        <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 sm:p-5">
          <div className="mb-2 flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <p className="text-sm font-semibold text-foreground">{progress.message}…</p>
          </div>
          <Progress value={pct} />
          <p className="mt-2 text-xs text-muted-foreground">
            Please don't close or refresh this page until the upload completes.
          </p>
        </div>
      )}

      <div className="sticky bottom-0 -mx-4 flex flex-col gap-3 border-t border-border bg-background/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:flex-row sm:justify-end sm:border-0 sm:bg-transparent sm:p-0">
        <Button variant="outline" size="lg" className="h-12 w-full gap-2 sm:w-auto" onClick={onEdit} disabled={submitting}>
          <Pencil className="h-4 w-4" />
          Edit Information
        </Button>
        <Button size="lg" className="h-12 w-full gap-2 sm:w-auto sm:px-8" onClick={handleSubmit} disabled={submitting}>
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {submitting ? "Submitting…" : "Submit Product"}
        </Button>
      </div>
    </div>
  );
}

function DocRow({ label, file }: { label: string; file: File | null }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 p-3">
      <div className="flex min-w-0 items-center gap-2">
        <FileText className="h-5 w-5 shrink-0 text-primary" />
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="truncate text-sm">
            {file ? file.name : <span className="text-muted-foreground">Not uploaded</span>}
          </p>
        </div>
      </div>
    </div>
  );
}
