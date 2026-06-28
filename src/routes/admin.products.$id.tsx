import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, Download, FileText, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { StatusBadge, type Status } from "@/components/admin/StatusBadge";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/admin/products/$id")({
  head: () => ({ meta: [{ title: "Admin · Product Detail" }] }),
  component: AdminProductDetail,
});

interface Product {
  id: string;
  company_name: string;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
  product_name: string;
  brand_name: string | null;
  category: string | null;
  subcategory: string | null;
  description: string | null;
  technical_specifications: string | null;
  product_length: number | null;
  product_width: number | null;
  product_height: number | null;
  product_unit: string | null;
  packing_length: number | null;
  packing_width: number | null;
  packing_height: number | null;
  packing_weight: number | null;
  packing_unit: string | null;
  mrp: number;
  gst: number | null;
  discount: number | null;
  final_price: number | null;
  image_urls: string[];
  datasheet_url: string | null;
  catalogue_url: string | null;
  status: Status;
  created_at: string;
}

function AdminProductDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirm, setConfirm] = useState<null | "Approved" | "Rejected">(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) toast.error(error.message);
      setProduct(data as Product | null);
      setLoading(false);
    })();
  }, [id]);

  const changeStatus = async (status: "Approved" | "Rejected") => {
    setUpdating(true);
    const { error } = await supabase.from("products").update({ status }).eq("id", id);
    setUpdating(false);
    setConfirm(null);
    if (error) {
      toast.error(error.message);
      return;
    }
    setProduct((p) => (p ? { ...p, status } : p));
    toast.success(`Product ${status.toLowerCase()}`);
  };

  if (loading) return <p className="p-10 text-center text-sm text-muted-foreground">Loading…</p>;
  if (!product)
    return (
      <div className="p-10 text-center">
        <p className="text-sm text-muted-foreground">Product not found.</p>
        <Button asChild variant="link"><Link to="/admin/products">Back to products</Link></Button>
      </div>
    );

  return (
    <div className="min-h-screen bg-muted/30">
      <Toaster position="top-center" richColors />
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-4 sm:px-6">
          <Button asChild variant="ghost" size="sm" className="gap-1">
            <Link to="/admin/products"><ArrowLeft className="h-4 w-4" /> Back</Link>
          </Button>
          <div className="ml-auto flex items-center gap-2">
            <StatusBadge status={product.status} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
        <Section title={product.product_name} subtitle={product.company_name}>
          <Grid>
            <Field label="Contact" value={product.contact_person} />
            <Field label="Email" value={product.email} />
            <Field label="Phone" value={product.phone} />
            <Field label="Brand" value={product.brand_name} />
            <Field label="Category" value={product.category} />
            <Field label="Subcategory" value={product.subcategory} />
            <Field label="Submitted" value={new Date(product.created_at).toLocaleString()} />
          </Grid>
        </Section>

        {(product.description || product.technical_specifications) && (
          <Section title="Description & Specifications">
            {product.description && (
              <div className="mb-3">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Description</p>
                <p className="mt-1 whitespace-pre-wrap text-sm">{product.description}</p>
              </div>
            )}
            {product.technical_specifications && (
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Specifications</p>
                <p className="mt-1 whitespace-pre-wrap text-sm">{product.technical_specifications}</p>
              </div>
            )}
          </Section>
        )}

        <Section title="Sizes">
          <Grid>
            <Field
              label="Product"
              value={
                product.product_length || product.product_width || product.product_height
                  ? `${product.product_length ?? "—"} × ${product.product_width ?? "—"} × ${product.product_height ?? "—"} ${product.product_unit ?? ""}`
                  : null
              }
            />
            <Field
              label="Packing"
              value={
                product.packing_length || product.packing_width || product.packing_height
                  ? `${product.packing_length ?? "—"} × ${product.packing_width ?? "—"} × ${product.packing_height ?? "—"} ${product.packing_unit ?? ""}`
                  : null
              }
            />
            <Field
              label="Packing Weight"
              value={product.packing_weight ? `${product.packing_weight}` : null}
            />
          </Grid>
        </Section>

        <Section title="Pricing">
          <Grid>
            <Field label="MRP" value={`₹ ${product.mrp.toFixed(2)}`} />
            <Field label="GST" value={product.gst != null ? `${product.gst}%` : null} />
            <Field label="Discount" value={product.discount != null ? `${product.discount}%` : null} />
            <Field
              label="Final Price"
              value={product.final_price != null ? `₹ ${product.final_price.toFixed(2)}` : null}
            />
          </Grid>
        </Section>

        <Section title={`Product Images (${product.image_urls.length})`}>
          {product.image_urls.length === 0 ? (
            <p className="text-sm text-muted-foreground">No images.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {product.image_urls.map((url, i) => (
                <a key={i} href={url} target="_blank" rel="noreferrer" className="overflow-hidden rounded-lg border border-border bg-muted">
                  <img src={url} alt={`Product ${i + 1}`} className="aspect-square w-full object-cover" />
                </a>
              ))}
            </div>
          )}
        </Section>

        <Section title="Documents">
          <div className="grid gap-3 sm:grid-cols-2">
            <DocLink label="Datasheet" url={product.datasheet_url} />
            <DocLink label="Catalogue" url={product.catalogue_url} />
          </div>
        </Section>

        <div className="sticky bottom-0 -mx-4 flex flex-col gap-3 border-t border-border bg-background/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:flex-row sm:justify-end sm:border-0 sm:bg-transparent sm:p-0">
          <Button
            variant="outline"
            size="lg"
            className="h-12 gap-2 border-red-300 text-red-600 hover:bg-red-50 hover:text-red-700"
            onClick={() => setConfirm("Rejected")}
            disabled={updating || product.status === "Rejected"}
          >
            <X className="h-4 w-4" /> Reject Product
          </Button>
          <Button
            size="lg"
            className="h-12 gap-2 bg-green-600 hover:bg-green-700"
            onClick={() => setConfirm("Approved")}
            disabled={updating || product.status === "Approved"}
          >
            <Check className="h-4 w-4" /> Approve Product
          </Button>
        </div>
      </main>

      <AlertDialog open={confirm !== null} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm === "Approved" ? "Approve this product?" : "Reject this product?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              The vendor's submission status will be updated to <strong>{confirm}</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={updating}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => confirm && changeStatus(confirm)} disabled={updating}>
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <header className="mb-4">
        <h2 className="text-base font-semibold text-card-foreground sm:text-lg">{title}</h2>
        {subtitle && <p className="text-xs text-muted-foreground sm:text-sm">{subtitle}</p>}
      </header>
      {children}
    </section>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm">{value || <span className="text-muted-foreground">—</span>}</p>
    </div>
  );
}

function DocLink({ label, url }: { label: string; url: string | null }) {
  if (!url) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-dashed border-border bg-muted/40 p-3 text-sm text-muted-foreground">
        <FileText className="h-5 w-5" /> {label}: not uploaded
      </div>
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 p-3 text-sm font-medium hover:bg-muted"
    >
      <span className="flex items-center gap-2">
        <FileText className="h-5 w-5 text-primary" /> {label}
      </span>
      <Download className="h-4 w-4 text-muted-foreground" />
    </a>
  );
}
