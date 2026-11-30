import { createFileRoute } from "@tanstack/react-router";
import TermsPage from "@/app/terms/page";
import { routeMetadata } from "@/lib/route-metadata";

export const Route = createFileRoute("/terms")({
  head: () => routeMetadata(
    "Terms of service | BookNest",
    "Review the rules for using BookNest as a customer, service provider, or administrator."
  ),
  component: TermsPage,
});