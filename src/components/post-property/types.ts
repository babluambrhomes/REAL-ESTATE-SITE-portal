export type SellerRole = "Owner" | "Agent/Broker" | "Builder/Developer";
export type PropertyDomainType = "Residential" | "Commercial" | "Plot/Land";
export type PropertyCategory = "Sell" | "Rent" | "PG/Co-Living";
export type MapViewMode = "map" | "satellite";

export interface UploadedPhotoItem {
  id: string;
  tag: string;
  img: string;
  file?: File;
}

export interface UploadedMediaFile {
  name: string;
  size?: string;
  url?: string;
  file?: File;
}

export interface AmenityOption {
  id: string;
  label: string;
  iconSrc: string;
}

export interface InclusionGridItem {
  key: string;
  label: string;
  iconSrc: string;
}

export interface InclusionToggleItem {
  key: string;
  lines: string[];
  iconSrc: string;
}

export interface LocationAdvantageOption {
  id: string;
  label: string;
  iconSrc: string;
}

export interface OtherAdvantageOption {
  id: string;
  title: string;
  sub: string;
  iconSrc: string;
}

export interface PostPropertyFormState {
  // Step 1: Basics
  sellerRole: SellerRole;
  agencyName: string;
  reraNumber: string;
  propertyType: PropertyDomainType;
  propertyCategory: PropertyCategory;
  societyName: string;
  selectedSubtype: string;

  // Step 2: Location
  locationSearch: string;
  selectedCity: string;
  selectedState: string;
  selectedLocality: string;
  towerBlock: string;
  pinCode: string;
  fullAddress: string;
  mapMode: MapViewMode;
  latitude?: number;
  longitude?: number;

  // Step 3: Details
  bhk: string;
  builtUpArea: string;
  floorNumber: string;
  totalFloor: string;
  constructionStatus: string;
  aboutDescription: string;
  furnishType: string;
  facing: string;
  inclusions: Record<string, number>;
  floorPlanCounts: Record<string, number>;

  // Step 4: Price & Availability
  salesPrice: string;
  pricePerSqft: string;
  totalPrice: string;
  monthlyRent: string;
  securityDeposit: string;
  preferredTenant: string;
  availableFrom: string;
  maintenanceCharges: string;
  maintenancePeriod: "Per month" | "Per year";
  bookingAmount: string;
  otherCharges: string;
  negotiable: string;
  priceJustification: string;

  // Step 5: Amenities & Advantages
  selectedAmenityIds: string[];
  locationAdvantageDistances: Record<string, string>;
  selectedAdvantages: string[];
  marketOutlook: Record<string, string>;

  // Step 7: Review & SEO
  propertyHighlights: string[];
  seoKeywords: string[];
}
