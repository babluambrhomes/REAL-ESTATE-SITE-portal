export interface PropertyInfoChip {
  value: string;
  label: string;
  Icon: string;
}

export interface NearbyItem {
  label: string;
}

export interface Property {
  id?: number | string;
  slug?: string;
  images: string[];
  verifiedText: string;
  chips: string[];
  infoChips?: PropertyInfoChip[];
  title: string;
  phone: string;
  location: string;
  coordinates?: [number, number];
  price: string;
  originalPrice?: string;
  priceValue?: number;
  city: string;
  type: string;
  beds: string;
  baths?: number;
  area?: string;
  discount?: string;
  description?: string;
  nearby?: NearbyItem[];
  layout?: "vertical" | "horizontal" | "mapcard";
  category?: string;
  index?: number;
  seller?: Record<string, unknown>;
  variants?: Array<Record<string, unknown>>;
  reraNumber?: string;
  amenities?: string[];
  videoUrl?: string;
  balconies?: number | string;
  facing?: string;
  floor?: string;
  furnishing?: string;
  parking?: string;
  dealerName?: string;
}

export interface MapComponentProps {
  height?: string;
  properties?: Property[];
  navPosition?: "top-right" | "bottom-right" | "bottom-left" | "top-left";
}

export type ListingAreaUnit = "sqft" | "sqmt" | "sqyd" | "hectare" | "acre";

export interface ListingDetailSection {
  bedrooms?: number;
  bathrooms?: number;
  balconies?: number;
  totalArea?: number | string;
  totalAreaUnit?: string;
  plotArea?: number | string;
  plotAreaUnit?: string;
  builtUpArea?: number | string;
  builtUpAreaUnit?: string;
  carpetArea?: number | string;
  carpetAreaUnit?: string;
  superBuiltUpArea?: number | string;
  superBuiltUpAreaUnit?: string;
  floorNumber?: number;
  totalFloors?: number;
  availabilityStatus?: string;
  possessionDate?: string;
  inventoryCount?: number;
  furnishingStatus?: string;
  furnishingItems?: Array<{ item: string; count: number }>;
  towerName?: string;
  societyName?: string;
  facing?: string;
  isGatedCommunity?: boolean;
  totalTowers?: number;
  projectName?: string;
  builderName?: string;
  parkingType?: string;
  parkingCount?: number;
  commercialType?: string;
  terraceArea?: number | string;
  terraceAreaUnit?: string;
  hasPrivateTerrace?: boolean;
  hasPrivateLift?: boolean;
  viewType?: string;
  layoutType?: string;
  liftAvailable?: boolean;
  propertyOnFloor?: number;
  hasSwimmingPool?: boolean;
  hasGarden?: boolean;
  hasTerrace?: boolean;
  hasServantRoom?: boolean;
  constructionYear?: number;
  houseStructure?: string;
  plotLength?: number | string;
  plotWidth?: number | string;
  dimensionUnit?: string;
  roadWidth?: number | string;
  roadWidthUnit?: string;
  isCornerPlot?: boolean;
  boundaryWall?: boolean;
  approvedBy?: string;
  landUse?: string;
  soilType?: string;
  irrigationSource?: string;
  waterSource?: string;
  currentCrop?: string;
  frontage?: number | string;
  frontageUnit?: string;
  powerLoad?: number | string;
  powerLoadUnit?: string;
  washrooms?: number;
  hasPantry?: boolean;
  hasReceptionArea?: boolean;
  suitableFor?: string;
  roomType?: string;
  totalBeds?: number;
  availableBeds?: number;
  genderPreference?: string;
  foodIncluded?: boolean;
  mealsIncluded?: string;
  houseRules?: string;
  gateClosingTime?: string;
  occupancyType?: string;
  attachedBathroom?: boolean;
  acAvailable?: boolean;
  wifiIncluded?: boolean;
  laundryIncluded?: boolean;
  parkingAvailable?: boolean;
  noticePeriodDays?: number;
  communityRules?: string;
  housekeepingIncluded?: boolean;
  minimumStayMonths?: number;
}

export interface ListingSaleDetailsInput {
  price: number;
  mrpPrice?: number;
  pricePerSqft?: number;
  discountPercent?: number;
  isNegotiable?: boolean;
  bookingAmount?: number;
  maintenanceCharges?: number;
  otherCharges?: number;
}

export interface ListingRentDetailsInput {
  monthlyRent: number;
  rentPerSqft?: number;
  securityDeposit?: number;
  maintenanceCharges?: number;
  maintenanceIncluded?: boolean;
  availableFrom?: string;
  isNegotiable?: boolean;
  bookingAmount?: number;
}

export interface ListingLeaseDetailsInput {
  leaseAmount: number;
  leaseDurationMonths?: number;
  securityDeposit?: number;
  maintenanceCharges?: number;
  isNegotiable?: boolean;
}

export interface ListingConfigurationRecord extends ListingDetailSection {
  id: string;
  variantName?: string;
  variantCode?: string;
  transactionTypes?: Array<"SALE" | "RENT" | "LEASE">;
  displayOrder?: number;
  apartmentDetails?: ListingDetailSection | null;
  villaDetails?: ListingDetailSection | null;
  houseDetails?: ListingDetailSection | null;
  builderFloorDetails?: ListingDetailSection | null;
  penthouseDetails?: ListingDetailSection | null;
  studioDetails?: ListingDetailSection | null;
  pgRoomDetails?: ListingDetailSection | null;
  coLivingDetails?: ListingDetailSection | null;
  plotDetails?: ListingDetailSection | null;
  agriculturalLandDetails?: ListingDetailSection | null;
  farmHouseDetails?: ListingDetailSection | null;
  commercialDetails?: ListingDetailSection | null;
  flatDetails?: ListingDetailSection | null;
  pgDetails?: ListingDetailSection | null;
  saleDetails?: Partial<ListingSaleDetailsInput> & { listingStatus?: string } | null;
  rentDetails?: Partial<ListingRentDetailsInput> & { listingStatus?: string } | null;
  leaseDetails?: Partial<ListingLeaseDetailsInput> & { listingStatus?: string } | null;
  images?: Array<{ id?: string; url?: string; imageUrl?: string; tag?: string; isFeatured?: boolean }>;
  floorPlans?: Array<{ url?: string; title?: string }>;
  brochure?: string | null;
  price?: number | string;
  mrpPrice?: number | string;
  pricePerSqft?: number | string;
  bookingAmount?: number | string;
  maintenanceCharges?: number | string;
  otherCharges?: number | string;
  marketOutlook?: string;
  seoKeywords?: string;
}

export interface CreatePropertyVariantInput {
  variantName: string;
  transactionTypes?: Array<"SALE" | "RENT" | "LEASE">;
  bedrooms?: number;
  bathrooms?: number;
  balconies?: number;
  totalArea?: number;
  totalAreaUnit?: ListingAreaUnit;
  plotArea?: number;
  plotAreaUnit?: ListingAreaUnit;
  builtUpArea?: number;
  builtUpAreaUnit?: ListingAreaUnit;
  floorNumber?: number;
  totalFloors?: number;
  furnishingStatus?: "FURNISHED" | "SEMI_FURNISHED" | "UNFURNISHED";
  furnishingItems?: Array<{ item: string; count: number }>;
  availabilityStatus?: "READY_TO_MOVE" | "UNDER_CONSTRUCTION" | "NEW_LAUNCH";
  towerName?: string;
  societyName?: string;
  facing?: string;
  saleDetails?: ListingSaleDetailsInput;
  rentDetails?: ListingRentDetailsInput;
  leaseDetails?: ListingLeaseDetailsInput;
  [extra: string]: unknown;
  // Legacy fallback fields
  price?: number;
  priceUnit?: "TOTAL" | "PER_MONTH" | "PER_YEAR";
  totalPrice?: number;
  mrpPrice?: number;
  pricePerSqft?: number;
  discountPercent?: number;
  maintenanceCharges?: number;
  bookingAmount?: number;
  otherCharges?: number;
  marketOutlook?: string;
  seoKeywords?: string;
}

export interface CreatePropertyInput {
  title: string;
  description: string;
  listingType: string;
  listingStatus?: "DRAFT" | "PUBLISHED" | "PAUSED";
  city: string;
  state: string;
  country?: string;
  pincode: string;
  addressLine: string;
  latitude?: number;
  longitude?: number;
  listedBy?: "OWNER" | "AGENT" | "BUILDER";
  amenities?: string[];
  nearbyPlaces?: string[];
  societyInfo?: Record<string, unknown>;
  priceJustification?: string;
  otherAdvantages?: string[];
  locationAdvantage?: string;
  brochure?: string;
  marketOutlook?: string;
  reraNumber?: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  configurations: CreatePropertyVariantInput[];
  // Optional legacy keys
  transactionType?: "SALE" | "RENT" | "LEASE";
  propertyType?: string;
  propertyStatus?: string;
  variants?: CreatePropertyVariantInput[];
}

export interface PortalPropertyRecord {
  id: string;
  slug?: string;
  listingCode?: string;
  propertyCode?: string;
  listedBy?: string;
  title: string;
  description?: string;
  transactionType?: "SALE" | "RENT" | "LEASE";
  listingType?: string;
  propertyType?: string;
  propertyStatus?: string;
  listingStatus?: string;
  verificationStatus?: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  addressLine?: string;
  latitude?: number | string | null;
  longitude?: number | string | null;
  reraNumber?: string;
  amenities?: string[];
  nearbyPlaces?: string[];
  priceJustification?: string;
  otherAdvantages?: string[];
  locationAdvantage?: string;
  brochure?: string | null;
  marketOutlook?: string;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  featuredImage?: string;
  coverImage?: string;
  thumbnailUrl?: string;
  seller?: { name?: string };
  user?: { sellerProfile?: { displayName?: string; companyName?: string } };
  organization?: { name?: string };
  images?: Array<{ id?: string; url?: string; imageUrl?: string; tag?: string; isFeatured?: boolean } | string>;
  floorPlans?: Array<{ url?: string; title?: string }>;
  tour360?: Array<{ url?: string; isFeatured?: boolean }>;
  minPrice?: number | string;
  viewsCount?: number;
  likesCount?: number;
  configurations?: ListingConfigurationRecord[];
  variant?: Partial<CreatePropertyVariantInput> & {
    id?: string;
    images?: Array<{ id?: string; url?: string; imageUrl?: string; tag?: string; isFeatured?: boolean }>;
    floorPlans?: Array<{ url?: string; title?: string }>;
    brochure?: string | null;
  };
  variants?: Array<
    Partial<CreatePropertyVariantInput> & {
      id?: string;
      images?: Array<{ id?: string; url?: string; imageUrl?: string; tag?: string; isFeatured?: boolean }>;
      floorPlans?: Array<{ url?: string; title?: string }>;
      brochure?: string | null;
    }
  >;
}

export interface PropertyDraft {
  draftId?: string;
  id?: string;
  sellerRole?: "Owner" | "Agent/Broker" | "Builder/Developer";
  agencyName?: string;
  reraNumber?: string;
  propertyType?: "All" | "Residential" | "Commercial" | "Plot/Land";
  propertyCategory?: "Sell" | "Rent" | "Lease" | "PG/Co-Living";
  listingType?: string;
  transactionType?: string;
  monthlyRent?: string;
  securityDeposit?: string;
  preferredTenant?: string;
  availableFrom?: string;
  societyName?: string;
  selectedSubtype?: string;
  locationSearch?: string;
  selectedCity?: string;
  selectedState?: string;
  selectedLocality?: string;
  towerBlock?: string;
  pinCode?: string;
  fullAddress?: string;
  bhk?: string;
  builtUpArea?: string;
  areaUnit?: ListingAreaUnit;
  floorNumber?: string;
  totalFloor?: string;
  constructionStatus?: string;
  aboutDescription?: string;
  furnishType?: string;
  facing?: string;
  inclusions?: Record<string, number>;
  floorPlanCounts?: Record<string, number>;
  extraDetails?: Record<string, string | number | boolean>;
  salesPrice?: string;
  pricePerSqft?: string;
  totalPrice?: string;
  maintenanceCharges?: string;
  maintenancePeriod?: "Per month" | "Per year";
  bookingAmount?: string;
  otherCharges?: string;
  negotiable?: string;
  priceJustification?: string;
  selectedAmenityIds?: string[];
  locationAdvantageDistances?: Record<string, string>;
  selectedAdvantages?: string[];
  marketOutlook?: Record<string, string>;
  propertyHighlights?: string[];
  seoKeywords?: string[];
  videoUrl?: string;
  tour360Url?: string;
  currentStep?: number;
  savedAt?: string;
}
