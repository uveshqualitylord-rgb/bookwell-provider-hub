import type { Role } from "@/lib/mockData";

export type RequestedAccountType = "customer" | "provider";

export function buildSignupMetadata(fullName: string, requestedRole: RequestedAccountType) {
  return {
    full_name: fullName.trim(),
    requested_role: requestedRole,
  };
}

export function postLoginPath(role: Role, status: string) {
  if (status === "Pending Approval") return "/provider-dashboard";
  if (role === "admin") return "/admin-dashboard";
  if (role === "provider") return "/provider-dashboard";
  return "/customer-dashboard";
}