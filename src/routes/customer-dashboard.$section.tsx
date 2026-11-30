import { createFileRoute, notFound } from "@tanstack/react-router";
import CustomerShell, { type CustomerSection } from "@/app/customer-dashboard/components/CustomerShell";
import { routeMetadata } from "@/lib/route-metadata";

const sections: CustomerSection[] = ["overview", "bookings", "messages", "reviews", "profile"];

export const Route = createFileRoute("/customer-dashboard/$section")({
  head: () => routeMetadata(
    "Customer workspace section | BookNest",
    "Manage a specific area of your BookNest customer account."
  ),
  component: CustomerDashboardSection,
});

function CustomerDashboardSection() {
  const { section: rawSection } = Route.useParams();
  const section = sections.find((item) => item === rawSection);
  if (!section) throw notFound();
  return <CustomerShell section={section} />;
}