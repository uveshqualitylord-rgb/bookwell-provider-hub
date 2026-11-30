import { createFileRoute } from "@tanstack/react-router";
import PublicHeader from "@/components/PublicHeader";
import PublicFooter from "@/components/PublicFooter";
import ProviderProfileView from "@/app/providers/[id]/components/ProviderProfileView";
import { routeMetadata } from "@/lib/route-metadata";

export const Route = createFileRoute("/providers/$id")({
  head: () => routeMetadata(
    "Provider profile | BookNest",
    "View a local provider’s services, reviews, and available appointments on BookNest."
  ),
  component: ProviderPage,
});

function ProviderPage() {
  const { id } = Route.useParams();
  return (
    <div className="min-h-screen bg-background">
      <PublicHeader activeId="nav-discover" />
      <ProviderProfileView providerId={id} />
      <PublicFooter />
    </div>
  );
}