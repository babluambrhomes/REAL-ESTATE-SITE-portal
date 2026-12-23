import type { MonetizationResponse, PlanLimits } from "./monetization.api";

const FEATURE_LABELS: Record<string, string> = {
  dedicated_support: "Dedicated Customer Support",
  virtual_tour: "360° Virtual Tour Showcase",
  priority_visibility: "Priority Search Visibility",
  priority_property_visibility: "Priority Property Placement",
  verified_badge: "Verified Seller Badge",
  team_access: "Team & Role Management",
  analytics_access: "Detailed Analytics & Insights",
};

export function extractMonetizationList<T>(
  response?: MonetizationResponse<T[] | { data?: T[]; items?: T[] }> | null
): T[] {
  const payload = response?.data;
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    if (Array.isArray(payload.data)) return payload.data;
    if (Array.isArray(payload.items)) return payload.items;
  }
  return [];
}

export function formatMoneyInr(value: number | string | undefined | null): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num) || num <= 0) return "Free";
  return `₹${num.toLocaleString("en-IN")}`;
}

export function buildPlanFeatureLines(
  limits?: PlanLimits,
  features?: string[]
): string[] {
  const lines: string[] = [];

  if (typeof limits?.propertyListings === "number") {
    lines.push(
      limits.propertyListings < 0
        ? "Unlimited Property Listings"
        : `List up to ${limits.propertyListings} Properties`
    );
  }
  if (typeof limits?.activeListings === "number") {
    lines.push(
      limits.activeListings < 0
        ? "Unlimited Active Listings"
        : `${limits.activeListings} Active Listings`
    );
  }
  if (typeof limits?.leadsPerProperty === "number") {
    lines.push(
      limits.leadsPerProperty < 0
        ? "Unlimited Buyer Leads per Property"
        : `${limits.leadsPerProperty} Buyer Enquiries / Property`
    );
  }
  if (typeof limits?.teamMembers === "number" && limits.teamMembers > 1) {
    lines.push(`Up to ${limits.teamMembers} Team Members`);
  }

  for (const key of features ?? []) {
    lines.push(
      FEATURE_LABELS[key] ??
        key
          .replace(/[_-]+/g, " ")
          .replace(/\b\w/g, (ch) => ch.toUpperCase())
    );
  }

  return lines;
}

export function formatBillingDate(raw?: string | null): string {
  if (!raw) return "—";
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
