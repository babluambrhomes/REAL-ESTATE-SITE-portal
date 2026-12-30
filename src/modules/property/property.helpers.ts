import type {
  CreatePropertyVariantInput,
  ListingConfigurationRecord,
  ListingDetailSection,
  PortalPropertyRecord,
  PropertyDraft,
} from "@/types";

export const PROPERTY_DRAFTS_STORAGE_KEY = "roofin_post_property_drafts";
export const LEGACY_PROPERTY_DRAFT_KEY = "roofin_post_property_draft";
export const PROPERTY_DRAFT_EVENT = "roofin-draft-updated";

function pickConfigDetailSection(
  cfg?: ListingConfigurationRecord | null
): ListingDetailSection {
  if (!cfg) return {};
  return (
    cfg.apartmentDetails ??
    cfg.villaDetails ??
    cfg.houseDetails ??
    cfg.builderFloorDetails ??
    cfg.penthouseDetails ??
    cfg.studioDetails ??
    cfg.pgRoomDetails ??
    cfg.coLivingDetails ??
    cfg.plotDetails ??
    cfg.agriculturalLandDetails ??
    cfg.farmHouseDetails ??
    cfg.commercialDetails ??
    cfg.flatDetails ??
    cfg.pgDetails ??
    cfg
  );
}

/**
 * Normalize a backend Listing record (`listingType`, `listingStatus`, `configurations`)
 * so UI components can read both modern configuration fields and legacy flat `variants` fields uniformly.
 */
export function normalizeListingRecord<T extends PortalPropertyRecord>(raw: T): T {
  const configs = Array.isArray(raw.configurations) ? raw.configurations : [];
  const rawImages = Array.isArray(raw.images)
    ? raw.images
        .map((img) => (typeof img === "string" ? { url: img } : img))
        .filter((img) => Boolean(img?.url || img?.imageUrl))
    : [];

  const normalizedVariants: NonNullable<PortalPropertyRecord["variants"]> =
    Array.isArray(raw.variants) && raw.variants.length > 0
      ? raw.variants
      : configs.map((cfg) => {
          const detail = pickConfigDetailSection(cfg);
          const salePrice = cfg.saleDetails?.price ?? cfg.price;
          const rentPrice = cfg.rentDetails?.monthlyRent;
          const leasePrice = cfg.leaseDetails?.leaseAmount;
          const resolvedPrice =
            salePrice ?? rentPrice ?? leasePrice;
          const resolvedArea =
            detail.totalArea ?? detail.builtUpArea ?? detail.plotArea ?? detail.carpetArea;
          const resolvedAreaUnit =
            detail.totalAreaUnit ?? detail.builtUpAreaUnit ?? detail.plotAreaUnit ?? detail.carpetAreaUnit;
          return {
            id: cfg.id,
            variantName: cfg.variantName,
            transactionTypes: cfg.transactionTypes,
            bedrooms: detail.bedrooms,
            bathrooms: detail.bathrooms,
            balconies: detail.balconies,
            totalArea: resolvedArea !== undefined ? Number(resolvedArea) : undefined,
            totalAreaUnit:
              resolvedAreaUnit === "sqyd" ||
              resolvedAreaUnit === "sqmt" ||
              resolvedAreaUnit === "hectare" ||
              resolvedAreaUnit === "acre"
                ? resolvedAreaUnit
                : "sqft",
            floorNumber: detail.floorNumber,
            totalFloors: detail.totalFloors,
            furnishingStatus: detail.furnishingStatus as CreatePropertyVariantInput["furnishingStatus"],
            furnishingItems: detail.furnishingItems,
            availabilityStatus:
              detail.availabilityStatus as CreatePropertyVariantInput["availabilityStatus"],
            facing: detail.facing,
            towerName: detail.towerName,
            societyName: detail.societyName,
            price: resolvedPrice !== undefined ? Number(resolvedPrice) : undefined,
            mrpPrice:
              cfg.saleDetails?.mrpPrice !== undefined
                ? Number(cfg.saleDetails.mrpPrice)
                : cfg.mrpPrice !== undefined
                  ? Number(cfg.mrpPrice)
                  : undefined,
            pricePerSqft:
              cfg.saleDetails?.pricePerSqft !== undefined
                ? Number(cfg.saleDetails.pricePerSqft)
                : undefined,
            maintenanceCharges: Number(
              cfg.saleDetails?.maintenanceCharges ??
                cfg.rentDetails?.maintenanceCharges ??
                cfg.leaseDetails?.maintenanceCharges ??
                cfg.maintenanceCharges ??
                0
            ) || undefined,
            bookingAmount: Number(
              cfg.saleDetails?.bookingAmount ??
                cfg.rentDetails?.bookingAmount ??
                cfg.bookingAmount ??
                0
            ) || undefined,
            otherCharges: Number(
              cfg.saleDetails?.otherCharges ?? cfg.otherCharges ?? 0
            ) || undefined,
            saleDetails: cfg.saleDetails
              ? { price: Number(cfg.saleDetails.price ?? 0) }
              : undefined,
            rentDetails: cfg.rentDetails
              ? { monthlyRent: Number(cfg.rentDetails.monthlyRent ?? 0) }
              : undefined,
            leaseDetails: cfg.leaseDetails
              ? { leaseAmount: Number(cfg.leaseDetails.leaseAmount ?? 0) }
              : undefined,
            images: cfg.images?.length ? cfg.images : rawImages,
            floorPlans: cfg.floorPlans?.length ? cfg.floorPlans : raw.floorPlans,
            brochure: cfg.brochure ?? raw.brochure ?? null,
            marketOutlook: cfg.marketOutlook ?? raw.marketOutlook,
            seoKeywords: cfg.seoKeywords ?? raw.metaKeywords,
          };
        });

  const primaryVariant = normalizedVariants[0] ?? raw.variant;
  const primaryConfig = configs[0];
  const inferredTx =
    raw.transactionType ??
    primaryConfig?.transactionTypes?.[0] ??
    (primaryConfig?.rentDetails
      ? "RENT"
      : primaryConfig?.leaseDetails
        ? "LEASE"
        : "SALE");

  return {
    ...raw,
    propertyCode: raw.propertyCode ?? raw.listingCode,
    propertyType: raw.propertyType ?? raw.listingType,
    listingType: raw.listingType ?? raw.propertyType,
    listingStatus: raw.listingStatus ?? raw.propertyStatus,
    propertyStatus: raw.propertyStatus ?? raw.listingStatus,
    transactionType: inferredTx,
    minPrice: raw.minPrice ?? primaryVariant?.price,
    featuredImage:
      raw.featuredImage ??
      rawImages.find((i) => i.isFeatured)?.url ??
      rawImages[0]?.url,
    variants: normalizedVariants,
    variant: raw.variant ?? primaryVariant,
  };
}

export function isPropertyLive(
  prop?: Pick<PortalPropertyRecord, "propertyStatus" | "listingStatus" | "verificationStatus"> | null
): boolean {
  if (!prop) return false;
  const status = (prop.propertyStatus || "").toUpperCase();
  const listing = (prop.listingStatus || "").toUpperCase();
  const verification = (prop.verificationStatus || "").toUpperCase();

  if (verification && verification !== "VERIFIED") return false;
  if (listing) {
    if (listing !== "PUBLISHED" && listing !== "UNDER_OFFER") return false;
    return !status || status === "AVAILABLE" || status === "ACTIVE" || status === "PUBLISHED";
  }
  return status === "AVAILABLE" || status === "ACTIVE" || status === "PUBLISHED";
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
  } catch {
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
  transactionType?: "SALE" | "RENT" | "LEASE";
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
  if (upperListing === "PAUSED") return "Under Review";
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
  const normalized = normalizeListingRecord(record);
  const numericPrice = Number(
    normalized.minPrice ??
      normalized.variant?.price ??
      normalized.variants?.[0]?.price ??
      0
  );
  const locationParts = [normalized.city, normalized.state].filter(Boolean);

  return {
    id: normalized.id,
    slug: normalized.slug,
    title: normalized.title,
    subtitle: normalized.addressLine || normalized.city || "Address not specified",
    price: formatPriceInr(numericPrice),
    status: normalizePropertyStatus(
      normalized.propertyStatus,
      normalized.listingStatus,
      normalized.verificationStatus
    ),
    rawStatus: normalized.listingStatus ?? normalized.propertyStatus,
    transactionType: normalized.transactionType,
    propertyType: normalized.listingType ?? normalized.propertyType,
    views: String(normalized.viewsCount ?? 0),
    leads: String(normalized.likesCount ?? 0),
    location: locationParts.join(", ") || "Location not set",
    city: normalized.city || "",
    image: resolvePropertyImageUrl(
      normalized.featuredImage ||
        normalized.variant?.images?.[0]?.url ||
        normalized.variants?.[0]?.images?.[0]?.url
    ),
    primaryVariantId: normalized.variants?.[0]?.id ?? normalized.variant?.id,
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
