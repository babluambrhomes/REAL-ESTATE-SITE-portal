export type SellerRole = "Owner" | "Agent/Broker" | "Builder/Developer";
export type PropertyDomainType = "All" | "Residential" | "Commercial" | "Plot/Land";
export type PropertyCategory = "Sell" | "Rent" | "Lease" | "PG/Co-Living";
export type MapViewMode = "map" | "satellite";

export interface UploadedPhotoItem {
  id: string;
  tag: string;
  img: string;
  rawUrl?: string;
  file?: File;
  imageId?: string;
  isExisting?: boolean;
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
  sellerRole: SellerRole;
  agencyName: string;
  reraNumber: string;
  propertyType: PropertyDomainType;
  propertyCategory: PropertyCategory;
  listingType: string;
  transactionType: string;
  societyName: string;
  selectedSubtype: string;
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
  bhk: string;
  builtUpArea: string;
  areaUnit: "sqft" | "sqmt" | "sqyd" | "hectare" | "acre";
  floorNumber: string;
  totalFloor: string;
  constructionStatus: string;
  aboutDescription: string;
  furnishType: string;
  facing: string;
  inclusions: Record<string, number>;
  floorPlanCounts: Record<string, number>;
  extraDetails: Record<string, string | number | boolean>;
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
  selectedAmenityIds: string[];
  locationAdvantageDistances: Record<string, string>;
  selectedAdvantages: string[];
  marketOutlook: Record<string, string>;
  propertyHighlights: string[];
  seoKeywords: string[];
  videoUrl: string;
  tour360Url: string;
}

export const STEPPER = [
  { num: 1, label: "Basic" },
  { num: 2, label: "Location" },
  { num: 3, label: "Details" },
  { num: 4, label: "Price" },
  { num: 5, label: "Amenities" },
  { num: 6, label: "Media" },
  { num: 7, label: "Review" },
] as const;

export const RESIDENTIAL_SUBTYPES = [
  { id: "apt", label: "Apartment", img: "/images/subtypes/apartment.png" },
  { id: "house", label: "Independent House", img: "/images/subtypes/independent_house.png" },
  { id: "villa", label: "Villa", img: "/images/subtypes/villa.png" },
  { id: "floor", label: "Builder Floor", img: "/images/subtypes/builder_floor.png" },
  { id: "penthouse", label: "Penthouse", img: "/images/subtypes/penthouse.png" },
  { id: "studio", label: "Studio", img: "/images/subtypes/studio.png" },
  { id: "pg", label: "PG Room", img: "/categories/pg_coliving.png" },
  { id: "coliving", label: "Co-Living", img: "/categories/pg_coliving.png" },
];

export const COMMERCIAL_SUBTYPES = [
  { id: "office", label: "Office Space", img: "/images/properties/max-estate-tower-figma.jpg" },
  { id: "shop", label: "Retail Shop", img: "/images/properties/ambr-aspire-figma.jpg" },
  { id: "showroom", label: "Showroom", img: "/images/properties/property-4-clean.png" },
  { id: "building", label: "Commercial Building", img: "/images/properties/night-tower-figma.jpg" },
  { id: "warehouse", label: "Warehouse", img: "/images/properties/terraces-max-estate-clean.png" },
];

export const LISTING_TYPE_UI: Record<string, { label: string; img: string }> = {
  APARTMENT: { label: "Apartment", img: "/images/subtypes/apartment.png" },
  HOUSE: { label: "Independent House", img: "/images/subtypes/independent_house.png" },
  VILLA: { label: "Villa", img: "/images/subtypes/villa.png" },
  BUILDER_FLOOR: { label: "Builder Floor", img: "/images/subtypes/builder_floor.png" },
  PENTHOUSE: { label: "Penthouse", img: "/images/subtypes/penthouse.png" },
  STUDIO: { label: "Studio", img: "/images/subtypes/studio.png" },
  FARM_HOUSE: { label: "Farm House", img: "/images/subtypes/farm_house.png" },
  PLOT: { label: "Plot", img: "/categories/land.png" },
  AGRICULTURAL_LAND: { label: "Agricultural Land", img: "/categories/farm_house.png" },
  COMMERCIAL_OFFICE: { label: "Office Space", img: "/images/properties/max-estate-tower-figma.jpg" },
  COMMERCIAL_SHOP: { label: "Retail Shop", img: "/images/properties/ambr-aspire-figma.jpg" },
  SHOWROOM: { label: "Showroom", img: "/images/properties/property-4-clean.png" },
  COMMERCIAL_BUILDING: { label: "Commercial Building", img: "/images/properties/night-tower-figma.jpg" },
  WAREHOUSE: { label: "Warehouse", img: "/images/properties/terraces-max-estate-clean.png" },
  PG: { label: "PG Room", img: "/categories/pg_coliving.png" },
  PG_ROOM: { label: "PG Room", img: "/categories/pg_coliving.png" },
  CO_LIVING: { label: "Co-Living", img: "/categories/pg_coliving.png" },
  PG_CO_LIVING: { label: "PG / Co-Living", img: "/categories/pg_coliving.png" },
};

export const PG_ONLY_LISTING_TYPES = new Set([
  "PG_ROOM",
  "CO_LIVING",
  "PG",
  "PG_CO_LIVING",
]);

export const DOMAIN_LISTING_TYPE_GROUPS: Record<
  Exclude<PropertyDomainType, "All">,
  readonly string[]
> = {
  Residential: [
    "APARTMENT",
    "HOUSE",
    "VILLA",
    "BUILDER_FLOOR",
    "PENTHOUSE",
    "STUDIO",
    "PG_ROOM",
    "CO_LIVING",
  ],
  Commercial: [
    "COMMERCIAL_OFFICE",
    "COMMERCIAL_SHOP",
    "SHOWROOM",
    "COMMERCIAL_BUILDING",
    "WAREHOUSE",
    "PG_ROOM",
    "CO_LIVING",
  ],
  "Plot/Land": ["PLOT", "AGRICULTURAL_LAND", "FARM_HOUSE"],
};

export const DEFAULT_LISTING_TYPE_OPTIONS: readonly string[] = [
  "APARTMENT",
  "HOUSE",
  "VILLA",
  "BUILDER_FLOOR",
  "PENTHOUSE",
  "STUDIO",
  "PLOT",
  "AGRICULTURAL_LAND",
  "FARM_HOUSE",
  "PG_ROOM",
  "CO_LIVING",
  "COMMERCIAL_SHOP",
  "COMMERCIAL_OFFICE",
  "COMMERCIAL_BUILDING",
  "SHOWROOM",
  "WAREHOUSE",
];

// Temporarily commented out "LEASE" per requirement; Rent is default first, followed by Sell.
export const DEFAULT_TRANSACTION_TYPE_OPTIONS: readonly string[] = ["RENT", "SALE"]; // "LEASE"

export const TRANSACTION_TYPE_LABELS: Record<string, string> = {
  SALE: "Sell",
  RENT: "Rent",
  LEASE: "Lease",
  PG: "PG / Co-Living",
  CO_LIVING: "PG / Co-Living",
  PG_CO_LIVING: "PG / Co-Living",
};

export const PLOT_SUBTYPES = [
  { id: "plot", label: "Plot", img: "/categories/land.png" },
  { id: "agri", label: "Agricultural Land", img: "/categories/farm_house.png" },
  { id: "farmhouse", label: "Farm House", img: "/images/subtypes/farm_house.png" },
];

export const POPULAR_LOCATIONS = [
  { label: "Greater Noida West", city: "Greater Noida", state: "Uttar Pradesh", lat: 28.6061, lng: 77.4375 },
  { label: "Noida Extension", city: "Greater Noida", state: "Uttar Pradesh", lat: 28.5985, lng: 77.4502 },
  { label: "Sector 150", city: "Noida", state: "Uttar Pradesh", lat: 28.4307, lng: 77.4793 },
  { label: "Sector 62", city: "Noida", state: "Uttar Pradesh", lat: 28.6279, lng: 77.3649 },
  { label: "Gaur City", city: "Greater Noida", state: "Uttar Pradesh", lat: 28.6079, lng: 77.4293 },
  { label: "DLF Phase 4", city: "Gurugram", state: "Haryana", lat: 28.4682, lng: 77.0815 },
  { label: "Dwarka Sector 12", city: "Delhi", state: "Delhi", lat: 28.5923, lng: 77.0405 },
  { label: "Indirapuram", city: "Ghaziabad", state: "Uttar Pradesh", lat: 28.6415, lng: 77.3714 },
];

export const CITY_COORDINATES: Record<string, { lat: number; lng: number }> = {
  "Greater Noida": { lat: 28.4744, lng: 77.504 },
  Noida: { lat: 28.5355, lng: 77.391 },
  Ghaziabad: { lat: 28.6692, lng: 77.4538 },
  Lucknow: { lat: 26.8467, lng: 80.9462 },
  Gurugram: { lat: 28.4595, lng: 77.0266 },
  Faridabad: { lat: 28.4089, lng: 77.3178 },
  Delhi: { lat: 28.6139, lng: 77.209 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
  Pune: { lat: 18.5204, lng: 73.8567 },
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
  Hyderabad: { lat: 17.385, lng: 78.4867 },
  Chennai: { lat: 13.0827, lng: 80.2707 },
  Ahmedabad: { lat: 23.0225, lng: 72.5714 },
  Jaipur: { lat: 26.9124, lng: 75.7873 },
  Chandigarh: { lat: 30.7333, lng: 76.7794 },
  Kolkata: { lat: 22.5726, lng: 88.3639 },
};

export const CITY_TO_STATE: Record<string, string> = {
  "Greater Noida": "Uttar Pradesh",
  Noida: "Uttar Pradesh",
  Ghaziabad: "Uttar Pradesh",
  Lucknow: "Uttar Pradesh",
  Gurugram: "Haryana",
  Faridabad: "Haryana",
  Delhi: "Delhi",
  Mumbai: "Maharashtra",
  Pune: "Maharashtra",
  Bengaluru: "Karnataka",
  Hyderabad: "Telangana",
  Chennai: "Tamil Nadu",
  Ahmedabad: "Gujarat",
  Jaipur: "Rajasthan",
  Chandigarh: "Chandigarh",
  Kolkata: "West Bengal",
};

export const CITY_OPTIONS = Object.keys(CITY_TO_STATE);

export const BHK_OPTIONS = ["1 BHK", "2 BHK", "3 BHK", "4 BHK", "5+ BHK"];

export const FLOOR_OPTIONS = [
  "Ground Floor",
  ...Array.from({ length: 30 }, (_, idx) => `${idx + 1} Floor`),
  "30+ Floor",
];

export const TOTAL_FLOOR_OPTIONS = [
  ...Array.from({ length: 40 }, (_, idx) => `${idx + 1} Floors`),
  "40+ Floors",
];

export const FURNISH_TYPES = ["Fully Furnished", "Semi-Furnished", "Unfurnished"] as const;
export const FACING_OPTIONS = [
  "East",
  "North",
  "West",
  "South",
  "North-East",
  "North-West",
  "South-East",
  "South-West",
] as const;

export const INCLUSION_GRID_ITEMS: InclusionGridItem[] = [
  { key: "ac", label: "AC", iconSrc: "/semifurnished_icon/ac.png" },
  { key: "bed", label: "Bed", iconSrc: "/semifurnished_icon/bed.png" },
  { key: "lift", label: "Lift", iconSrc: "/semifurnished_icon/lift.png" },
  { key: "tv", label: "TV", iconSrc: "/semifurnished_icon/tv.png" },
  { key: "sofa", label: "Sofa", iconSrc: "/semifurnished_icon/sofa.png" },
  { key: "bathroom", label: "Geyser", iconSrc: "/semifurnished_icon/bathroom.png" },
  { key: "cabinet", label: "Cabinet", iconSrc: "/semifurnished_icon/cabinet.png" },
];

export const INCLUSION_TOGGLE_ITEMS: InclusionToggleItem[] = [
  { key: "refrigerator", lines: ["Refrigerator"], iconSrc: "/semifurnished_icon/refrigerator.png" },
  { key: "stove", lines: ["Stove"], iconSrc: "/semifurnished_icon/stove.png" },
  { key: "washing", lines: ["Washing", "Machine"], iconSrc: "/semifurnished_icon/washing_machine.png" },
  { key: "dining", lines: ["Dining", "Table"], iconSrc: "/semifurnished_icon/dining_table.png" },
  { key: "microwave", lines: ["Microwave"], iconSrc: "/semifurnished_icon/microwave.png" },
  { key: "power", lines: ["Power", "Backup"], iconSrc: "/semifurnished_icon/power_backup.png" },
];

export const FLOOR_PLAN_FIELDS = [
  "Living Room",
  "Modular Kitchen",
  "Bedrooms",
  "Bathrooms",
  "Balconies",
] as const;

export const STEP3_CHECKLIST_HIGHLIGHTS = [
  "Gated Society",
  "Server Room",
  "Corner Property",
  "Vastu Compliant",
  "Park Facing",
  "Near Metro",
];

export const AMENITY_ICONS: AmenityOption[] = [
  { id: "gym", label: "GYM", iconSrc: "/icon/amenities/gym.svg" },
  { id: "pool", label: "Swimming pool", iconSrc: "/icon/amenities/swimming-pool.svg" },
  { id: "gas", label: "Gas pipeline", iconSrc: "/icon/amenities/gas-pipeline.svg" },
  { id: "parking", label: "Parking", iconSrc: "/icon/amenities/parking.svg" },
  { id: "club", label: "Club House", iconSrc: "/icon/amenities/club-house.svg" },
  { id: "park", label: "Children Park", iconSrc: "/icon/amenities/children-park.svg" },
  { id: "cctv", label: "CCTV Surveillance", iconSrc: "/icon/amenities/cctv.svg" },
  { id: "security", label: "7x24 Security", iconSrc: "/icon/amenities/security.svg" },
  { id: "smart", label: "Smart Tap", iconSrc: "/icon/amenities/smart-tap.svg" },
];

export const LOCATION_ADVANTAGES_LIST: LocationAdvantageOption[] = [
  { id: "metro", label: "Metro Station", iconSrc: "/icon/location-advantages/metro.svg" },
  { id: "mall", label: "Mall", iconSrc: "/icon/location-advantages/mall.svg" },
  { id: "school", label: "School", iconSrc: "/icon/location-advantages/school.svg" },
  { id: "airport", label: "Airport", iconSrc: "/icon/location-advantages/airport.svg" },
  { id: "hospital", label: "Hospital", iconSrc: "/icon/location-advantages/hospital.svg" },
  { id: "bank", label: "Bank", iconSrc: "/icon/location-advantages/bank.svg" },
];

export const DISTANCE_OPTIONS = ["5 Min", "10 Min", "15 Min", "20 Min", "30+ Min"];

export const OTHER_ADVANTAGES_LIST: OtherAdvantageOption[] = [
  {
    id: "well-maintained",
    title: "Well Maintained",
    sub: "Professional Management",
    iconSrc: "/icon/other-advantages/well-maintained.svg",
  },
  {
    id: "active-comm",
    title: "Active Community",
    sub: "Regular Events & Activities",
    iconSrc: "/icon/other-advantages/active-community.svg",
  },
  {
    id: "clean-green",
    title: "Clean & Green",
    sub: "Hygienic & Eco-Friendly",
    iconSrc: "/icon/other-advantages/clean-green.svg",
  },
];

export const MARKET_OUTLOOK_METRICS = [
  "Price Growth",
  "Rental Demand",
  "Connectivity",
  "Future Potentials",
  "Infrastructure Growth",
] as const;

export const MARKET_OUTLOOK_RATINGS = ["4.5/10", "4.0/10", "5.0/10", "7.5/10", "8.5/10", "9.0/10"];

export const ALL_HIGHLIGHTS = [
  "Park Facing",
  "Gated Society",
  "Ready To Move",
  "Corner Property",
  "Near Metro",
  "Vastu Compliant",
  "Premium Interiors",
  "Newly Renovated",
  "Sea/Green View",
  "High Rental Yield",
  "Low Maintenance",
  "Investment Opportunity",
  "Under Construction",
  "East Facing",
  "North Facing",
  "Furnished",
  "Semi-Furnished",
];

export const POPULAR_KEYWORDS = [
  "3 BHK",
  "Noida",
  "Sector 150",
  "Flat for Sale",
  "New Launch",
  "Premium Society",
  "Affordable House",
];

export const PRICING_TERMS = [
  "Yes, slightly negotiable",
  "Yes, Open to negotiation",
  "No, fixed price",
] as const;

export const PREFERRED_TENANT_OPTIONS = [
  "Any (Family / Bachelor)",
  "Family Only",
  "Bachelors Only",
  "Company Lease",
] as const;

export const AVAILABLE_FROM_OPTIONS = [
  "Immediate",
  "Within 15 days",
  "Within 30 days",
  "Next month",
] as const;

export const INITIAL_POST_PROPERTY_STATE: PostPropertyFormState = {
  sellerRole: "Owner",
  agencyName: "",
  reraNumber: "",
  propertyType: "Residential",
  propertyCategory: "Rent",
  listingType: "APARTMENT",
  transactionType: "RENT",
  societyName: "",
  selectedSubtype: "Apartment",

  locationSearch: "",
  selectedCity: "Greater Noida",
  selectedState: "Uttar Pradesh",
  selectedLocality: "",
  towerBlock: "",
  pinCode: "",
  fullAddress: "",
  mapMode: "map",
  latitude: 28.4744,
  longitude: 77.504,

  bhk: "3 BHK",
  builtUpArea: "",
  areaUnit: "sqft",
  floorNumber: "2 Floor",
  totalFloor: "10 Floors",
  constructionStatus: "Ready to Move",
  aboutDescription: "",
  furnishType: "Semi-Furnished",
  facing: "East",
  inclusions: {
    ac: 0,
    bed: 0,
    lift: 0,
    tv: 0,
    sofa: 0,
    bathroom: 0,
    cabinet: 0,
    refrigerator: 0,
    stove: 0,
    washing: 0,
    dining: 0,
    microwave: 0,
    power: 0,
  },
  floorPlanCounts: {
    "Living Room": 1,
    "Modular Kitchen": 1,
    Bedrooms: 3,
    Bathrooms: 2,
    Balconies: 2,
  },
  extraDetails: {},

  salesPrice: "",
  pricePerSqft: "",
  totalPrice: "",
  monthlyRent: "",
  securityDeposit: "",
  preferredTenant: "Any (Family / Bachelor)",
  availableFrom: "Immediate",
  maintenanceCharges: "",
  maintenancePeriod: "Per month",
  bookingAmount: "",
  otherCharges: "",
  negotiable: "Yes, slightly negotiable",
  priceJustification: "",

  selectedAmenityIds: ["parking", "security"],
  locationAdvantageDistances: {
    metro: "10 Min",
    mall: "10 Min",
    school: "10 Min",
    airport: "20 Min",
    hospital: "10 Min",
    bank: "5 Min",
  },
  selectedAdvantages: ["well-maintained"],
  marketOutlook: {
    "Price Growth": "8.5/10",
    "Rental Demand": "8.5/10",
    Connectivity: "8.5/10",
    "Future Potentials": "9.0/10",
    "Infrastructure Growth": "8.5/10",
  },

  propertyHighlights: ["Gated Society", "Ready To Move"],
  seoKeywords: [],
  videoUrl: "",
  tour360Url: "",
};
