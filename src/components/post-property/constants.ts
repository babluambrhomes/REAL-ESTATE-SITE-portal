import type {
  AmenityOption,
  InclusionGridItem,
  InclusionToggleItem,
  LocationAdvantageOption,
  OtherAdvantageOption,
  PostPropertyFormState,
} from "./types";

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
  { id: "studio", label: "Studio", img: "/images/subtypes/studio.png" },
  { id: "penthouse", label: "Penthouse", img: "/images/subtypes/penthouse.png" },
  { id: "farmhouse", label: "Farm House", img: "/images/subtypes/farm_house.png" },
  { id: "duplex", label: "Duplex", img: "/images/subtypes/duplex.png" },
];

export const COMMERCIAL_SUBTYPES = [
  { id: "office", label: "Office Space", img: "/categories/office_space.png" },
  { id: "shop", label: "Retail Shop", img: "/images/properties/entire-card-sample.png" },
  { id: "showroom", label: "Showroom", img: "/images/properties/property-4-clean.png" },
  { id: "coworking", label: "Co-working", img: "/images/properties/luxury-living-room.jpg" },
  { id: "warehouse", label: "Warehouse", img: "/images/properties/rtm-card-1.png" },
  { id: "industrial", label: "Industrial Unit", img: "/images/properties/rtm-card-2.png" },
  { id: "cafe", label: "Restaurant / Café", img: "/images/properties/rtm-card-3.png" },
  { id: "other-comm", label: "Other Commercial", img: "/images/properties/rtm-card-4.png" },
];

export const PLOT_SUBTYPES = [
  { id: "ind-plot", label: "Industrial Plot", img: "/categories/land.png" },
  { id: "agri", label: "Agricultural Land", img: "/categories/land.png" },
  { id: "farm-plot", label: "Farmhouse Plot", img: "/categories/farm_house.png" },
  { id: "inst-plot", label: "Institutional Plot", img: "/categories/land.png" },
  { id: "mixed-plot", label: "Mixed-Use Plot", img: "/categories/land.png" },
  { id: "other-land", label: "Other Land", img: "/categories/land.png" },
];

export const POPULAR_LOCATIONS = [
  { label: "Greater Noida West", city: "Greater Noida", state: "Uttar Pradesh" },
  { label: "Noida Extension", city: "Greater Noida", state: "Uttar Pradesh" },
  { label: "Sector 150", city: "Noida", state: "Uttar Pradesh" },
  { label: "Sector 62", city: "Noida", state: "Uttar Pradesh" },
  { label: "Gaur City", city: "Greater Noida", state: "Uttar Pradesh" },
  { label: "DLF Phase 4", city: "Gurugram", state: "Haryana" },
  { label: "Dwarka Sector 12", city: "Delhi", state: "Delhi" },
  { label: "Indirapuram", city: "Ghaziabad", state: "Uttar Pradesh" },
];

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
export const FACING_OPTIONS = ["East", "North", "West", "South", "North-East", "North-West"] as const;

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
  { key: "refrigerator", lines: ["Refrigera", "tor"], iconSrc: "/semifurnished_icon/refrigerator.png" },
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
  propertyCategory: "Sell",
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

  bhk: "3 BHK",
  builtUpArea: "",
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
};
