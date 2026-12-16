import toast from "react-hot-toast";
import { PropertyType } from "@/types";
import type { CreatePropertyInput, PortalPropertyRecord, PropertyDraft } from "@/types";

const SUBTYPE_TO_PROPERTY_TYPE: Record<string, PropertyType> = {
  Apartment: PropertyType.APARTMENT,
  "Independent House": PropertyType.HOUSE,
  Villa: PropertyType.VILLA,
  "Builder Floor": PropertyType.BUILDER_FLOOR,
  Studio: PropertyType.STUDIO,
  Penthouse: PropertyType.PENTHOUSE,
  "Farm House": PropertyType.FARM_HOUSE,
  Duplex: PropertyType.HOUSE,
  "Office Space": PropertyType.COMMERCIAL_OFFICE,
  "Retail Shop": PropertyType.COMMERCIAL_SHOP,
  Showroom: PropertyType.SHOWROOM,
  "Co-working": PropertyType.COMMERCIAL_OFFICE,
  Warehouse: PropertyType.WAREHOUSE,
  "Industrial Unit": PropertyType.COMMERCIAL_BUILDING,
  "Restaurant / Café": PropertyType.COMMERCIAL_SHOP,
  "Other Commercial": PropertyType.COMMERCIAL_BUILDING,
  "Industrial Plot": PropertyType.PLOT,
  "Agricultural Land": PropertyType.AGRICULTURAL_LAND,
  "Farmhouse Plot": PropertyType.FARM_HOUSE,
  "Institutional Plot": PropertyType.PLOT,
  "Mixed-Use Plot": PropertyType.PLOT,
  "Other Land": PropertyType.PLOT,
};
import {
  COMMERCIAL_SUBTYPES,
  INITIAL_POST_PROPERTY_STATE,
  PLOT_SUBTYPES,
  RESIDENTIAL_SUBTYPES,
} from "./constants";
import type { PostPropertyFormState, PropertyDomainType, UploadedPhotoItem } from "./types";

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
  };
}

export function getSubtypesForDomain(domain: PropertyDomainType) {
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
  const isPlot = form.propertyType === "Plot/Land";

  if (isPlot) {
    return `Well-located ${form.selectedSubtype} available for ${form.propertyCategory.toLowerCase()} in ${locationText}. Spread across ${areaText} with ${form.facing}-facing orientation, clear title, and strong connectivity to nearby infrastructure.`;
  }

  const configPrefix = form.propertyType === "Residential" ? `${form.bhk} ` : "";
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
    if (!form.societyName.trim()) {
      toast.error("Please enter the Project or Society name.");
      return false;
    }
    if (!form.selectedSubtype) {
      toast.error("Please select a Property Type.");
      return false;
    }
    return true;
  }

  if (step === 2) {
    if (!form.selectedCity.trim()) {
      toast.error("Please select or enter a City.");
      return false;
    }
    if (!form.selectedState.trim()) {
      toast.error("Please enter the State.");
      return false;
    }
    if (!form.selectedLocality.trim()) {
      toast.error("Please enter the Locality.");
      return false;
    }
    if (form.pinCode.replace(/\D/g, "").length !== 6) {
      toast.error("Please enter a valid 6-digit Pincode.");
      return false;
    }
    return true;
  }

  if (step === 3) {
    if (parseNumericValue(form.builtUpArea) <= 0) {
      toast.error("Please enter a valid Built-up Area (sq.ft).");
      return false;
    }
    if (form.aboutDescription.trim().length < 15) {
      toast.error("Please write at least 15 characters describing the property.");
      return false;
    }
    return true;
  }

  if (step === 4) {
    const activePrice = form.propertyCategory === "Sell" ? form.totalPrice : form.monthlyRent;
    if (parseNumericValue(activePrice) <= 0) {
      toast.error(
        form.propertyCategory === "Sell"
          ? "Please enter the Total / Expected Price."
          : "Please enter the Monthly Rent."
      );
      return false;
    }
    return true;
  }

  if (step === 5) {
    if (form.selectedAmenityIds.length === 0) {
      toast.error("Please select at least 1 amenity.");
      return false;
    }
    return true;
  }

  if (step === 6 && !isEditMode && uploadedPhotos.length === 0) {
    toast.error("Please upload at least 1 property photo.");
    return false;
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

export function buildCreatePropertyPayload(form: PostPropertyFormState): CreatePropertyInput {
  const isRent = form.propertyCategory !== "Sell";
  const activePrice = isRent ? form.monthlyRent : form.totalPrice;
  const cleanPrice = parseNumericValue(activePrice);
  const cleanArea = parseNumericValue(form.builtUpArea) || 1;
  const cleanRate = parseNumericValue(form.pricePerSqft) || Math.round(cleanPrice / cleanArea);

  const isPlot = form.propertyType === "Plot/Land";
  const isResidential = form.propertyType === "Residential";
  const bedrooms = isResidential
    ? parseInt(form.bhk, 10) || form.floorPlanCounts.Bedrooms || 1
    : 0;
  const bathrooms = isPlot ? 0 : form.floorPlanCounts.Bathrooms ?? 1;

  const titlePrefix = isResidential ? `${form.bhk} ` : "";
  const locationTitle = form.societyName.trim() || form.selectedLocality.trim();
  const addressParts = [
    form.towerBlock.trim() ? `Tower ${form.towerBlock.trim()}` : "",
    form.societyName.trim(),
    form.fullAddress.trim() || form.selectedLocality.trim(),
  ].filter(Boolean);

  return {
    title: `${titlePrefix}${form.selectedSubtype} in ${locationTitle}`,
    description: form.aboutDescription.trim(),
    transactionType: isRent ? "RENT" : "SALE",
    propertyType:
      SUBTYPE_TO_PROPERTY_TYPE[form.selectedSubtype] ?? PropertyType.APARTMENT,
    propertyStatus: "AVAILABLE",
    city: form.selectedCity.trim(),
    state: form.selectedState.trim(),
    pincode: form.pinCode.replace(/\D/g, ""),
    addressLine: addressParts.join(", "),
    ...(typeof form.latitude === "number" && Number.isFinite(form.latitude)
      ? { latitude: Number(form.latitude.toFixed(6)) }
      : {}),
    ...(typeof form.longitude === "number" && Number.isFinite(form.longitude)
      ? { longitude: Number(form.longitude.toFixed(6)) }
      : {}),
    variants: [
      {
        variantName: `${titlePrefix}${form.selectedSubtype}`.trim(),
        bedrooms,
        bathrooms,
        price: cleanPrice,
        priceUnit: isRent ? "PER_MONTH" : "TOTAL",
        pricePerSqft: cleanRate,
        totalArea: cleanArea,
        totalAreaUnit: "sqft",
        furnishingStatus:
          form.furnishType === "Fully Furnished"
            ? "FURNISHED"
            : form.furnishType === "Semi-Furnished"
              ? "SEMI_FURNISHED"
              : "UNFURNISHED",
        availabilityStatus: form.constructionStatus.toLowerCase().includes("ready")
          ? "READY_TO_MOVE"
          : "UNDER_CONSTRUCTION",
      },
    ],
  };
}

export function mapDraftToFormState(draft: PropertyDraft): PostPropertyFormState {
  const base = createInitialFormState();
  return {
    ...base,
    sellerRole: draft.sellerRole ?? base.sellerRole,
    agencyName: draft.agencyName ?? base.agencyName,
    reraNumber: draft.reraNumber ?? base.reraNumber,
    propertyType: draft.propertyType ?? base.propertyType,
    propertyCategory: draft.propertyCategory ?? base.propertyCategory,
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
    monthlyRent: form.monthlyRent,
    securityDeposit: form.securityDeposit,
    preferredTenant: form.preferredTenant,
    availableFrom: form.availableFrom,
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
    const match = group.list.find(
      (item) => item.label.toUpperCase().replace(/[^A-Z0-9]+/g, "_") === normalized
    );
    if (match) {
      return { domain: group.domain, subtype: match.label };
    }
  }

  return { domain: "Residential", subtype: "Apartment" };
}

export function mapApiPropertyToFormState(
  prop: PortalPropertyRecord,
  current: PostPropertyFormState
): PostPropertyFormState {
  const primaryVariant = prop.variants?.[0] || prop.variant;
  const inferred = inferSubtypeAndDomain(prop.propertyType);
  const formattedPrice = primaryVariant?.price
    ? Number(primaryVariant.price).toLocaleString("en-IN")
    : current.totalPrice;
  const area = primaryVariant?.totalArea ? String(primaryVariant.totalArea) : current.builtUpArea;

  return {
    ...current,
    propertyType: inferred.domain,
    selectedSubtype: inferred.subtype,
    propertyCategory: prop.transactionType === "RENT" ? "Rent" : "Sell",
    constructionStatus:
      (primaryVariant?.availabilityStatus ?? prop.propertyStatus) === "READY_TO_MOVE"
        ? "Ready to Move"
        : "Under Construction",
    selectedCity: prop.city || current.selectedCity,
    selectedState: prop.state || current.selectedState,
    pinCode: prop.pincode || current.pinCode,
    societyName: prop.addressLine || prop.title || current.societyName,
    selectedLocality: prop.addressLine || current.selectedLocality,
    fullAddress: prop.addressLine || current.fullAddress,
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
    bhk: primaryVariant?.bedrooms ? `${primaryVariant.bedrooms} BHK` : current.bhk,
    builtUpArea: area,
    floorPlanCounts: {
      ...current.floorPlanCounts,
      ...(primaryVariant?.bedrooms ? { Bedrooms: primaryVariant.bedrooms } : {}),
      ...(primaryVariant?.bathrooms ? { Bathrooms: primaryVariant.bathrooms } : {}),
    },
    totalPrice: formattedPrice,
    salesPrice: prop.transactionType === "RENT" ? current.salesPrice : formattedPrice,
    monthlyRent: prop.transactionType === "RENT" ? formattedPrice : current.monthlyRent,
    pricePerSqft: calculatePricePerSqft(formattedPrice, area) || current.pricePerSqft,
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
