import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "next/link": path.resolve(__dirname, "./src/lib/legacy-link.tsx"),
      "next/navigation": path.resolve(__dirname, "./src/lib/legacy-navigation.ts"),
      "next/dynamic": path.resolve(__dirname, "./src/lib/legacy-dynamic.tsx"),
    },
  },
});
