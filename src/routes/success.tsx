import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, Clock, Home, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface SuccessSearch {
  id?: string;
  company_name?: string;
  product_name?: string;
  created_at?: string;
}

export const Route = createFileRoute("/success")({
  validateSearch: (search: Record<string, unknown>): SuccessSearch => ({
    id: typeof search.id === "string" ? search.id : undefined,
    company_name: typeof search.company_name === "string" ? search.company_name : undefined,
    product_name: typeof search.product_name === "string" ? search.product_name : undefined,
    created_at: typeof search.created_at === "string" ? search.created_at : undefined,
  }),
  head: () => ({
    meta: [{ title: "Submission Successful" }],
  }),
  component: SuccessPage,
});

function SuccessPage() {
  const navigate = useNavigate();
  const submission = Route.useSearch();

  const submittedAt = submission?.created_at
    ? new Date(submission.created_at).toLocaleString()
    : "—";

  return (
    <div className="min-h-screen bg-muted/30">
      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-16">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-4 grid h-16 w-16 place-items-center rounded-full bg-green-100 text-green-600">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
              Product Submitted Successfully
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Thank you. Your product has been received and is awaiting review.
            </p>
            <div className="mt-4 flex items-center gap-2">
              <span className="text-xs uppercase tracking-wide text-muted-foreground">Current Status</span>
              <Badge className="gap-1 bg-orange-500 text-white hover:bg-orange-500">
                <Clock className="h-3 w-3" /> Pending
              </Badge>
            </div>
          </div>

          <dl className="space-y-3 rounded-xl border border-border bg-muted/30 p-4 sm:p-5">
            <Row label="Company Name" value={submission?.company_name ?? "—"} />
            <Row label="Product Name" value={submission?.product_name ?? "—"} />
            <Row label="Submission Time" value={submittedAt} />
          </dl>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Button
              size="lg"
              className="h-12 w-full gap-2 sm:w-auto sm:flex-1"
              onClick={() => navigate({ to: "/" })}
            >
              <Plus className="h-4 w-4" /> Submit Another Product
            </Button>
            <Button asChild variant="outline" size="lg" className="h-12 w-full gap-2 sm:w-auto sm:flex-1">
              <Link to="/">
                <Home className="h-4 w-4" /> Exit
              </Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-border/60 pb-2 last:border-0 last:pb-0 sm:flex-row sm:items-baseline sm:gap-4">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground sm:w-40 sm:shrink-0">
        {label}
      </dt>
      <dd className="text-sm font-medium text-foreground">{value}</dd>
    </div>
  );
}
