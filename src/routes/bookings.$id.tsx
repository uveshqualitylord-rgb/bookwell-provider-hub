import { createFileRoute } from "@tanstack/react-router";
import BookingDetailPage from "@/app/bookings/[id]/page";
import { routeMetadata } from "@/lib/route-metadata";

export const Route = createFileRoute("/bookings/$id")({
  head: () => routeMetadata(
    "Booking details | BookNest",
    "Review your BookNest booking, payment status, and appointment options."
  ),
  component: BookingDetailPage,
});