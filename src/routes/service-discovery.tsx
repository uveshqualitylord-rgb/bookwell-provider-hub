import { createFileRoute } from "@tanstack/react-router";
import ServiceDiscoveryPage from "@/app/service-discovery/page";
import { routeMetadata } from "@/lib/route-metadata";

export const Route = createFileRoute("/service-discovery")({
  head: () => routeMetadata(
    "Browse local services | BookNest",
    "Search BookNest service listings by category, provider, location, and availability."
  ),
  component: ServiceDiscoveryPage,
});