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
