import { createFileRoute } from "@tanstack/react-router";
import ProviderDashboardPage from "@/app/provider-dashboard/page";
import { routeMetadata } from "@/lib/route-metadata";

export const Route = createFileRoute("/provider-dashboard")({
  head: () => routeMetadata(
    "Provider dashboard | BookNest",
    "Review appointments, manage services, and update your availability on BookNest."
  ),
  component: ProviderDashboardPage,
});