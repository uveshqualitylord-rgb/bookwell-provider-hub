import { createFileRoute, notFound } from "@tanstack/react-router";
import AdminShell, { type AdminSection } from "@/app/admin-dashboard/components/AdminShell";
import { routeMetadata } from "@/lib/route-metadata";

const sections: Exclude<AdminSection, "overview">[] = ["bookings", "messages", "refunds", "approvals", "users", "services", "promo-codes", "audit-log"];

export const Route = createFileRoute("/admin-dashboard/$section")({
  head: () => routeMetadata(
    "Administration | BookNest",
    "Review BookNest users, bookings, services, payments, and platform activity."
  ),
  component: AdminDashboardSection,
});

function AdminDashboardSection() {
  const { section: rawSection } = Route.useParams();
  const section = sections.find((item) => item === rawSection);
  if (!section) throw notFound();
  return <AdminShell section={section} />;
}