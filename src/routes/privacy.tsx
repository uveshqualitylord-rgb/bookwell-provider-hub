import { createFileRoute } from "@tanstack/react-router";
import PrivacyPage from "@/app/privacy/page";
import { routeMetadata } from "@/lib/route-metadata";

export const Route = createFileRoute("/privacy")({
  head: () => routeMetadata(
    "Privacy policy | BookNest",
    "Read how BookNest collects, uses, and protects personal information."
  ),
  component: PrivacyPage,
});