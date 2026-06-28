import { useMemo, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FileText, Upload, X } from "lucide-react";
import { toast } from "sonner";
import {
  CATEGORIES,
  calcFinalPrice,
  validateStep1,
  type Errors,
  type VendorFormData,
} from "@/lib/vendor-form";
import { ImageUpload } from "./ImageUpload";

interface Props {
  data: VendorFormData;
  setData: (updater: (prev: VendorFormData) => VendorFormData) => void;
  errors: Errors;
  setErrors: (e: Errors) => void;
  onNext: () => void;
}

function SectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <header className="mb-4">
        <h2 className="text-base font-semibold text-card-foreground sm:text-lg">{title}</h2>
        {description && (
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">{description}</p>
        )}
      </header>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function Field({
  label,
  required,
  error,
  children,
  htmlFor,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </Label>
      {children}
      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
    </div>
  );
}

const PDF_DOC = [".pdf", ".doc", ".docx"];

export function Step1Form({ data, setData, errors, setErrors, onNext }: Props) {
  const dsRef = useRef<HTMLInputElement>(null);
  const catRef = useRef<HTMLInputElement>(null);

  const update = <K extends keyof VendorFormData>(key: K, value: VendorFormData[K]) => {
    setData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors({ ...errors, [key]: undefined });
  };

  const finalPrice = useMemo(() => calcFinalPrice(data.mrp, data.discount), [data.mrp, data.discount]);

  const subcategories = data.category ? CATEGORIES[data.category] ?? [] : [];

  const handleDatasheet = (f: File | null) => {
    if (!f) return;
    const ok = PDF_DOC.some((ext) => f.name.toLowerCase().endsWith(ext));
    if (!ok) {
      toast.error("Datasheet must be PDF, DOC or DOCX");
      return;
    }
    update("datasheet", f);
  };

  const handleCatalogue = (f: File | null) => {
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Catalogue must be a PDF");
      return;
    }
    update("catalogue", f);
  };

  const handleNext = () => {
    const e = validateStep1(data);
    setErrors(e);
    if (Object.keys(e).length === 0) {
      onNext();
    } else {
      toast.error("Please fix the highlighted fields");
      const first = document.querySelector<HTMLElement>("[data-error='true']");
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  return (
    <div className="space-y-5">
      <SectionCard title="Company Information">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Company Name" required error={errors.companyName} htmlFor="companyName">
            <Input
              id="companyName"
              data-error={!!errors.companyName}
              value={data.companyName}
              onChange={(e) => update("companyName", e.target.value)}
              placeholder="Acme Pvt Ltd"
            />
          </Field>
          <Field label="Contact Person" htmlFor="contactPerson">
            <Input
              id="contactPerson"
              value={data.contactPerson}
              onChange={(e) => update("contactPerson", e.target.value)}
              placeholder="Jane Doe"
            />
          </Field>
          <Field label="Email Address" error={errors.email} htmlFor="email">
            <Input
              id="email"
              type="email"
              inputMode="email"
              data-error={!!errors.email}
              value={data.email}
              onChange={(e) => update("email", e.target.value)}
              placeholder="jane@acme.com"
            />
          </Field>
          <Field label="Phone Number" error={errors.phone} htmlFor="phone">
            <Input
              id="phone"
              inputMode="numeric"
              data-error={!!errors.phone}
              value={data.phone}
              onChange={(e) => update("phone", e.target.value.replace(/[^\d]/g, ""))}
              placeholder="9876543210"
            />
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="Product Information">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Product Name" required error={errors.productName} htmlFor="productName">
            <Input
              id="productName"
              data-error={!!errors.productName}
              value={data.productName}
              onChange={(e) => update("productName", e.target.value)}
            />
          </Field>
          <Field label="Brand Name" htmlFor="brandName">
            <Input id="brandName" value={data.brandName} onChange={(e) => update("brandName", e.target.value)} />
          </Field>
          <Field label="Category">
            <Select
              value={data.category}
              onValueChange={(v) => {
                setData((prev) => ({ ...prev, category: v, subcategory: "" }));
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {Object.keys(CATEGORIES).map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Subcategory">
            <Select
              value={data.subcategory}
              onValueChange={(v) => update("subcategory", v)}
              disabled={!data.category}
            >
              <SelectTrigger>
                <SelectValue placeholder={data.category ? "Select subcategory" : "Select a category first"} />
              </SelectTrigger>
              <SelectContent>
                {subcategories.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <Field label="Product Description" htmlFor="desc">
          <Textarea
            id="desc"
            rows={4}
            value={data.description}
            onChange={(e) => update("description", e.target.value)}
            placeholder="Describe the product, key features and use cases."
          />
        </Field>
        <Field label="Technical Specifications" htmlFor="specs">
          <Textarea
            id="specs"
            rows={4}
            value={data.specifications}
            onChange={(e) => update("specifications", e.target.value)}
            placeholder="Dimensions, materials, power, certifications, etc."
          />
        </Field>
      </SectionCard>

      <SectionCard title="Product Size">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label="Length">
            <Input
              inputMode="decimal"
              value={data.productLength}
              onChange={(e) => update("productLength", e.target.value)}
            />
          </Field>
          <Field label="Width">
            <Input
              inputMode="decimal"
              value={data.productWidth}
              onChange={(e) => update("productWidth", e.target.value)}
            />
          </Field>
          <Field label="Height">
            <Input
              inputMode="decimal"
              value={data.productHeight}
              onChange={(e) => update("productHeight", e.target.value)}
            />
          </Field>
          <Field label="Unit">
            <Select
              value={data.productSizeUnit}
              onValueChange={(v) => update("productSizeUnit", v as VendorFormData["productSizeUnit"])}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mm">mm</SelectItem>
                <SelectItem value="cm">cm</SelectItem>
                <SelectItem value="inch">inch</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="Packing Size">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Field label="Length">
            <Input
              inputMode="decimal"
              value={data.packLength}
              onChange={(e) => update("packLength", e.target.value)}
            />
          </Field>
          <Field label="Width">
            <Input
              inputMode="decimal"
              value={data.packWidth}
              onChange={(e) => update("packWidth", e.target.value)}
            />
          </Field>
          <Field label="Height">
            <Input
              inputMode="decimal"
              value={data.packHeight}
              onChange={(e) => update("packHeight", e.target.value)}
            />
          </Field>
          <Field label="Size Unit">
            <Select
              value={data.packSizeUnit}
              onValueChange={(v) => update("packSizeUnit", v as VendorFormData["packSizeUnit"])}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mm">mm</SelectItem>
                <SelectItem value="cm">cm</SelectItem>
                <SelectItem value="inch">inch</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Weight">
            <Input
              inputMode="decimal"
              value={data.packWeight}
              onChange={(e) => update("packWeight", e.target.value)}
            />
          </Field>
          <Field label="Weight Unit">
            <Select
              value={data.packWeightUnit}
              onValueChange={(v) => update("packWeightUnit", v as VendorFormData["packWeightUnit"])}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="g">g</SelectItem>
                <SelectItem value="kg">kg</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="Pricing" description="Final price = MRP − (MRP × Discount ÷ 100). GST is shown separately.">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="MRP" required error={errors.mrp} htmlFor="mrp">
            <Input
              id="mrp"
              inputMode="decimal"
              data-error={!!errors.mrp}
              value={data.mrp}
              onChange={(e) => update("mrp", e.target.value)}
              placeholder="0.00"
            />
          </Field>
          <Field label="GST (%)" error={errors.gst} htmlFor="gst">
            <Input
              id="gst"
              inputMode="decimal"
              data-error={!!errors.gst}
              value={data.gst}
              onChange={(e) => update("gst", e.target.value)}
              placeholder="18"
            />
          </Field>
          <Field label="Discount (%)" error={errors.discount} htmlFor="discount">
            <Input
              id="discount"
              inputMode="decimal"
              data-error={!!errors.discount}
              value={data.discount}
              onChange={(e) => update("discount", e.target.value)}
              placeholder="0"
            />
          </Field>
        </div>
        <div className="flex flex-col gap-2 rounded-xl border border-primary/20 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Final Price</p>
            <p className="mt-0.5 text-2xl font-bold text-primary">₹ {finalPrice.toFixed(2)}</p>
          </div>
          <p className="text-xs text-muted-foreground">
            GST {data.gst || 0}% billed separately
          </p>
        </div>
      </SectionCard>

      <SectionCard title="Product Images" description="Upload up to 10 product photos.">
        <div data-error={!!errors.images}>
          <ImageUpload images={data.images} onChange={(imgs) => update("images", imgs)} />
        </div>
        {errors.images && <p className="text-xs font-medium text-destructive">{errors.images}</p>}
      </SectionCard>

      <SectionCard title="Documents">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Datasheet (PDF, DOC, DOCX)</Label>
            <input
              ref={dsRef}
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              onChange={(e) => handleDatasheet(e.target.files?.[0] ?? null)}
            />
            <FileSelector
              file={data.datasheet}
              onPick={() => dsRef.current?.click()}
              onClear={() => update("datasheet", null)}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Catalogue (PDF only)</Label>
            <input
              ref={catRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) => handleCatalogue(e.target.files?.[0] ?? null)}
            />
            <FileSelector
              file={data.catalogue}
              onPick={() => catRef.current?.click()}
              onClear={() => update("catalogue", null)}
            />
          </div>
        </div>
      </SectionCard>

      <div className="sticky bottom-0 -mx-4 border-t border-border bg-background/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
        <Button type="button" size="lg" className="h-12 w-full text-base sm:w-auto sm:px-10" onClick={handleNext}>
          Next: Review
        </Button>
      </div>
    </div>
  );
}

function FileSelector({
  file,
  onPick,
  onClear,
}: {
  file: File | null;
  onPick: () => void;
  onClear: () => void;
}) {
  if (file) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/50 p-3">
        <div className="flex min-w-0 items-center gap-2">
          <FileText className="h-5 w-5 shrink-0 text-primary" />
          <span className="truncate text-sm font-medium">{file.name}</span>
        </div>
        <button
          type="button"
          onClick={onClear}
          aria-label="Remove file"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-background hover:text-destructive"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }
  return (
    <Button type="button" variant="outline" onClick={onPick} className="h-12 w-full justify-start gap-2">
      <Upload className="h-4 w-4" />
      Choose file
    </Button>
  );
}
