import {
  formatPriceInr,
  resolvePropertyImageUrl,
} from "@/lib/features/property/propertyAdapter";
import type { PortalPropertyRecord } from "@/types";
import type { PropertyDisplayStatus, PropertyListItem } from "./types";

const LEGACY_PROPERTIES_STORAGE_KEY = "roofin_user_properties";

export function normalizePropertyStatus(
  rawStatus?: string,
  listingStatus?: string,
  verificationStatus?: string
): PropertyDisplayStatus {
  const upper = (rawStatus || "").toUpperCase();
  const upperListing = (listingStatus || "").toUpperCase();
  const upperVerification = (verificationStatus || "").toUpperCase();

  if (upper === "SOLD") return "Sold";
  if (upper === "RENTED" || upper === "LEASED") return "Rented";
  if (upperVerification && upperVerification !== "VERIFIED") {
    return "Under Review";
  }
  if (upperListing && upperListing !== "PUBLISHED") {
    return "Under Review";
  }
  if (
    upper.includes("REVIEW") ||
    upper === "PENDING" ||
    upper === "DRAFT" ||
    upper === "WITHDRAWN"
  ) {
    return "Under Review";
  }
  if (upper === "UNDER_CONSTRUCTION") return "On Going";
  return "Live";
}

export function mapApiPropertyToListItem(record: PortalPropertyRecord): PropertyListItem {
  const numericPrice = Number(
    record.minPrice ?? record.variant?.price ?? record.variants?.[0]?.price ?? 0
  );
  const locationParts = [record.city, record.state].filter(Boolean);

  return {
    id: record.id,
    title: record.title,
    subtitle: record.addressLine || record.city || "Address not specified",
    price: formatPriceInr(numericPrice),
    status: normalizePropertyStatus(
      record.propertyStatus,
      record.listingStatus,
      record.verificationStatus
    ),
    rawStatus: record.propertyStatus,
    transactionType: record.transactionType,
    propertyType: record.propertyType,
    views: String(record.viewsCount ?? 0),
    leads: String(record.likesCount ?? 0),
    location: locationParts.join(", ") || "Location not set",
    city: record.city || "",
    image: resolvePropertyImageUrl(
      record.featuredImage ||
        record.variant?.images?.[0]?.url ||
        record.variants?.[0]?.images?.[0]?.url
    ),
  };
}

export function loadLegacyLocalProperties(): PropertyListItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LEGACY_PROPERTIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as PropertyListItem[]).map((item) => ({
      ...item,
      image: resolvePropertyImageUrl(item.image),
    }));
  } catch {
    return [];
  }
}

export function removeLegacyLocalProperty(id: string): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(LEGACY_PROPERTIES_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    window.localStorage.setItem(
      LEGACY_PROPERTIES_STORAGE_KEY,
      JSON.stringify(parsed.filter((item: { id?: string }) => item.id !== id))
    );
  } catch {
    return;
  }
}

export function updateLegacyLocalPropertyStatus(
  id: string,
  status: PropertyDisplayStatus
): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(LEGACY_PROPERTIES_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    window.localStorage.setItem(
      LEGACY_PROPERTIES_STORAGE_KEY,
      JSON.stringify(
        parsed.map((item: { id?: string; status?: string }) =>
          item.id === id ? { ...item, status } : item
        )
      )
    );
  } catch {
    return;
  }
}

export function formatApiErrorMessage(error: unknown, fallback: string): string {
  const apiErr = error as {
    response?: { data?: { message?: string | string[] } };
    message?: string;
  };
  const msg = apiErr?.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(", ");
  return msg || apiErr?.message || fallback;
}
