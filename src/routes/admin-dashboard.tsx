import { createFileRoute } from "@tanstack/react-router";
import AdminDashboardPage from "@/app/admin-dashboard/page";
import { routeMetadata } from "@/lib/route-metadata";

export const Route = createFileRoute("/admin-dashboard")({
  head: () => routeMetadata(
    "Platform administration | BookNest",
    "Review BookNest providers, bookings, services, refunds, and activity."
  ),
  component: AdminDashboardPage,
});