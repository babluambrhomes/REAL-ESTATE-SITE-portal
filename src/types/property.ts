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
  balconies?: number;
  price: number;
  priceUnit?: "TOTAL" | "PER_MONTH" | "PER_YEAR";
  totalPrice?: number;
  mrpPrice?: number;
  pricePerSqft: number;
  discountPercent?: number;
  maintenanceCharges?: number;
  bookingAmount?: number;
  otherCharges?: number;
  totalArea: number;
  totalAreaUnit: "sqft" | "sqyd" | "sqmt";
  floorNumber?: number;
  totalFloors?: number;
  furnishingStatus: "FURNISHED" | "SEMI_FURNISHED" | "UNFURNISHED";
  furnishingItems?: Array<{ item: string; count: number }>;
  availabilityStatus: "READY_TO_MOVE" | "UNDER_CONSTRUCTION" | "NEW_LAUNCH";
  marketOutlook?: string;
  seoKeywords?: string;
}

export interface CreatePropertyInput {
  title: string;
  description: string;
  transactionType: "SALE" | "RENT" | "LEASE";
  propertyType: string;
  propertyStatus: "DRAFT" | "AVAILABLE" | "UNDER_OFFER" | "SOLD" | "RENTED" | "LEASED" | "WITHDRAWN";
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
  priceJustification?: string;
  otherAdvantages?: string[];
  locationAdvantage?: string;
  reraNumber?: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  variants: CreatePropertyVariantInput[];
}

export interface PortalPropertyRecord {
  id: string;
  slug?: string;
  propertyCode?: string;
  listedBy?: string;
  title: string;
  description?: string;
  transactionType?: "SALE" | "RENT" | "LEASE";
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
  minPrice?: number | string;
  viewsCount?: number;
  likesCount?: number;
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
  areaUnit?: "sqft" | "sqyd" | "sqmt";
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
  videoUrl?: string;
  tour360Url?: string;
  currentStep?: number;
  savedAt?: string;
}
