import { validateWithToast } from "@/helpers/validation";
import {
  postPropertyStep1Schema,
  postPropertyStep2Schema,
  postPropertyStep3Schema,
  postPropertyStep4Schema,
  postPropertyStep5Schema,
  postPropertyStep6Schema,
} from "./postProperty.schema";
import {
  normalizeListingRecord,
  resolvePropertyImageUrl,
} from "@/modules/property/property.helpers";
import { PropertyType } from "@/types";
import type {
  CreatePropertyInput,
  CreatePropertyVariantInput,
  PortalPropertyRecord,
  PropertyDraft,
} from "@/types";

const SUBTYPE_TO_PROPERTY_TYPE: Record<string, PropertyType> = {
  Apartment: PropertyType.APARTMENT,
  "Independent House": PropertyType.HOUSE,
  Villa: PropertyType.VILLA,
  "Builder Floor": PropertyType.BUILDER_FLOOR,
  Penthouse: PropertyType.PENTHOUSE,
  Studio: PropertyType.STUDIO,
  "Farm House": PropertyType.FARM_HOUSE,
  "Office Space": PropertyType.COMMERCIAL_OFFICE,
  "Retail Shop": PropertyType.COMMERCIAL_SHOP,
  Showroom: PropertyType.SHOWROOM,
  "Commercial Building": PropertyType.COMMERCIAL_BUILDING,
  Warehouse: PropertyType.WAREHOUSE,
  Plot: PropertyType.PLOT,
  "Agricultural Land": PropertyType.AGRICULTURAL_LAND,
  "PG Room": PropertyType.PG_ROOM,
  "Co-Living": PropertyType.CO_LIVING,
};
import {
  AMENITY_ICONS,
  COMMERCIAL_SUBTYPES,
  DEFAULT_LISTING_TYPE_OPTIONS,
  DOMAIN_LISTING_TYPE_GROUPS,
  INCLUSION_GRID_ITEMS,
  INCLUSION_TOGGLE_ITEMS,
  INITIAL_POST_PROPERTY_STATE,
  LISTING_TYPE_UI,
  LOCATION_ADVANTAGES_LIST,
  OTHER_ADVANTAGES_LIST,
  PG_ONLY_LISTING_TYPES,
  PLOT_SUBTYPES,
  RESIDENTIAL_SUBTYPES,
  TRANSACTION_TYPE_LABELS,
  type PostPropertyFormState,
  type PropertyCategory,
  type PropertyDomainType,
  type UploadedPhotoItem,
} from "./postProperty.constants";

export function formatEnumLabel(raw: string): string {
  return raw
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function getListingTypeUi(enumCode: string): { label: string; img: string } {
  const normalized = enumCode.trim().toUpperCase();
  if (LISTING_TYPE_UI[normalized]) {
    return LISTING_TYPE_UI[normalized];
  }
  return {
    label: formatEnumLabel(normalized),
    img: "/images/subtypes/apartment.png",
  };
}

export function getTransactionTypeLabel(tx: string): string {
  const normalized = tx.trim().toUpperCase();
  return TRANSACTION_TYPE_LABELS[normalized] ?? formatEnumLabel(normalized);
}

export function transactionTypeToCategory(tx: string): PropertyCategory {
  const normalized = tx.trim().toUpperCase();
  if (normalized === "RENT") return "Rent";
  if (normalized === "LEASE") return "Lease";
  return "Sell";
}

export function categoryToTransactionType(category: PropertyCategory): string {
  if (category === "Rent" || category === "PG/Co-Living") return "RENT";
  if (category === "Lease") return "LEASE";
  return "SALE";
}

export function filterListingTypesByDomain(
  availableTypes: readonly string[] | undefined,
  domain: PropertyDomainType,
  transactionType: string = "RENT"
): string[] {
  const txUpper = transactionType.trim().toUpperCase();
  const normalizedApiTypes =
    availableTypes?.map((item) => item.trim().toUpperCase()).filter(Boolean) ?? [];
  // Union default 31efa8a catalog with API options so newly added types (PG_ROOM, CO_LIVING, etc.)
  // remain selectable even if staging still returns the older 9-type list.
  const pool = Array.from(
    new Set([...DEFAULT_LISTING_TYPE_OPTIONS, ...normalizedApiTypes])
  );
  const resolvedDomain = domain === "All" ? "Residential" : domain;
  const allowed = DOMAIN_LISTING_TYPE_GROUPS[resolvedDomain];
  const filteredByDomain = pool.filter((item) => allowed.includes(item));
  const baseList = filteredByDomain.length > 0 ? filteredByDomain : [...allowed];

  // PG / Co-Living should only appear under Rent, and disappear when switched to Sell.
  return txUpper === "RENT"
    ? baseList
    : baseList.filter((item) => !PG_ONLY_LISTING_TYPES.has(item));
}

export function subtypeLabelToListingType(label: string): string {
  const mapped = SUBTYPE_TO_PROPERTY_TYPE[label];
  if (mapped) return String(mapped);
  const byUi = Object.entries(LISTING_TYPE_UI).find(
    ([, cfg]) => cfg.label.toLowerCase() === label.trim().toLowerCase()
  );
  return byUi?.[0] ?? "APARTMENT";
}

const INCLUSION_LABEL_BY_KEY = new Map<string, string>([
  ...INCLUSION_GRID_ITEMS.map((item) => [item.key, item.label] as const),
  ...INCLUSION_TOGGLE_ITEMS.map((item) => [item.key, item.lines.join(" ")] as const),
]);

const INCLUSION_KEY_BY_LABEL = new Map<string, string>([
  ...INCLUSION_GRID_ITEMS.map((item) => [item.label.toLowerCase(), item.key] as const),
  ...INCLUSION_TOGGLE_ITEMS.map((item) => [item.lines.join(" ").toLowerCase(), item.key] as const),
]);

/** Return a fresh copy of the initial form state so resets never mutate shared defaults. */
export function createInitialFormState(): PostPropertyFormState {
  return {
    ...INITIAL_POST_PROPERTY_STATE,
    inclusions: { ...INITIAL_POST_PROPERTY_STATE.inclusions },
    floorPlanCounts: { ...INITIAL_POST_PROPERTY_STATE.floorPlanCounts },
    selectedAmenityIds: [...INITIAL_POST_PROPERTY_STATE.selectedAmenityIds],
    locationAdvantageDistances: { ...INITIAL_POST_PROPERTY_STATE.locationAdvantageDistances },
    selectedAdvantages: [...INITIAL_POST_PROPERTY_STATE.selectedAdvantages],
    marketOutlook: { ...INITIAL_POST_PROPERTY_STATE.marketOutlook },
    propertyHighlights: [...INITIAL_POST_PROPERTY_STATE.propertyHighlights],
    seoKeywords: [...INITIAL_POST_PROPERTY_STATE.seoKeywords],
    extraDetails: { ...INITIAL_POST_PROPERTY_STATE.extraDetails },
  };
}

const RESIDENTIAL_SUBTYPE_LABELS = new Set<string>(RESIDENTIAL_SUBTYPES.map((s) => s.label));
const PLOT_SUBTYPE_LABELS = new Set<string>(PLOT_SUBTYPES.map((s) => s.label));

export function isResidentialDomain(
  form: Pick<PostPropertyFormState, "propertyType" | "selectedSubtype">
): boolean {
  if (form.propertyType === "All") {
    return RESIDENTIAL_SUBTYPE_LABELS.has(form.selectedSubtype);
  }
  return form.propertyType === "Residential";
}

export function isPlotDomain(
  form: Pick<PostPropertyFormState, "propertyType" | "selectedSubtype">
): boolean {
  if (form.propertyType === "All") {
    return PLOT_SUBTYPE_LABELS.has(form.selectedSubtype);
  }
  return form.propertyType === "Plot/Land";
}

export function getSubtypesForDomain(domain: PropertyDomainType) {
  if (domain === "All") {
    return [...RESIDENTIAL_SUBTYPES, ...COMMERCIAL_SUBTYPES, ...PLOT_SUBTYPES];
  }
  if (domain === "Commercial") return COMMERCIAL_SUBTYPES;
  if (domain === "Plot/Land") return PLOT_SUBTYPES;
  return RESIDENTIAL_SUBTYPES;
}

export function parseNumericValue(raw?: string | number | null): number {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : 0;
  if (!raw) return 0;
  const digits = String(raw).replace(/[^\d]/g, "");
  const parsed = parseInt(digits, 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function formatInrDigitsInput(raw: string): string {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return "";
  return Number(digits).toLocaleString("en-IN");
}

export function calculatePricePerSqft(totalPrice: string, builtUpArea: string): string {
  const cleanPrice = parseNumericValue(totalPrice);
  const cleanArea = parseNumericValue(builtUpArea);
  if (cleanPrice <= 0 || cleanArea <= 0) return "";
  return Math.round(cleanPrice / cleanArea).toLocaleString("en-IN");
}

export function calculateDiscountPercent(salesPrice: string, totalPrice: string): number {
  const sp = parseNumericValue(salesPrice);
  const tp = parseNumericValue(totalPrice);
  if (sp <= 0 || tp <= 0 || sp <= tp) return 0;
  return Math.round(((sp - tp) / sp) * 100);
}

export function generateAiDescription(form: PostPropertyFormState): string {
  const locationParts = [form.societyName, form.selectedLocality, form.selectedCity]
    .map((part) => part.trim())
    .filter(Boolean);
  const locationText = locationParts.join(", ") || "a prime residential neighborhood";
  const areaText = form.builtUpArea ? `${form.builtUpArea} sq.ft` : "spacious";
  const isPlot = isPlotDomain(form);

  if (isPlot) {
    return `Well-located ${form.selectedSubtype} available for ${form.propertyCategory.toLowerCase()} in ${locationText}. Spread across ${areaText} with ${form.facing}-facing orientation, clear title, and strong connectivity to nearby infrastructure.`;
  }

  const configPrefix = isResidentialDomain(form) ? `${form.bhk} ` : "";
  const statusText = form.constructionStatus.toLowerCase();

  return `Presenting a well-designed ${configPrefix}${form.selectedSubtype} in ${locationText}. Facing ${form.facing}, located on ${form.floorNumber} of ${form.totalFloor} with ${areaText} built-up area, it comes ${form.furnishType.toLowerCase()} and is ${statusText}.`;
}

export function validateStep(
  step: number,
  form: PostPropertyFormState,
  uploadedPhotos: UploadedPhotoItem[],
  isEditMode: boolean
): boolean {
  if (step === 1) {
    return validateWithToast(postPropertyStep1Schema, form) !== null;
  }

  if (step === 2) {
    return validateWithToast(postPropertyStep2Schema, form) !== null;
  }

  if (step === 3) {
    return validateWithToast(postPropertyStep3Schema, form) !== null;
  }

  if (step === 4) {
    return validateWithToast(postPropertyStep4Schema, form) !== null;
  }

  if (step === 5) {
    return validateWithToast(postPropertyStep5Schema, form) !== null;
  }

  if (step === 6) {
    return (
      validateWithToast(postPropertyStep6Schema, {
        isEditMode,
        uploadedPhotosCount: uploadedPhotos.length,
      }) !== null
    );
  }

  if (step === 7) {
    for (const requiredStep of [1, 2, 3, 4, 5, 6]) {
      if (!validateStep(requiredStep, form, uploadedPhotos, isEditMode)) {
        return false;
      }
    }
  }

  return true;
}

function parseFloorCount(raw?: string): number | undefined {
  if (!raw) return undefined;
  const lower = raw.toLowerCase().trim();
  if (lower.startsWith("ground")) return 0;
  const parsed = parseInt(raw.replace(/[^\d]/g, ""), 10);
  return Number.isNaN(parsed) ? undefined : parsed;
}

export function buildCreatePropertyPayload(form: PostPropertyFormState): CreatePropertyInput {
  const isRent = form.propertyCategory !== "Sell";
  const activePrice = isRent ? form.monthlyRent : form.totalPrice;
  const cleanPrice = parseNumericValue(activePrice);
  const cleanMrpPrice = parseNumericValue(form.salesPrice);
  const discountPercent = !isRent ? calculateDiscountPercent(form.salesPrice, form.totalPrice) : 0;
  const cleanMaintenance = parseNumericValue(form.maintenanceCharges);
  const cleanBooking = parseNumericValue(form.bookingAmount);
  const cleanOther = parseNumericValue(form.otherCharges);
  const cleanArea = parseNumericValue(form.builtUpArea) || 1;
  const cleanRate = parseNumericValue(form.pricePerSqft) || Math.round(cleanPrice / cleanArea);

  const furnishingItems = Object.entries(form.inclusions)
    .filter(([, count]) => count > 0)
    .map(([key, count]) => ({
      item: INCLUSION_LABEL_BY_KEY.get(key) ?? key,
      count,
    }));

  const isPlot = isPlotDomain(form);
  const isResidential = isResidentialDomain(form);
  const bedrooms = isResidential
    ? parseInt(form.bhk, 10) || form.floorPlanCounts.Bedrooms || 1
    : 0;
  const bathrooms = isPlot ? 0 : form.floorPlanCounts.Bathrooms ?? 1;
  const balconies = isPlot ? 0 : form.floorPlanCounts.Balconies ?? 0;

  const floorNumber = parseFloorCount(form.floorNumber);
  const totalFloors = parseFloorCount(form.totalFloor);

  const listedBy =
    form.sellerRole === "Agent/Broker"
      ? "AGENT"
      : form.sellerRole === "Builder/Developer"
        ? "BUILDER"
        : "OWNER";

  const amenityLabels = form.selectedAmenityIds
    .map((id) => AMENITY_ICONS.find((item) => item.id === id)?.label || id)
    .filter(Boolean);

  const nearbyPlaceLabels = LOCATION_ADVANTAGES_LIST.map((item) => item.label);
  const otherAdvantageTitles = form.selectedAdvantages
    .map((id) => OTHER_ADVANTAGES_LIST.find((item) => item.id === id)?.title || id)
    .filter(Boolean);

  const locationAdvantageSummary = [
    ...LOCATION_ADVANTAGES_LIST.map((item) => {
      const dist = form.locationAdvantageDistances[item.id];
      return dist ? `${item.label} (${dist})` : item.label;
    }),
    ...otherAdvantageTitles,
  ].join(", ");

  const titlePrefix = isResidential ? `${form.bhk} ` : "";
  const locationTitle = form.societyName.trim() || form.selectedLocality.trim();
  const title = `${titlePrefix}${form.selectedSubtype} in ${locationTitle}`.slice(0, 180).trim();
  const description = form.aboutDescription.trim();
  const rawAddressParts = [
    form.towerBlock.trim() ? `Tower ${form.towerBlock.trim()}` : "",
    form.societyName.trim(),
    form.fullAddress.trim() || form.selectedLocality.trim(),
  ].filter(Boolean);
  const addressParts = rawAddressParts.reduce<string[]>((acc, part) => {
    const normalizedPart = part.toLowerCase();
    if (acc.some((existing) => existing.toLowerCase().includes(normalizedPart))) {
      return acc;
    }
    const filtered = acc.filter((existing) => !normalizedPart.includes(existing.toLowerCase()));
    filtered.push(part);
    return filtered;
  }, []);
  const addressLine = addressParts.join(", ").slice(0, 250).trim();

  const resolvedTxType = (
    form.transactionType === "RENT" || form.transactionType === "LEASE" || form.transactionType === "SALE"
      ? form.transactionType
      : categoryToTransactionType(form.propertyCategory)
  ) as "SALE" | "RENT" | "LEASE";
const PURE_LAND_TYPES = new Set(["PLOT", "AGRICULTURAL_LAND"]);
const PG_COLIVING_TYPES = new Set(["PG_ROOM", "CO_LIVING", "PG", "PG_CO_LIVING"]);

const EXTRA_DETAIL_NUMBER_KEYS = new Set([
  "propertyOnFloor",
  "parkingCount",
  "constructionYear",
  "totalBeds",
  "availableBeds",
  "washrooms",
  "noticePeriodDays",
  "minimumStayMonths",
  "terraceArea",
  "plotLength",
  "plotWidth",
  "roadWidth",
  "builtUpArea",
  "frontage",
  "powerLoad",
]);

const EXTRA_DETAIL_INT_KEYS = new Set([
  "propertyOnFloor",
  "parkingCount",
  "constructionYear",
  "totalBeds",
  "availableBeds",
  "washrooms",
  "noticePeriodDays",
  "minimumStayMonths",
]);

const TRANSACTION_ONLY_EXTRA_KEYS = new Set([
  "rentPerSqft",
  "lockInPeriodMonths",
  "noticePeriodDays",
  "maintenanceIncluded",
]);

function buildSanitizedExtraDetails(
  extra?: Record<string, string | number | boolean>
): Record<string, string | number | boolean> {
  if (!extra) return {};
  const result: Record<string, string | number | boolean> = {};
  Object.entries(extra).forEach(([key, rawVal]) => {
    if (TRANSACTION_ONLY_EXTRA_KEYS.has(key)) return;
    if (rawVal === undefined || rawVal === null) return;
    if (typeof rawVal === "boolean") {
      result[key] = rawVal;
      return;
    }
    const strVal = String(rawVal).trim();
    if (!strVal) return;
    if (EXTRA_DETAIL_NUMBER_KEYS.has(key)) {
      const parsed = EXTRA_DETAIL_INT_KEYS.has(key) ? parseInt(strVal, 10) : Number(strVal);
      if (!Number.isNaN(parsed) && Number.isFinite(parsed) && parsed >= 0) {
        result[key] = parsed;
      }
      return;
    }
    result[key] = strVal;
  });
  return result;
}

  const resolvedListingType = (
    form.listingType ||
    SUBTYPE_TO_PROPERTY_TYPE[form.selectedSubtype] ||
    PropertyType.APARTMENT
  ).toUpperCase();
  const isPureLand = PURE_LAND_TYPES.has(resolvedListingType) || (resolvedListingType !== "FARM_HOUSE" && isPlot);
  const isFarmHouse = resolvedListingType === "FARM_HOUSE";
  const isPgOrCoLiving = PG_COLIVING_TYPES.has(resolvedListingType);
  const isCommercial =
    resolvedListingType.startsWith("COMMERCIAL_") ||
    resolvedListingType === "SHOWROOM" ||
    resolvedListingType === "WAREHOUSE";
  const cleanSecurity = parseNumericValue(form.securityDeposit);
  const isNegotiable = form.negotiable.toLowerCase().includes("yes");
  const furnishingStatus =
    form.furnishType === "Fully Furnished"
      ? "FURNISHED"
      : form.furnishType === "Semi-Furnished"
        ? "SEMI_FURNISHED"
        : "UNFURNISHED";
  const availabilityStatus = form.constructionStatus.toLowerCase().includes("ready")
    ? "READY_TO_MOVE"
    : form.constructionStatus.toLowerCase().includes("new")
      ? "NEW_LAUNCH"
      : "UNDER_CONSTRUCTION";
  const normalizedFacing = form.facing
    ? form.facing.trim().toUpperCase().replace(/[\s-]+/g, "_")
    : undefined;
  const sanitizedExtras = buildSanitizedExtraDetails(form.extraDetails);

  const configuration: CreatePropertyVariantInput = {
    variantName: `${titlePrefix}${form.selectedSubtype}`.trim().slice(0, 100),
    transactionTypes: [resolvedTxType],
    ...sanitizedExtras,
    ...(isPureLand
      ? {
          plotArea: cleanArea,
          plotAreaUnit: form.areaUnit || "sqft",
          availabilityStatus,
          ...(normalizedFacing ? { facing: normalizedFacing } : {}),
        }
      : isFarmHouse
        ? {
            plotArea: cleanArea,
            plotAreaUnit: form.areaUnit || "sqft",
            builtUpArea: cleanArea,
            builtUpAreaUnit: form.areaUnit || "sqft",
            bedrooms,
            bathrooms,
            ...(typeof totalFloors === "number" ? { totalFloors } : {}),
            availabilityStatus,
            furnishingStatus,
            ...(furnishingItems.length > 0 ? { furnishingItems } : {}),
            ...(normalizedFacing ? { facing: normalizedFacing } : {}),
          }
      : isPgOrCoLiving
        ? {
            bedrooms,
            bathrooms,
            ...(typeof floorNumber === "number" ? { floorNumber } : {}),
            furnishingStatus,
            ...(furnishingItems.length > 0 ? { furnishingItems } : {}),
          }
      : isCommercial
        ? {
            builtUpArea: cleanArea,
            builtUpAreaUnit: form.areaUnit || "sqft",
            ...(typeof floorNumber === "number" ? { floorNumber } : {}),
            ...(typeof totalFloors === "number" ? { totalFloors } : {}),
            furnishingStatus,
            ...(furnishingItems.length > 0 ? { furnishingItems } : {}),
          }
        : {
            bedrooms,
            bathrooms,
            balconies,
            totalArea: cleanArea,
            totalAreaUnit: form.areaUnit || "sqft",
            ...(typeof floorNumber === "number" ? { floorNumber } : {}),
            ...(typeof totalFloors === "number" ? { totalFloors } : {}),
            availabilityStatus,
            furnishingStatus,
            ...(furnishingItems.length > 0 ? { furnishingItems } : {}),
            ...(resolvedListingType === "BUILDER_FLOOR" && normalizedFacing
              ? { facing: normalizedFacing }
              : {}),
            ...(form.societyName.trim() ? { societyName: form.societyName.trim().slice(0, 200) } : {}),
            ...(form.towerBlock.trim() ? { towerName: form.towerBlock.trim().slice(0, 200) } : {}),
          }),
    ...(resolvedTxType === "RENT"
      ? (() => {
          const rentPerSqft = Number(form.extraDetails?.rentPerSqft ?? 0);
          const lockInPeriodMonths = parseInt(
            String(form.extraDetails?.lockInPeriodMonths ?? ""),
            10
          );
          const noticePeriodDays = parseInt(
            String(form.extraDetails?.noticePeriodDays ?? ""),
            10
          );
          const maintenanceIncluded = form.extraDetails?.maintenanceIncluded;
          return {
            rentDetails: {
              monthlyRent: cleanPrice,
              ...(Number.isFinite(rentPerSqft) && rentPerSqft > 0 ? { rentPerSqft } : {}),
              ...(cleanSecurity > 0 ? { securityDeposit: cleanSecurity } : {}),
              ...(cleanMaintenance > 0 ? { maintenanceCharges: cleanMaintenance } : {}),
              ...(typeof maintenanceIncluded === "boolean" ? { maintenanceIncluded } : {}),
              ...(!Number.isNaN(lockInPeriodMonths) && lockInPeriodMonths >= 0
                ? { lockInPeriodMonths }
                : {}),
              ...(!Number.isNaN(noticePeriodDays) && noticePeriodDays >= 0
                ? { noticePeriodDays }
                : {}),
              ...(cleanBooking > 0 ? { bookingAmount: cleanBooking } : {}),
              isNegotiable,
            },
          };
        })()
      : resolvedTxType === "LEASE"
        ? {
            leaseDetails: {
              leaseAmount: cleanPrice,
              ...(cleanSecurity > 0 ? { securityDeposit: cleanSecurity } : {}),
              ...(cleanMaintenance > 0 ? { maintenanceCharges: cleanMaintenance } : {}),
              isNegotiable,
            },
          }
        : {
            saleDetails: {
              price: cleanPrice,
              ...(cleanMrpPrice > 0 ? { mrpPrice: cleanMrpPrice } : {}),
              ...(cleanRate > 0 ? { pricePerSqft: cleanRate } : {}),
              ...(discountPercent > 0 ? { discountPercent } : {}),
              ...(cleanMaintenance > 0 ? { maintenanceCharges: cleanMaintenance } : {}),
              ...(cleanBooking > 0 ? { bookingAmount: cleanBooking } : {}),
              ...(cleanOther > 0 ? { otherCharges: cleanOther } : {}),
              isNegotiable,
            },
          }),
  };

  return {
    title,
    description,
    listingType: resolvedListingType,
    city: form.selectedCity.trim(),
    state: form.selectedState.trim(),
    country: "India",
    pincode: form.pinCode.replace(/\D/g, ""),
    addressLine,
    ...(typeof form.latitude === "number" && Number.isFinite(form.latitude)
      ? { latitude: Number(form.latitude.toFixed(6)) }
      : {}),
    ...(typeof form.longitude === "number" && Number.isFinite(form.longitude)
      ? { longitude: Number(form.longitude.toFixed(6)) }
      : {}),
    listedBy,
    ...(form.reraNumber.trim() ? { reraNumber: form.reraNumber.trim() } : {}),
    ...(amenityLabels.length > 0 ? { amenities: amenityLabels } : {}),
    ...(nearbyPlaceLabels.length > 0 ? { nearbyPlaces: nearbyPlaceLabels } : {}),
    ...(form.priceJustification.trim()
      ? { priceJustification: form.priceJustification.trim() }
      : {}),
    ...(form.propertyHighlights.length > 0
      ? { otherAdvantages: form.propertyHighlights }
      : {}),
    ...(locationAdvantageSummary ? { locationAdvantage: locationAdvantageSummary } : {}),
    marketOutlook: JSON.stringify(form.marketOutlook),
    metaTitle: title.slice(0, 160),
    metaDescription: description.slice(0, 160),
    ...(form.seoKeywords.length > 0
      ? { metaKeywords: form.seoKeywords.join(", ") }
      : {}),
    configurations: [configuration],
  };
}

export function mapDraftToFormState(draft: PropertyDraft): PostPropertyFormState {
  const base = createInitialFormState();
  return {
    ...base,
    sellerRole: draft.sellerRole ?? base.sellerRole,
    agencyName: draft.agencyName ?? base.agencyName,
    reraNumber: draft.reraNumber ?? base.reraNumber,
    propertyType:
      draft.propertyType && draft.propertyType !== "All"
        ? draft.propertyType
        : base.propertyType,
    propertyCategory:
      draft.propertyCategory && draft.propertyCategory !== "Lease"
        ? draft.propertyCategory
        : base.propertyCategory,
    listingType:
      draft.listingType ??
      (draft.selectedSubtype ? subtypeLabelToListingType(draft.selectedSubtype) : base.listingType),
    transactionType:
      draft.transactionType && draft.transactionType.toUpperCase() !== "LEASE"
        ? draft.transactionType
        : draft.propertyCategory && draft.propertyCategory !== "Lease"
          ? categoryToTransactionType(draft.propertyCategory)
          : base.transactionType,
    societyName: draft.societyName ?? base.societyName,
    selectedSubtype: draft.selectedSubtype ?? base.selectedSubtype,
    locationSearch: draft.locationSearch ?? base.locationSearch,
    selectedCity: draft.selectedCity ?? base.selectedCity,
    selectedState: draft.selectedState ?? base.selectedState,
    selectedLocality: draft.selectedLocality ?? base.selectedLocality,
    towerBlock: draft.towerBlock ?? base.towerBlock,
    pinCode: draft.pinCode ?? base.pinCode,
    fullAddress: draft.fullAddress ?? base.fullAddress,
    bhk: draft.bhk ?? base.bhk,
    builtUpArea: draft.builtUpArea ?? base.builtUpArea,
    areaUnit: draft.areaUnit ?? base.areaUnit,
    floorNumber: draft.floorNumber ?? base.floorNumber,
    totalFloor: draft.totalFloor ?? base.totalFloor,
    constructionStatus: draft.constructionStatus ?? base.constructionStatus,
    aboutDescription: draft.aboutDescription ?? base.aboutDescription,
    furnishType: draft.furnishType ?? base.furnishType,
    facing: draft.facing ?? base.facing,
    inclusions: draft.inclusions ? { ...base.inclusions, ...draft.inclusions } : base.inclusions,
    floorPlanCounts: draft.floorPlanCounts
      ? { ...base.floorPlanCounts, ...draft.floorPlanCounts }
      : base.floorPlanCounts,
    salesPrice: draft.salesPrice ?? base.salesPrice,
    pricePerSqft: draft.pricePerSqft ?? base.pricePerSqft,
    totalPrice: draft.totalPrice ?? base.totalPrice,
    monthlyRent: draft.monthlyRent ?? base.monthlyRent,
    securityDeposit: draft.securityDeposit ?? base.securityDeposit,
    preferredTenant: draft.preferredTenant ?? base.preferredTenant,
    availableFrom: draft.availableFrom ?? base.availableFrom,
    extraDetails: draft.extraDetails ? { ...draft.extraDetails } : base.extraDetails,
    maintenanceCharges: draft.maintenanceCharges ?? base.maintenanceCharges,
    maintenancePeriod: draft.maintenancePeriod ?? base.maintenancePeriod,
    bookingAmount: draft.bookingAmount ?? base.bookingAmount,
    otherCharges: draft.otherCharges ?? base.otherCharges,
    negotiable: draft.negotiable ?? base.negotiable,
    priceJustification: draft.priceJustification ?? base.priceJustification,
    selectedAmenityIds: draft.selectedAmenityIds ?? base.selectedAmenityIds,
    locationAdvantageDistances: draft.locationAdvantageDistances
      ? { ...base.locationAdvantageDistances, ...draft.locationAdvantageDistances }
      : base.locationAdvantageDistances,
    selectedAdvantages: draft.selectedAdvantages ?? base.selectedAdvantages,
    marketOutlook: draft.marketOutlook
      ? { ...base.marketOutlook, ...draft.marketOutlook }
      : base.marketOutlook,
    propertyHighlights: draft.propertyHighlights ?? base.propertyHighlights,
    seoKeywords: draft.seoKeywords ?? base.seoKeywords,
    videoUrl: draft.videoUrl ?? base.videoUrl,
    tour360Url: draft.tour360Url ?? base.tour360Url,
  };
}

export function mapFormStateToDraft(
  form: PostPropertyFormState,
  currentStep: number
): PropertyDraft {
  return {
    sellerRole: form.sellerRole,
    agencyName: form.agencyName,
    reraNumber: form.reraNumber,
    propertyType: form.propertyType,
    propertyCategory: form.propertyCategory,
    listingType: form.listingType,
    transactionType: form.transactionType,
    monthlyRent: form.monthlyRent,
    securityDeposit: form.securityDeposit,
    preferredTenant: form.preferredTenant,
    availableFrom: form.availableFrom,
    extraDetails: form.extraDetails,
    societyName: form.societyName,
    selectedSubtype: form.selectedSubtype,
    locationSearch: form.locationSearch,
    selectedCity: form.selectedCity,
    selectedState: form.selectedState,
    selectedLocality: form.selectedLocality,
    towerBlock: form.towerBlock,
    pinCode: form.pinCode,
    fullAddress: form.fullAddress,
    bhk: form.bhk,
    builtUpArea: form.builtUpArea,
    areaUnit: form.areaUnit,
    floorNumber: form.floorNumber,
    totalFloor: form.totalFloor,
    constructionStatus: form.constructionStatus,
    aboutDescription: form.aboutDescription,
    furnishType: form.furnishType,
    facing: form.facing,
    inclusions: form.inclusions,
    floorPlanCounts: form.floorPlanCounts,
    salesPrice: form.salesPrice,
    pricePerSqft: form.pricePerSqft,
    totalPrice: form.totalPrice,
    maintenanceCharges: form.maintenanceCharges,
    maintenancePeriod: form.maintenancePeriod,
    bookingAmount: form.bookingAmount,
    otherCharges: form.otherCharges,
    negotiable: form.negotiable,
    priceJustification: form.priceJustification,
    selectedAmenityIds: form.selectedAmenityIds,
    locationAdvantageDistances: form.locationAdvantageDistances,
    selectedAdvantages: form.selectedAdvantages,
    marketOutlook: form.marketOutlook,
    propertyHighlights: form.propertyHighlights,
    seoKeywords: form.seoKeywords,
    videoUrl: form.videoUrl,
    tour360Url: form.tour360Url,
    currentStep,
    savedAt: new Date().toISOString(),
  };
}

function inferSubtypeAndDomain(rawPropertyType?: string): {
  domain: PropertyDomainType;
  subtype: string;
} {
  const normalized = (rawPropertyType || "").toUpperCase().replace(/[^A-Z0-9]+/g, "_");
  const allGroups: Array<{ domain: PropertyDomainType; list: typeof RESIDENTIAL_SUBTYPES }> = [
    { domain: "Residential", list: RESIDENTIAL_SUBTYPES },
    { domain: "Commercial", list: COMMERCIAL_SUBTYPES },
    { domain: "Plot/Land", list: PLOT_SUBTYPES },
  ];

  for (const group of allGroups) {
    const match = group.list.find((item) => {
      const labelCode = item.label.toUpperCase().replace(/[^A-Z0-9]+/g, "_");
      const enumCode = String(SUBTYPE_TO_PROPERTY_TYPE[item.label] ?? "").toUpperCase();
      return labelCode === normalized || (enumCode && enumCode === normalized);
    });
    if (match) {
      return { domain: group.domain, subtype: match.label };
    }
  }

  return { domain: "Residential", subtype: "Apartment" };
}

export function mapApiPropertyToFormState(
  rawProp: PortalPropertyRecord,
  current: PostPropertyFormState
): PostPropertyFormState {
  const prop = normalizeListingRecord(rawProp);
  const primaryVariant = prop.variants?.[0] || prop.variant;
  const inferred = inferSubtypeAndDomain(prop.listingType ?? prop.propertyType);
  const formattedPrice = primaryVariant?.price
    ? Number(primaryVariant.price).toLocaleString("en-IN")
    : current.totalPrice;
  const area = primaryVariant?.totalArea ? String(primaryVariant.totalArea) : current.builtUpArea;
  const dedupAddressParts = (prop.addressLine || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .filter(
      (part, idx, arr) => arr.findIndex((p) => p.toLowerCase() === part.toLowerCase()) === idx
    );
  const cleanAddressLine = dedupAddressParts.join(", ");
  const titleLocationMatch = prop.title?.match(/\bin\s+(.+)$/i);
  const rawTitleLocation = titleLocationMatch?.[1]?.trim();
  const extractedSociety =
    (rawTitleLocation && !rawTitleLocation.includes(",")
      ? rawTitleLocation
      : dedupAddressParts[0]) ||
    prop.title ||
    current.societyName;

  return {
    ...current,
    propertyType: inferred.domain,
    selectedSubtype: inferred.subtype,
    listingType: (prop.propertyType || subtypeLabelToListingType(inferred.subtype)).toUpperCase(),
    transactionType: prop.transactionType || "SALE",
    propertyCategory: transactionTypeToCategory(prop.transactionType || "SALE"),
    constructionStatus:
      (primaryVariant?.availabilityStatus ?? prop.propertyStatus) === "READY_TO_MOVE"
        ? "Ready to Move"
        : "Under Construction",
    selectedCity: prop.city || current.selectedCity,
    selectedState: prop.state || current.selectedState,
    pinCode: prop.pincode || current.pinCode,
    societyName: extractedSociety,
    selectedLocality: cleanAddressLine || current.selectedLocality,
    fullAddress: cleanAddressLine || current.fullAddress,
    latitude:
      prop.latitude !== null && prop.latitude !== undefined && !Number.isNaN(Number(prop.latitude))
        ? Number(prop.latitude)
        : current.latitude,
    longitude:
      prop.longitude !== null &&
      prop.longitude !== undefined &&
      !Number.isNaN(Number(prop.longitude))
        ? Number(prop.longitude)
        : current.longitude,
    aboutDescription: prop.description || current.aboutDescription,
    reraNumber: prop.reraNumber || current.reraNumber,
    priceJustification: prop.priceJustification || current.priceJustification,
    propertyHighlights:
      Array.isArray(prop.otherAdvantages) && prop.otherAdvantages.length > 0
        ? prop.otherAdvantages
        : current.propertyHighlights,
    seoKeywords: (() => {
      const rawKw =
        typeof prop.metaKeywords === "string" && prop.metaKeywords.trim()
          ? prop.metaKeywords
          : typeof primaryVariant?.seoKeywords === "string" && primaryVariant.seoKeywords.trim()
            ? primaryVariant.seoKeywords
            : "";
      return rawKw
        ? rawKw
            .split(",")
            .map((k) => k.trim())
            .filter(Boolean)
        : current.seoKeywords;
    })(),
    marketOutlook: (() => {
      if (typeof primaryVariant?.marketOutlook === "string" && primaryVariant.marketOutlook.trim()) {
        try {
          const parsed = JSON.parse(primaryVariant.marketOutlook) as Record<string, string>;
          if (parsed && typeof parsed === "object") {
            return { ...current.marketOutlook, ...parsed };
          }
        } catch {
          // Ignore non-JSON market outlook strings
        }
      }
      return current.marketOutlook;
    })(),
    selectedAmenityIds:
      Array.isArray(prop.amenities) && prop.amenities.length > 0
        ? prop.amenities.map((label) => {
            const match = AMENITY_ICONS.find(
              (a) => a.label.toLowerCase() === label.toLowerCase() || a.id === label
            );
            return match ? match.id : label;
          })
        : current.selectedAmenityIds,
    selectedAdvantages:
      Array.isArray(prop.nearbyPlaces) && prop.nearbyPlaces.length > 0
        ? prop.nearbyPlaces.map((label) => {
            const match =
              OTHER_ADVANTAGES_LIST.find(
                (a) => a.title.toLowerCase() === label.toLowerCase() || a.id === label
              ) ||
              LOCATION_ADVANTAGES_LIST.find(
                (a) => a.label.toLowerCase() === label.toLowerCase() || a.id === label
              );
            return match ? match.id : label;
          })
        : current.selectedAdvantages,
    bhk: primaryVariant?.bedrooms ? `${primaryVariant.bedrooms} BHK` : current.bhk,
    builtUpArea: area,
    areaUnit:
      primaryVariant?.totalAreaUnit === "sqyd" ||
      primaryVariant?.totalAreaUnit === "sqmt" ||
      primaryVariant?.totalAreaUnit === "sqft" ||
      primaryVariant?.totalAreaUnit === "hectare" ||
      primaryVariant?.totalAreaUnit === "acre"
        ? primaryVariant.totalAreaUnit
        : current.areaUnit,
    inclusions: (() => {
      const items = primaryVariant?.furnishingItems;
      if (!Array.isArray(items) || items.length === 0) return current.inclusions;
      const next = { ...current.inclusions };
      for (const entry of items) {
        const rawName = String(entry?.item || "").trim().toLowerCase();
        const key = INCLUSION_KEY_BY_LABEL.get(rawName) ?? rawName;
        const count = Number(entry?.count ?? 0);
        if (key in next && Number.isFinite(count) && count >= 0) {
          next[key] = count;
        }
      }
      return next;
    })(),
    floorNumber:
      typeof primaryVariant?.floorNumber === "number"
        ? primaryVariant.floorNumber === 0
          ? "Ground Floor"
          : `${primaryVariant.floorNumber} Floor`
        : current.floorNumber,
    totalFloor:
      typeof primaryVariant?.totalFloors === "number" && primaryVariant.totalFloors > 0
        ? `${primaryVariant.totalFloors} Floors`
        : current.totalFloor,
    floorPlanCounts: {
      ...current.floorPlanCounts,
      ...(primaryVariant?.bedrooms ? { Bedrooms: primaryVariant.bedrooms } : {}),
      ...(primaryVariant?.bathrooms ? { Bathrooms: primaryVariant.bathrooms } : {}),
      ...(typeof primaryVariant?.balconies === "number"
        ? { Balconies: primaryVariant.balconies }
        : {}),
    },
    totalPrice: formattedPrice,
    salesPrice:
      prop.transactionType === "RENT"
        ? current.salesPrice
        : primaryVariant?.mrpPrice
          ? Number(primaryVariant.mrpPrice).toLocaleString("en-IN")
          : formattedPrice,
    monthlyRent: prop.transactionType === "RENT" ? formattedPrice : current.monthlyRent,
    maintenanceCharges: primaryVariant?.maintenanceCharges
      ? Number(primaryVariant.maintenanceCharges).toLocaleString("en-IN")
      : current.maintenanceCharges,
    bookingAmount: primaryVariant?.bookingAmount
      ? Number(primaryVariant.bookingAmount).toLocaleString("en-IN")
      : current.bookingAmount,
    otherCharges: primaryVariant?.otherCharges
      ? Number(primaryVariant.otherCharges).toLocaleString("en-IN")
      : current.otherCharges,
    pricePerSqft: calculatePricePerSqft(formattedPrice, area) || current.pricePerSqft,
    videoUrl:
      ((prop as { videoUploads?: Array<{ playbackUrl?: string | null }> }).videoUploads?.[0]
        ?.playbackUrl ??
        "") ||
      current.videoUrl,
    tour360Url:
      ((primaryVariant as { tour360?: Array<{ url?: string }> } | undefined)?.tour360?.[0]?.url ??
        "") ||
      current.tour360Url,
    furnishType:
      primaryVariant?.furnishingStatus === "FURNISHED"
        ? "Fully Furnished"
        : primaryVariant?.furnishingStatus === "SEMI_FURNISHED"
          ? "Semi-Furnished"
          : primaryVariant?.furnishingStatus === "UNFURNISHED"
            ? "Unfurnished"
            : current.furnishType,
  };
}


export const POST_PROPERTY_AUTOSAVE_KEY = "roofin_post_property_autosave";
export const KYC_RETURN_TO_KEY = "roofin_kyc_return_to";

export function extractPhotosFromProperty(prop?: PortalPropertyRecord): UploadedPhotoItem[] {
  if (!prop) return [];
  const items: UploadedPhotoItem[] = [];
  const variantImages = prop.variants?.[0]?.images ?? prop.variant?.images ?? [];
  const topImages = Array.isArray(prop.images) ? prop.images : [];
  const sourceImages = variantImages.length > 0 ? variantImages : topImages;

  sourceImages.forEach((rawItem, idx) => {
    const imgObj = typeof rawItem === "string" ? { url: rawItem } : rawItem;
    const resolvedUrl = resolvePropertyImageUrl(imgObj?.url, "");
    if (resolvedUrl) {
      items.push({
        id: imgObj?.id || `existing-${idx}`,
        imageId: imgObj?.id,
        isExisting: true,
        rawUrl: imgObj?.url,
        tag: imgObj?.isFeatured ? "Cover Photo" : `Photo ${idx + 1}`,
        img: resolvedUrl,
      });
    }
  });

  const featuredUrl = resolvePropertyImageUrl(prop.featuredImage, "");
  if (items.length === 0 && featuredUrl) {
    items.push({
      id: "existing-featured",
      isExisting: true,
      rawUrl: prop.featuredImage,
      tag: "Cover Photo",
      img: featuredUrl,
    });
  }

  return items;
}

export function loadAutosavedPostProperty(): PropertyDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(POST_PROPERTY_AUTOSAVE_KEY);
    return raw ? (JSON.parse(raw) as PropertyDraft) : null;
  } catch {
    return null;
  }
}

export function persistAutosavedPostProperty(draft: PropertyDraft): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(POST_PROPERTY_AUTOSAVE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAutosavedPostProperty(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(POST_PROPERTY_AUTOSAVE_KEY);
  } catch {
    // Ignore storage errors
  }
}
