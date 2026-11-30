import { createFileRoute, notFound } from "@tanstack/react-router";
import ProviderShell, { type ProviderSection } from "@/app/provider-dashboard/components/ProviderShell";
import { routeMetadata } from "@/lib/route-metadata";

const sections: ProviderSection[] = ["today", "requests", "calendar", "messages", "complaints", "availability", "services", "earnings"];

export const Route = createFileRoute("/provider-dashboard/$section")({
  head: () => routeMetadata(
    "Provider workspace section | BookNest",
    "Manage a specific area of your BookNest provider account."
  ),
  component: ProviderDashboardSection,
});

function ProviderDashboardSection() {
  const { section: rawSection } = Route.useParams();
  const section = sections.find((item) => item === rawSection);
  if (!section) throw notFound();
  return <ProviderShell section={section} />;
}