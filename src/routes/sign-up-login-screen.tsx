import { createFileRoute } from "@tanstack/react-router";
import AuthScreen from "@/app/components/AuthScreen";
import { routeMetadata } from "@/lib/route-metadata";

export const Route = createFileRoute("/sign-up-login-screen")({
  head: () => routeMetadata(
    "Sign in or create an account | BookNest",
    "Access your BookNest account or create a customer account and request provider approval."
  ),
  component: AuthScreen,
});