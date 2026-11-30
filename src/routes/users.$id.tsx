import { createFileRoute } from "@tanstack/react-router";
import UserDetailPage from "@/app/users/[id]/page";
import { routeMetadata } from "@/lib/route-metadata";

export const Route = createFileRoute("/users/$id")({
  head: () => routeMetadata(
    "User account | BookNest",
    "Review BookNest account details and associated marketplace activity."
  ),
  component: UserDetailPage,
});