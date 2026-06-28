import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/products")({
  head: () => ({ meta: [{ title: "Admin · Products" }] }),
  component: () => <Outlet />,
});
