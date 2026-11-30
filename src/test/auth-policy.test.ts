import { describe, expect, it } from "vitest";
import { buildSignupMetadata, postLoginPath } from "@/lib/auth-policy";

describe("BookNest account access", () => {
  it("records a provider request without assigning a provider role", () => {
    const metadata = buildSignupMetadata("Avery Lee", "provider");

    expect(metadata).toEqual({ full_name: "Avery Lee", requested_role: "provider" });
    expect("role" in metadata).toBe(false);
  });

  it("keeps provider applicants on the approval screen until approval", () => {
    expect(postLoginPath("customer", "Pending Approval")).toBe("/provider-dashboard");
    expect(postLoginPath("provider", "Active")).toBe("/provider-dashboard");
    expect(postLoginPath("admin", "Active")).toBe("/admin-dashboard");
  });
});