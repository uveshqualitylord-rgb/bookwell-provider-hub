import { createFileRoute } from "@tanstack/react-router";
import LandingPage from "@/app/page";
import { routeMetadata } from "@/lib/route-metadata";

export const Route = createFileRoute("/")({
  head: () => routeMetadata(
    "BookNest | Find trusted local services",
    "Browse trusted local providers, compare real availability, and book local services in one place."
  ),
  component: LandingPage,
});
