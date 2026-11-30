import { createFileRoute } from "@tanstack/react-router";
import BookingReceiptPage from "@/app/bookings/[id]/receipt/page";
import { routeMetadata } from "@/lib/route-metadata";

export const Route = createFileRoute("/bookings/$id/receipt")({
  head: () => routeMetadata(
    "Booking receipt | BookNest",
    "View and print your BookNest appointment receipt."
  ),
  component: BookingReceiptPage,
});