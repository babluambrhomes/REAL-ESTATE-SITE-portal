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

export interface CreatePropertyVariantInput {
  variantName: string;
  bedrooms: number;
  bathrooms: number;
  price: number;
  priceUnit?: "TOTAL" | "PER_MONTH" | "PER_YEAR";
  pricePerSqft: number;
  totalArea: number;
  totalAreaUnit: "sqft";
  furnishingStatus: "FURNISHED" | "SEMI_FURNISHED" | "UNFURNISHED";
  availabilityStatus: "READY_TO_MOVE" | "UNDER_CONSTRUCTION" | "NEW_LAUNCH";
}

export interface CreatePropertyInput {
  title: string;
  description: string;
  transactionType: "SALE" | "RENT" | "LEASE";
  propertyType: string;
  propertyStatus: "DRAFT" | "AVAILABLE" | "UNDER_OFFER" | "SOLD" | "RENTED" | "LEASED" | "WITHDRAWN";
  city: string;
  state: string;
  pincode: string;
  addressLine: string;
  latitude?: number;
  longitude?: number;
  variants: CreatePropertyVariantInput[];
}

export interface PortalPropertyRecord {
  id: string;
  title: string;
  description?: string;
  transactionType?: "SALE" | "RENT";
  propertyType?: string;
  propertyStatus?: string;
  listingStatus?: string;
  verificationStatus?: string;
  city?: string;
  state?: string;
  pincode?: string;
  addressLine?: string;
  latitude?: number | string | null;
  longitude?: number | string | null;
  featuredImage?: string;
  minPrice?: number | string;
  viewsCount?: number;
  likesCount?: number;
  variant?: Partial<CreatePropertyVariantInput> & {
    images?: Array<{ url?: string; isFeatured?: boolean }>;
  };
  variants?: Array<
    Partial<CreatePropertyVariantInput> & {
      images?: Array<{ url?: string; isFeatured?: boolean }>;
    }
  >;
}

export interface PropertyDraft {
  draftId?: string;
  id?: string;
  sellerRole?: "Owner" | "Agent/Broker" | "Builder/Developer";
  agencyName?: string;
  reraNumber?: string;
  propertyType?: "Residential" | "Commercial" | "Plot/Land";
  propertyCategory?: "Sell" | "Rent" | "PG/Co-Living";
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
  floorNumber?: string;
  totalFloor?: string;
  constructionStatus?: string;
  aboutDescription?: string;
  furnishType?: string;
  facing?: string;
  inclusions?: Record<string, number>;
  floorPlanCounts?: Record<string, number>;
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
  currentStep?: number;
  savedAt?: string;
}
