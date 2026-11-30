import { createFileRoute } from "@tanstack/react-router";
import CustomerDashboardPage from "@/app/customer-dashboard/page";
import { routeMetadata } from "@/lib/route-metadata";

export const Route = createFileRoute("/customer-dashboard")({
  head: () => routeMetadata(
    "Customer dashboard | BookNest",
    "Review upcoming appointments, messages, and recent BookNest activity."
  ),
  component: CustomerDashboardPage,
});