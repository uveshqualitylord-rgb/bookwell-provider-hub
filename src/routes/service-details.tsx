import { createFileRoute } from "@tanstack/react-router";
import ServiceDetailsPage from "@/app/service-details/page";
import { routeMetadata } from "@/lib/route-metadata";

export const Route = createFileRoute("/service-details")({
  head: () => routeMetadata(
    "Service details and booking | BookNest",
    "Review service information, provider details, available appointment times, and booking options."
  ),
  component: ServiceDetailsPage,
});