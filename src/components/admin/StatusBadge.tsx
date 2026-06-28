import { Badge } from "@/components/ui/badge";

export type Status = "Pending" | "Approved" | "Rejected";

export function StatusBadge({ status }: { status: Status }) {
  const cls =
    status === "Approved"
      ? "bg-green-600 hover:bg-green-600 text-white"
      : status === "Rejected"
      ? "bg-red-600 hover:bg-red-600 text-white"
      : "bg-orange-500 hover:bg-orange-500 text-white";
  return <Badge className={cls}>{status}</Badge>;
}
