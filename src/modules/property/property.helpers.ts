// ============================================================
// Public Visibility, Media & Formatting Helpers
// ============================================================

import type { PortalPropertyRecord, PropertyDraft } from "@/types";

export const PROPERTY_DRAFTS_STORAGE_KEY = "roofin_post_property_drafts";
export const LEGACY_PROPERTY_DRAFT_KEY = "roofin_post_property_draft";
export const PROPERTY_DRAFT_EVENT = "roofin-draft-updated";

export function isPropertyLive(
  prop?: Pick<PortalPropertyRecord, "propertyStatus" | "listingStatus" | "verificationStatus"> | null
): boolean {
  if (!prop) return false;
  const status = (prop.propertyStatus || "").toUpperCase();
  const listing = (prop.listingStatus || "").toUpperCase();
  const verification = (prop.verificationStatus || "").toUpperCase();

  if (verification && verification !== "VERIFIED") return false;
  if (listing && listing !== "PUBLISHED") return false;
  return status === "AVAILABLE" || status === "ACTIVE";
}

export function isUnoptimizedPropertyImage(src: string): boolean {
  return (
    src.startsWith("http://") ||
    src.startsWith("https://") ||
    src.startsWith("blob:") ||
    src.startsWith("data:")
  );
}

export function resolvePropertyImageUrl(
  value: unknown,
  fallback: string = "/images/properties/property-4-clean.png"
): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!trimmed || trimmed === "null" || trimmed === "undefined") {
    return fallback;
  }
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("data:")
  ) {
    return trimmed;
  }
  if (trimmed.startsWith("//")) {
    return `https:${trimmed}`;
  }
  if (trimmed.startsWith("/")) {
    return trimmed;
  }
  const firstSegment = trimmed.split("/")[0] || "";
  if (firstSegment.includes(".")) {
    return `https://${trimmed}`;
  }
  return `/${trimmed}`;
}

export function formatPriceInr(num: number): string {
  if (!num || Number.isNaN(num)) return "₹ 0";

  if (num >= 10000000) {
    const value = (num / 10000000).toFixed(2).replace(/\.00$/, "");
    return `₹ ${value} Cr`;
  }

  if (num >= 100000) {
    const value = (num / 100000).toFixed(2).replace(/\.00$/, "");
    return `₹ ${value} L`;
  }

  return `₹ ${num.toLocaleString("en-IN")}`;
}

/** Read all saved property drafts, migrating any legacy single draft automatically. */
export function getSavedPropertyDrafts(): PropertyDraft[] {
  if (typeof window === "undefined") return [];
  try {
    const rawList = localStorage.getItem(PROPERTY_DRAFTS_STORAGE_KEY);
    const list: PropertyDraft[] = rawList ? JSON.parse(rawList) : [];
    const safeList = Array.isArray(list) ? list : [];

    const legacyRaw = localStorage.getItem(LEGACY_PROPERTY_DRAFT_KEY);
    if (legacyRaw) {
      const legacyDraft = JSON.parse(legacyRaw) as PropertyDraft;
      const migrated: PropertyDraft = {
        ...legacyDraft,
        draftId: legacyDraft.draftId || `draft-${Date.now()}`,
      };
      const next = [migrated, ...safeList.filter((d) => d.draftId !== migrated.draftId)];
      localStorage.setItem(PROPERTY_DRAFTS_STORAGE_KEY, JSON.stringify(next));
      localStorage.removeItem(LEGACY_PROPERTY_DRAFT_KEY);
      return next;
    }

    return safeList;
  } catch (e) {
    console.warn("Could not load property drafts", e);
    return [];
  }
}

/** Insert or update one draft by draftId without overwriting other saved drafts. */
export function savePropertyDraft(draft: PropertyDraft): PropertyDraft {
  const draftId = draft.draftId || `draft-${Date.now()}`;
  const entry: PropertyDraft = { ...draft, draftId };
  const existing = getSavedPropertyDrafts();
  const next = [entry, ...existing.filter((item) => item.draftId !== draftId)];
  localStorage.setItem(PROPERTY_DRAFTS_STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(PROPERTY_DRAFT_EVENT));
  return entry;
}

/** Delete only the selected draft by draftId. */
export function deletePropertyDraft(draftId: string): void {
  const existing = getSavedPropertyDrafts();
  const next = existing.filter((item) => item.draftId !== draftId);
  localStorage.setItem(PROPERTY_DRAFTS_STORAGE_KEY, JSON.stringify(next));
  localStorage.removeItem(LEGACY_PROPERTY_DRAFT_KEY);
  window.dispatchEvent(new Event(PROPERTY_DRAFT_EVENT));
}

// ============================================================
// Portal Property List Mappers & Error Helpers
// ============================================================

export interface PortalPropertiesProps {
  onPostProperty?: (editId?: string) => void;
  onViewHealthScore?: (name?: string) => void;
  onViewDiagnosis?: (name?: string) => void;
  variant?: "dashboard" | "full";
  initialNavTab?: string;
  onSelectLead?: (leadId: string) => void;
}

export type PropertyDisplayStatus =
  | "Live"
  | "On Going"
  | "Under Review"
  | "Sold"
  | "Rented";

export interface PropertyListItem {
  id: string;
  slug?: string;
  title: string;
  subtitle: string;
  price: string;
  status: PropertyDisplayStatus;
  rawStatus?: string;
  transactionType?: "SALE" | "RENT";
  propertyType?: string;
  views: string;
  leads: string;
  location: string;
  city: string;
  image: string;
  primaryVariantId?: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  developer: string;
  location: string;
  priceRange: string;
  totalUnits: number;
  soldUnits: number;
  launchDate: string;
  possession: string;
  status: string;
  image: string;
}

export interface PropertyLeadItem {
  id: string;
  name: string;
  phone: string;
  email: string;
  property: string;
  budget: string;
  status: string;
  date: string;
}

export interface SiteVisitItem {
  id: string;
  buyer: string;
  phone: string;
  property: string;
  dateTime: string;
  status: string;
}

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
    slug: record.slug,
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
    primaryVariantId: record.variants?.[0]?.id ?? record.variant?.id,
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
