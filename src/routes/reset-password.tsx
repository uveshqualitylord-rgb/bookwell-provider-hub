import { createFileRoute } from "@tanstack/react-router";
import ResetPasswordForm from "@/app/reset-password/components/ResetPasswordForm";
import { routeMetadata } from "@/lib/route-metadata";

export const Route = createFileRoute("/reset-password")({
  head: () => routeMetadata(
    "Reset your BookNest password",
    "Choose a new password for your BookNest account."
  ),
  component: ResetPasswordForm,
});