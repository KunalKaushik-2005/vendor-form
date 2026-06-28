import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, Package } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { Step1Form } from "@/components/vendor/Step1Form";
import { Step2Review } from "@/components/vendor/Step2Review";
import { initialFormData, type Errors, type VendorFormData } from "@/lib/vendor-form";
import { submitProduct, type ProgressState } from "@/lib/vendor-upload";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vendor Product Submission" },
      { name: "description", content: "Submit your product details for vendor onboarding." },
      { property: "og:title", content: "Vendor Product Submission" },
      { property: "og:description", content: "Submit your product details for vendor onboarding." },
    ],
  }),
  component: Index,
});

const initialProgress: ProgressState = {
  stage: "idle",
  imageDone: 0,
  imageTotal: 0,
  message: "Ready",
};

function Index() {
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2>(1);
  const [data, setData] = useState<VendorFormData>(initialFormData);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState<ProgressState>(initialProgress);

  // Prevent accidental refresh during upload
  useEffect(() => {
    if (!submitting) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [submitting]);

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const result = await submitProduct(data, setProgress);
      toast.success("Product submitted successfully");
      setData(initialFormData);
      setErrors({});
      setStep(1);
      setProgress(initialProgress);
      navigate({
        to: "/success",
        search: {
          id: result.id,
          company_name: result.company_name,
          product_name: result.product_name,
          created_at: result.created_at,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Submission failed";
      toast.error(msg);
      setProgress({ ...progress, stage: "error", message: msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <Toaster position="top-center" richColors />
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-4 sm:px-6">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
            <Package className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold text-foreground sm:text-lg">
              Vendor Product Submission
            </h1>
            <p className="truncate text-xs text-muted-foreground sm:text-sm">
              Add your product to our catalogue in two simple steps.
            </p>
          </div>
        </div>
        <Stepper step={step} />
      </header>

      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        {step === 1 ? (
          <Step1Form
            data={data}
            setData={setData}
            errors={errors}
            setErrors={setErrors}
            onNext={() => {
              setStep(2);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        ) : (
          <Step2Review
            data={data}
            submitting={submitting}
            progress={progress}
            onEdit={() => {
              if (submitting) return;
              setStep(1);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onSubmit={handleSubmit}
          />
        )}
      </main>
    </div>
  );
}

function Stepper({ step }: { step: 1 | 2 }) {
  const steps = [
    { n: 1, label: "Product Details" },
    { n: 2, label: "Review & Submit" },
  ];
  return (
    <div className="mx-auto max-w-4xl px-4 pb-4 sm:px-6">
      <ol className="flex items-center gap-2 sm:gap-4">
        {steps.map((s, i) => {
          const active = step === s.n;
          const done = step > s.n;
          return (
            <li key={s.n} className="flex flex-1 items-center gap-2 sm:gap-3">
              <div
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-semibold transition-colors ${
                  done
                    ? "bg-primary text-primary-foreground"
                    : active
                    ? "bg-primary text-primary-foreground ring-4 ring-primary/15"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {done ? <Check className="h-4 w-4" /> : s.n}
              </div>
              <span
                className={`truncate text-xs font-medium sm:text-sm ${
                  active || done ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                {s.label}
              </span>
              {i < steps.length - 1 && (
                <div className="ml-1 h-px flex-1 bg-border sm:ml-2" aria-hidden />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
