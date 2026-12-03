"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useAppSelector } from "@/store/hooks";
import {
  Building2,
  Home,
  MapPin,
  Check,
  ChevronRight,
  ChevronDown,
  Headphones,
  ArrowRight,
  ArrowLeft,
  FileText,
  Lock,
  User,
  Sparkles,
  Search,
  X,
  Upload,
  Plus,
  Minus,
  Trash2,
  Video,
  FileCheck,
  CheckCircle2,
  SlidersHorizontal,
  Clock,
  Layers,
  Star,
  ExternalLink,
  Building,
  Store,
  Compass,
  Users,
} from "lucide-react";
import toast from "react-hot-toast";
import { usePropertyDetail, usePropertyMutations } from "@/lib/features/property/useProperties";
import {
  deletePropertyDraft,
  getSavedPropertyDrafts,
  savePropertyDraft,
} from "@/lib/features/property/propertyAdapter";
import { propertyApi } from "@/lib/features/property/propertyApi";
import { getScopedPortalPath } from "@/lib/auth/access-control";
import { usePermissions } from "@/lib/auth/usePermissions";
import { Can } from "@/components/auth/Can";
import type { CreatePropertyInput, PropertyDraft } from "@/types";

interface UploadedPhotoItem {
  id: string;
  tag: string;
  img: string;
  file?: File;
}

interface PortalPostPropertyProps {
  onCancel: () => void;
  onComplete: () => void;
}

const STEPPER = [
  { num: 1, label: "Basic" },
  { num: 2, label: "Location" },
  { num: 3, label: "Details" },
  { num: 4, label: "Price" },
  { num: 5, label: "Amenities" },
  { num: 6, label: "Media" },
  { num: 7, label: "Review" },
];

// Step 1 Subtypes (Exact Figma 1:1)
const RESIDENTIAL_SUBTYPES = [
  { id: "apt", label: "Apartment", img: "/images/subtypes/apartment.png" },
  { id: "house", label: "Independent House", img: "/images/subtypes/independent_house.png" },
  { id: "villa", label: "Villa", img: "/images/subtypes/villa.png" },
  { id: "floor", label: "Builder Floor", img: "/images/subtypes/builder_floor.png" },
  { id: "studio", label: "Studio", img: "/images/subtypes/studio.png" },
  { id: "penthouse", label: "Penthouse", img: "/images/subtypes/penthouse.png" },
  { id: "farmhouse", label: "Farm House", img: "/images/subtypes/farm_house.png" },
  { id: "duplex", label: "Duplex", img: "/images/subtypes/duplex.png" },
];

const COMMERCIAL_SUBTYPES = [
  { id: "office", label: "Office Space", img: "/categories/office_space.png" },
  { id: "shop", label: "Retail Shop", img: "/images/properties/entire-card-sample.png" },
  { id: "showroom", label: "Showroom", img: "/images/properties/property-4-clean.png" },
  { id: "coworking", label: "Co-working", img: "/images/properties/luxury-living-room.jpg" },
  { id: "warehouse", label: "Warehouse", img: "/images/properties/rtm-card-1.png" },
  { id: "industrial", label: "Industrial Unit", img: "/images/properties/rtm-card-2.png" },
  { id: "cafe", label: "Restaurant / Café", img: "/images/properties/rtm-card-3.png" },
  { id: "other-comm", label: "Other Commercial", img: "/images/properties/rtm-card-4.png" },
];

const PLOT_SUBTYPES = [
  { id: "ind-plot", label: "Industrial Plot", img: "/categories/land.png" },
  { id: "agri", label: "Agricultural Land", img: "/categories/land.png" },
  { id: "farm-plot", label: "Farmhouse Plot", img: "/categories/farm_house.png" },
  { id: "inst-plot", label: "Institutional Plot", img: "/categories/land.png" },
  { id: "mixed-plot", label: "Mixed-Use Plot", img: "/categories/land.png" },
  { id: "other-land", label: "Other Land", img: "/categories/land.png" },
];

// Step 5 Amenities
const AMENITY_ICONS = [
  { id: "gym", label: "GYM", iconSrc: "/icon/amenities/gym.svg", selected: true },
  { id: "pool", label: "Swimming pool", iconSrc: "/icon/amenities/swimming-pool.svg", selected: true },
  { id: "gas", label: "Gas pipeline", iconSrc: "/icon/amenities/gas-pipeline.svg", selected: true },
  { id: "parking", label: "Parking", iconSrc: "/icon/amenities/parking.svg", selected: true },
  { id: "club", label: "Club House", iconSrc: "/icon/amenities/club-house.svg", selected: true },
  { id: "park", label: "Children Park", iconSrc: "/icon/amenities/children-park.svg", selected: false },
  { id: "cctv", label: "CCTV Surveillance", iconSrc: "/icon/amenities/cctv.svg", selected: false },
  { id: "security", label: "7x24 Security", iconSrc: "/icon/amenities/security.svg", selected: false },
  { id: "smart", label: "Smart Tap", iconSrc: "/icon/amenities/smart-tap.svg", selected: false },
];

const INCLUSION_LIST = [
  { key: "ac", label: "AC", iconSrc: "/semifurnished_icon/ac.png" },
  { key: "bed", label: "Bed", iconSrc: "/semifurnished_icon/bed.png" },
  { key: "lift", label: "Lift", iconSrc: "/semifurnished_icon/lift.png" },
  { key: "tv", label: "TV", iconSrc: "/semifurnished_icon/tv.png" },
  { key: "sofa", label: "Sofa", iconSrc: "/semifurnished_icon/sofa.png" },
  { key: "bathroom", label: "Geyser", iconSrc: "/semifurnished_icon/bathroom.png" },
  { key: "cabinet", label: "Cabinet", iconSrc: "/semifurnished_icon/cabinet.png" },
  { key: "refrigerator", label: "Refrigerator", iconSrc: "/semifurnished_icon/refrigerator.png" },
  { key: "stove", label: "Stove", iconSrc: "/semifurnished_icon/stove.png" },
  { key: "washing", label: "Washing Machine", iconSrc: "/semifurnished_icon/washing_machine.png" },
  { key: "dining", label: "Dining Table", iconSrc: "/semifurnished_icon/dining_table.png" },
  { key: "microwave", label: "Microwave", iconSrc: "/semifurnished_icon/microwave.png" },
  { key: "power", label: "Power Backup", iconSrc: "/semifurnished_icon/power_backup.png" },
];

const LOCATION_ADVANTAGES_LIST = [
  { id: "metro", label: "Metro Station", iconSrc: "/icon/location-advantages/metro.svg" },
  { id: "mall", label: "Mall", iconSrc: "/icon/location-advantages/mall.svg" },
  { id: "school", label: "School", iconSrc: "/icon/location-advantages/school.svg" },
  { id: "airport", label: "Airport", iconSrc: "/icon/location-advantages/airport.svg" },
  { id: "hospital", label: "Hospital", iconSrc: "/icon/location-advantages/hospital.svg" },
  { id: "bank", label: "Bank", iconSrc: "/icon/location-advantages/bank.svg" },
];

const OTHER_ADVANTAGES_LIST = [
  { id: "well-maintained", title: "Well Maintained", sub: "Professional Management", iconSrc: "/icon/other-advantages/well-maintained.svg" },
  { id: "active-comm", title: "Active Community", sub: "Regular Events & Activities", iconSrc: "/icon/other-advantages/active-community.svg" },
  { id: "clean-green", title: "Clean & Green", sub: "Hygienic & Eco-Friendly", iconSrc: "/icon/other-advantages/clean-green.svg" },
];

export const PortalPostProperty = ({
  onCancel,
  onComplete,
}: PortalPostPropertyProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const editParam = searchParams.get("edit");
  const draftParam = searchParams.get("draft");
  const editId = editParam && propertyApi.isUUID(editParam) ? editParam : null;
  const isEditMode = Boolean(editId);
  const resumeDraftId = draftParam || (!isEditMode ? editParam : null);

  const { user } = useAppSelector((state) => state.auth);
  const { can, workspace, userScope } = usePermissions();
  const isWorkspaceVerified =
    !workspace?.verificationStatus ||
    workspace.verificationStatus.toUpperCase() === "VERIFIED";
  const kycPath = getScopedPortalPath(pathname, userScope, "/kyc-documents");
  const editDetailQuery = usePropertyDetail(editId);
  const { createProperty, updateProperty, uploadImages } = usePropertyMutations();
  const listedUserName =
    [user?.person?.firstName, user?.person?.lastName].filter(Boolean).join(" ") ||
    user?.email ||
    "";

  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showHelpGuide, setShowHelpGuide] = useState(false);
  const [activeDraftId, setActiveDraftId] = useState<string | null>(resumeDraftId);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const tourInputRef = useRef<HTMLInputElement>(null);
  const floorPlanInputRef = useRef<HTMLInputElement>(null);
  const brochureInputRef = useRef<HTMLInputElement>(null);
  const replacePhotoInputRef = useRef<HTMLInputElement>(null);

  // Step 1: Basics
  const [sellerRole, setSellerRole] = useState<"Owner" | "Agent/Broker" | "Builder/Developer">("Owner");
  const [agencyName, setAgencyName] = useState("");
  const [reraNumber, setReraNumber] = useState("");
  const [propertyType, setPropertyType] = useState<"Residential" | "Commercial" | "Plot/Land">("Residential");
  const [propertyCategory, setPropertyCategory] = useState<"Sell" | "Rent" | "PG/Co-Living">("Sell");
  const [societyName, setSocietyName] = useState("");
  const [selectedSubtype, setSelectedSubtype] = useState("Apartment");

  // Step 2: Location
  const [locationSearch, setLocationSearch] = useState("Greater Noida West, Noida Extention, Uttar Pradesh");
  const [selectedCity, setSelectedCity] = useState("Greater Noida");
  const [selectedLocality, setSelectedLocality] = useState("Noida Extension");
  const [towerBlock, setTowerBlock] = useState("Tower A");
  const [pinCode, setPinCode] = useState("201306");
  const [fullAddress, setFullAddress] = useState("Sector 4, Gaur City, Noida Extention...");
  const [mapMode, setMapMode] = useState<"map" | "satellite">("map");

  // Step 3: Details
  const [bhk, setBhk] = useState("3 BHK");
  const [builtUpArea, setBuiltUpArea] = useState("1270");
  const [floorNumber, setFloorNumber] = useState("2 Floor");
  const [totalFloor, setTotalFloor] = useState("10 Floor");
  const [constructionStatus, setConstructionStatus] = useState("Ready to Move");
  const [aboutDescription, setAboutDescription] = useState(
    "Address : Sector 103 , Noida Ext\nThis property faces the east direction. The floor plan additionally contains 3 bedroom(s), 2 bathrooms and 3 balconies. All in all, the flat is spread over a super built up area of 1270 sq.Ft. The property is located on the 3rd floor of a 18 floors tall building. Being a ready to move project, you can move in immediately."
  );
  const [furnishType, setFurnishType] = useState("Fully Furnished");
  const [facing, setFacing] = useState("East");
  const [inclusions, setInclusions] = useState<Record<string, number>>({
    ac: 2,
    bed: 2,
    lift: 2,
    tv: 2,
    sofa: 2,
    bathroom: 2,
    cabinet: 2,
    stove: 1,
  });
  const [floorPlanCounts, setFloorPlanCounts] = useState<Record<string, number>>({
    "Living Room": 1,
    "Modular Kitchen": 1,
    "Bedrooms": 3,
    "Bathrooms": 2,
    "Balconies": 3,
  });

  // Step 4: Price
  const [salesPrice, setSalesPrice] = useState("1,42,00,000");
  const [pricePerSqft, setPricePerSqft] = useState("11,181");
  const [totalPrice, setTotalPrice] = useState("1,42,00,000");
  const [monthlyRent, setMonthlyRent] = useState("35,000");
  const [securityDeposit, setSecurityDeposit] = useState("70,000");
  const [preferredTenant, setPreferredTenant] = useState("Any");
  const [availableFrom, setAvailableFrom] = useState("Immediate");
  const [maintenanceCharges, setMaintenanceCharges] = useState("2,500");
  const [bookingAmount, setBookingAmount] = useState("50,000");
  const [negotiable, setNegotiable] = useState("Yes, sightly negotiable");
  const [priceJustification, setPriceJustification] = useState(
    "Corner apartment with park view, modular kitchen, premium fitting and corner parking"
  );

  // Step 5: Amenities
  const [amenitiesList, setAmenitiesList] = useState(AMENITY_ICONS);
  const [selectedAdvantages, setSelectedAdvantages] = useState<string[]>(["well-maintained"]);

  // Step 6: Media
  const [activeMediaFilter, setActiveMediaFilter] = useState("All Media");
  const [uploadedPhotos, setUploadedPhotos] = useState<UploadedPhotoItem[]>([
    { id: "1", tag: "01 Exterior View", img: "/images/subtypes/apartment.png" },
    { id: "2", tag: "02 Living Room", img: "/images/properties/luxury-living-room.jpg" },
    { id: "3", tag: "03 Villa Exterior", img: "/images/subtypes/villa.png" },
    { id: "4", tag: "04 Penthouse View", img: "/images/subtypes/penthouse.png" },
    { id: "5", tag: "05 Master Suite", img: "/images/subtypes/duplex.png" },
  ]);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string>("1");
  const [uploadedVideo, setUploadedVideo] = useState<{ name: string; size: string; url?: string } | null>(null);
  const [uploadedTour, setUploadedTour] = useState<{ name: string; size?: string } | null>(null);
  const [uploadedFloorPlan, setUploadedFloorPlan] = useState<{ name: string; url?: string } | null>(null);
  const [uploadedBrochure, setUploadedBrochure] = useState<{ name: string; size?: string } | null>(null);

  // Step 7: Preview States
  const [propertyHighlights, setPropertyHighlights] = useState<string[]>([
    "Park Facing",
    "Gated Society",
    "Ready To Move",
    "Corner Property",
  ]);
  const [customHighlight, setCustomHighlight] = useState("");
  const [seoKeywords, setSeoKeywords] = useState<string[]>([
    "3 BHK",
    "Noida",
    "Sector 150",
    "Flat for Sales",
  ]);
  const [customKeyword, setCustomKeyword] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  // 1. Hydrate a specific draft when ?draft=<id> is provided (never overwrite fresh "New Property")
  useEffect(() => {
    if (isEditMode || !resumeDraftId) return;
    try {
      const drafts = getSavedPropertyDrafts();
      const d = drafts.find((item) => item.draftId === resumeDraftId || item.id === resumeDraftId);
      if (!d) return;

      setActiveDraftId(d.draftId ?? resumeDraftId);
      if (d.sellerRole) setSellerRole(d.sellerRole);
      if (d.agencyName) setAgencyName(d.agencyName);
      if (d.reraNumber) setReraNumber(d.reraNumber);
      if (d.monthlyRent) setMonthlyRent(d.monthlyRent);
      if (d.securityDeposit) setSecurityDeposit(d.securityDeposit);
      if (d.preferredTenant) setPreferredTenant(d.preferredTenant);
      if (d.availableFrom) setAvailableFrom(d.availableFrom);
      if (d.propertyType) setPropertyType(d.propertyType);
      if (d.propertyCategory) setPropertyCategory(d.propertyCategory);
      if (d.societyName) setSocietyName(d.societyName);
      if (d.selectedSubtype) setSelectedSubtype(d.selectedSubtype);
      if (d.locationSearch) setLocationSearch(d.locationSearch);
      if (d.selectedCity) setSelectedCity(d.selectedCity);
      if (d.selectedLocality) setSelectedLocality(d.selectedLocality);
      if (d.towerBlock) setTowerBlock(d.towerBlock);
      if (d.pinCode) setPinCode(d.pinCode);
      if (d.fullAddress) setFullAddress(d.fullAddress);
      if (d.bhk) setBhk(d.bhk);
      if (d.builtUpArea) setBuiltUpArea(d.builtUpArea);
      if (d.floorNumber) setFloorNumber(d.floorNumber);
      if (d.totalFloor) setTotalFloor(d.totalFloor);
      if (d.constructionStatus) setConstructionStatus(d.constructionStatus);
      if (d.aboutDescription) setAboutDescription(d.aboutDescription);
      if (d.furnishType) setFurnishType(d.furnishType);
      if (d.facing) setFacing(d.facing);
      if (d.inclusions) setInclusions(d.inclusions);
      if (d.floorPlanCounts) setFloorPlanCounts(d.floorPlanCounts);
      if (d.salesPrice) setSalesPrice(d.salesPrice);
      if (d.totalPrice) setTotalPrice(d.totalPrice);
      if (d.maintenanceCharges) setMaintenanceCharges(d.maintenanceCharges);
      if (d.bookingAmount) setBookingAmount(d.bookingAmount);
      if (d.negotiable) setNegotiable(d.negotiable);
      if (d.priceJustification) setPriceJustification(d.priceJustification);
      if (d.selectedAmenityIds) {
        setAmenitiesList((prev) =>
          prev.map((a) => ({ ...a, selected: d.selectedAmenityIds!.includes(a.id) }))
        );
      }
      if (d.selectedAdvantages) setSelectedAdvantages(d.selectedAdvantages);
      if (d.propertyHighlights) setPropertyHighlights(d.propertyHighlights);
      if (d.seoKeywords) setSeoKeywords(d.seoKeywords);
      if (d.currentStep && typeof d.currentStep === "number") setCurrentStep(d.currentStep);
    } catch (e) {
      console.warn("Could not load draft from localStorage", e);
    }
  }, [isEditMode, resumeDraftId]);

  // 1b. Hydrate form when editing an existing property from API (?edit=<id>)
  useEffect(() => {
    const prop = editDetailQuery.data;
    if (!isEditMode || !prop) return;

    const primaryVariant = prop.variants?.[0] || prop.variant;
    if (prop.transactionType === "RENT") setPropertyCategory("Rent");
    else if (prop.transactionType === "SALE") setPropertyCategory("Sell");

    if (prop.propertyStatus) {
      setConstructionStatus(
        prop.propertyStatus === "READY_TO_MOVE" ? "Ready to Move" : "Under Construction"
      );
    }
    if (prop.city) setSelectedCity(prop.city);
    if (prop.pincode) setPinCode(prop.pincode);
    if (prop.addressLine) {
      setSocietyName(prop.addressLine);
      setFullAddress(prop.addressLine);
    }
    if (prop.description) setAboutDescription(prop.description);
    if (primaryVariant?.bedrooms) setBhk(`${primaryVariant.bedrooms} BHK`);
    if (primaryVariant?.bathrooms) {
      setFloorPlanCounts((prev) => ({ ...prev, Bathrooms: primaryVariant.bathrooms! }));
    }
    if (primaryVariant?.totalArea) setBuiltUpArea(String(primaryVariant.totalArea));
    if (primaryVariant?.price) {
      const formattedPrice = Number(primaryVariant.price).toLocaleString("en-IN");
      if (prop.transactionType === "RENT") {
        setMonthlyRent(formattedPrice);
      }
      setTotalPrice(formattedPrice);
      setSalesPrice(formattedPrice);
    }
    if (primaryVariant?.furnishingStatus) {
      setFurnishType(
        primaryVariant.furnishingStatus === "FURNISHED"
          ? "Fully Furnished"
          : primaryVariant.furnishingStatus === "SEMI_FURNISHED"
            ? "Semi-Furnished"
            : "Unfurnished"
      );
    }
  }, [isEditMode, editDetailQuery.data]);

  // 2. Auto-Calculate Price Per Sq.Ft whenever Total Price or Built-up Area changes
  useEffect(() => {
    const cleanPrice = parseInt(totalPrice.replace(/[^\d]/g, ""), 10);
    const cleanArea = parseInt(builtUpArea.replace(/[^\d]/g, ""), 10);
    if (!isNaN(cleanPrice) && !isNaN(cleanArea) && cleanArea > 0) {
      const perSqft = Math.round(cleanPrice / cleanArea);
      setPricePerSqft(perSqft.toLocaleString("en-IN"));
    }
  }, [totalPrice, builtUpArea]);

  // Photo Upload Handler
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const files = Array.from(e.target.files);
    const newPhotos = files.map((file, idx) => ({
      id: `upload-${Date.now()}-${idx}`,
      tag: `0${uploadedPhotos.length + idx + 1} ${file.name.slice(0, 14)}`,
      img: URL.createObjectURL(file),
      file,
    }));
    setUploadedPhotos((prev) => [...prev, ...newPhotos]);
    toast.success(`${files.length} photo(s) added successfully!`);
  };

  const handleRemovePhoto = (id: string) => {
    setUploadedPhotos((prev) => prev.filter((p) => p.id !== id));
    if (selectedPhotoId === id) {
      const remaining = uploadedPhotos.filter((p) => p.id !== id);
      setSelectedPhotoId(remaining[0]?.id || "");
    }
    toast.success("Photo removed");
  };

  const handleSetCoverPhoto = (id: string) => {
    const photoToCover = uploadedPhotos.find((p) => p.id === id);
    if (!photoToCover) return;
    const remaining = uploadedPhotos.filter((p) => p.id !== id);
    setUploadedPhotos([photoToCover, ...remaining]);
    setSelectedPhotoId(photoToCover.id);
    toast.success("Cover photo updated!");
  };

  const handleTriggerReplacePhoto = (id: string) => {
    setSelectedPhotoId(id);
    replacePhotoInputRef.current?.click();
  };

  const handleReplacePhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    const newUrl = URL.createObjectURL(file);
    setUploadedPhotos((prev) =>
      prev.map((p) =>
        p.id === selectedPhotoId
          ? { ...p, img: newUrl, tag: `${p.tag.slice(0, 3)} ${file.name.slice(0, 14)}`, file }
          : p
      )
    );
    toast.success("Photo replaced successfully!");
  };

  const handleDeleteSelectedPhoto = () => {
    if (!selectedPhotoId) return;
    handleRemovePhoto(selectedPhotoId);
  };

  // Video Upload Handler
  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!can("video.upload")) {
      toast.error("You do not have permission to upload videos.");
      e.target.value = "";
      return;
    }
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    setUploadedVideo({
      name: file.name,
      size: `${sizeMb} MB`,
      url: URL.createObjectURL(file),
    });
    toast.success("Video tour uploaded successfully!");
  };

  // 360 Tour Upload Handler
  const handleTourUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    setUploadedTour({
      name: file.name,
      size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
    });
    toast.success("360° Virtual Tour uploaded successfully!");
  };

  // Floor Plan Upload Handler
  const handleFloorPlanUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    setUploadedFloorPlan({
      name: file.name,
      url: URL.createObjectURL(file),
    });
    toast.success("Floor plan uploaded successfully!");
  };

  // Brochure Upload Handler
  const handleBrochureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    setUploadedBrochure({
      name: file.name,
      size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
    });
    toast.success("Brochure PDF uploaded successfully!");
  };

  // AI Description Generator
  const handleGenerateAiDescription = () => {
    const generated = `Presenting a premium ${bhk} ${selectedSubtype} located in ${societyName || "Sector 103, Noida Extension"
      }. This beautiful home faces ${facing} direction and is situated on ${floorNumber} of an elegant ${totalFloor} building. Spread over a generous super built-up area of ${builtUpArea} sq.ft, the home is ${furnishType.toLowerCase()} with high-end modular fittings, spacious sunlit balconies, and 24x7 security. A ready-to-move sanctuary perfect for modern family living.`;
    setAboutDescription(generated);
    toast.success("AI description generated!");
  };

  const ALL_HIGHLIGHTS = [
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

  const POPULAR_KEYWORDS = [
    "3 BHK",
    "Noida",
    "Sector 150",
    "Flat for Sales",
    "New Launch",
    "Premium Society",
    "Affordable house",
  ];

  const toggleHighlight = (item: string) => {
    setPropertyHighlights((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const handleAddCustomHighlight = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customHighlight.trim()) return;
    if (!propertyHighlights.includes(customHighlight.trim())) {
      setPropertyHighlights((prev) => [...prev, customHighlight.trim()]);
    }
    setCustomHighlight("");
  };

  const toggleKeyword = (item: string) => {
    setSeoKeywords((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const handleAddCustomKeyword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customKeyword.trim()) return;
    if (!seoKeywords.includes(customKeyword.trim())) {
      setSeoKeywords((prev) => [...prev, customKeyword.trim()]);
    }
    setCustomKeyword("");
  };

  const currentSubtypes =
    propertyType === "Residential"
      ? RESIDENTIAL_SUBTYPES
      : propertyType === "Commercial"
        ? COMMERCIAL_SUBTYPES
        : PLOT_SUBTYPES;

  // Validation function per step
  const validateStep = (step: number): boolean => {
    if (step === 1) {
      if (!societyName.trim()) {
        toast.error("Please enter the Project or Society name.");
        return false;
      }
      if (!selectedSubtype) {
        toast.error("Please select a Property Type.");
        return false;
      }
      return true;
    }

    if (step === 2) {
      if (!selectedCity.trim()) {
        toast.error("Please select a City.");
        return false;
      }
      if (!selectedLocality.trim()) {
        toast.error("Please enter the Locality.");
        return false;
      }
      if (!pinCode.trim() || pinCode.replace(/\D/g, "").length !== 6) {
        toast.error("Please enter a valid 6-digit Pincode.");
        return false;
      }
      return true;
    }

    if (step === 3) {
      const areaNum = parseInt(builtUpArea.replace(/[^\d]/g, ""), 10);
      if (isNaN(areaNum) || areaNum <= 0) {
        toast.error("Please enter a valid Built-up Area (sq.ft).");
        return false;
      }
      if (!aboutDescription.trim() || aboutDescription.trim().length < 15) {
        toast.error("Please provide a short description about the property.");
        return false;
      }
      return true;
    }

    if (step === 4) {
      const activePriceRaw = propertyCategory === "Sell" ? totalPrice : monthlyRent;
      const cleanPrice = activePriceRaw.replace(/[^\d]/g, "");
      if (!cleanPrice || parseInt(cleanPrice, 10) <= 0) {
        toast.error(
          propertyCategory === "Sell"
            ? "Please enter the Total / Expected Price."
            : "Please enter the Monthly Rent."
        );
        return false;
      }
      return true;
    }

    if (step === 5) {
      const selectedCount = amenitiesList.filter((a) => a.selected).length;
      if (selectedCount === 0) {
        toast.error("Please select at least 1 amenity.");
        return false;
      }
      return true;
    }

    return true;
  };

  const buildPropertyPayload = (): CreatePropertyInput => {
    const activePriceRaw = propertyCategory === "Sell" ? totalPrice : monthlyRent;
    const cleanPrice = parseInt(activePriceRaw.replace(/[^\d]/g, ""), 10) || 12000000;
    const cleanArea = parseInt(builtUpArea.replace(/[^\d]/g, ""), 10) || 1500;
    const cleanRate = Math.round(cleanPrice / (cleanArea || 1));

    return {
      title: `${bhk} ${selectedSubtype} in ${societyName || selectedLocality}`,
      description:
        aboutDescription ||
        `${bhk} luxury ${selectedSubtype} located at ${selectedLocality}, ${selectedCity}.`,
      transactionType: propertyCategory === "Rent" ? "RENT" : "SALE",
      propertyType: selectedSubtype
        ? selectedSubtype.toUpperCase().replace(/\s+/g, "_")
        : "APARTMENT",
      propertyStatus: constructionStatus.toLowerCase().includes("ready")
        ? "READY_TO_MOVE"
        : "UNDER_CONSTRUCTION",
      city: selectedCity || "Noida",
      state: "Uttar Pradesh",
      pincode: pinCode.replace(/\D/g, "") || "201301",
      addressLine: `${towerBlock ? `Tower ${towerBlock}, ` : ""}${societyName || selectedLocality}`,
      variants: [
        {
          variantName: `${bhk} ${selectedSubtype}`,
          bedrooms: parseInt(bhk, 10) || 3,
          bathrooms: floorPlanCounts["Bathrooms"] || 2,
          price: cleanPrice,
          pricePerSqft: cleanRate,
          totalArea: cleanArea,
          totalAreaUnit: "SQ_FT",
          furnishingStatus:
            furnishType === "Fully Furnished"
              ? "FURNISHED"
              : furnishType === "Semi-Furnished"
                ? "SEMI_FURNISHED"
                : "UNFURNISHED",
          availabilityStatus: "AVAILABLE",
        },
      ],
    };
  };

  const handleNext = async () => {
    const requiredAction = isEditMode ? "property.update" : "property.create";
    if (!can(requiredAction)) {
      toast.error(
        isEditMode
          ? "You do not have permission to update properties."
          : "You do not have permission to create properties."
      );
      return;
    }
    if (!validateStep(currentStep) || isSubmitting) return;

    if (currentStep < 7) {
      setCurrentStep((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const payload = buildPropertyPayload();
    setIsSubmitting(true);

    try {
      const response =
        isEditMode && editId
          ? await updateProperty.mutateAsync({ id: editId, payload })
          : await createProperty.mutateAsync(payload);

      const savedPropertyId = response?.data?.id || editId;
      const filesToUpload = uploadedPhotos.filter((photo) => Boolean(photo.file));

      if (savedPropertyId && filesToUpload.length > 0) {
        const formData = new FormData();
        filesToUpload.forEach((photo) => {
          if (photo.file) formData.append("images", photo.file);
        });

        try {
          await uploadImages.mutateAsync({ propertyId: savedPropertyId, formData });
        } catch {
          toast.error("Property saved, but some images could not be uploaded.");
        }
      }

      if (!isEditMode && activeDraftId) {
        deletePropertyDraft(activeDraftId);
        setActiveDraftId(null);
      }

      toast.success(
        isEditMode
          ? "Property updated successfully!"
          : "Listing published successfully! It is now under review."
      );
      setIsSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } }; message?: string };
      const errorMessage =
        apiErr?.response?.data?.message ||
        apiErr?.message ||
        "Could not publish property. Please try again.";
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      onCancel();
    }
  };

  const handleStepClick = (targetStep: number) => {
    if (targetStep < currentStep) {
      setCurrentStep(targetStep);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (targetStep > currentStep) {
      // Validate up to target
      let canJump = true;
      for (let s = currentStep; s < targetStep; s++) {
        if (!validateStep(s)) {
          canJump = false;
          break;
        }
      }
      if (canJump) {
        setCurrentStep(targetStep);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  };

  const handleSaveDraft = () => {
    if (!can("property.create")) {
      toast.error("You do not have permission to create properties.");
      return;
    }
    try {
      const draftData: PropertyDraft = {
        sellerRole,
        agencyName,
        reraNumber,
        propertyType,
        propertyCategory,
        monthlyRent,
        securityDeposit,
        preferredTenant,
        availableFrom,
        societyName,
        selectedSubtype,
        locationSearch,
        selectedCity,
        selectedLocality,
        towerBlock,
        pinCode,
        fullAddress,
        bhk,
        builtUpArea,
        floorNumber,
        totalFloor,
        constructionStatus,
        aboutDescription,
        furnishType,
        facing,
        inclusions,
        floorPlanCounts,
        salesPrice,
        pricePerSqft,
        totalPrice,
        maintenanceCharges,
        bookingAmount,
        negotiable,
        priceJustification,
        selectedAmenityIds: amenitiesList.filter((a) => a.selected).map((a) => a.id),
        selectedAdvantages,
        propertyHighlights,
        seoKeywords,
        currentStep,
        savedAt: new Date().toISOString(),
      };
      const savedDraft = savePropertyDraft({
        ...draftData,
        draftId: activeDraftId ?? undefined,
      });
      setActiveDraftId(savedDraft.draftId ?? null);
      toast.success("Draft saved! You can view all drafts under Drafts.");
    } catch {
      toast.error("Could not save draft");
    }
  };

  const updateInclusionCount = (key: string, delta: number) => {
    setInclusions((prev) => ({
      ...prev,
      [key]: Math.max(0, (prev[key] || 0) + delta),
    }));
  };

  return (
    <div className="space-y-6 font-jakarta pb-12">
      {/* 1. Top Banner: Title + Need Help Guide Box (Figma 1:1) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center">
          <div className="w-1.5 h-11 bg-[#1865F2] rounded-full mr-3.5 shrink-0" />
          <div>
            <h2 className="text-[20px] sm:text-[22px] font-bold text-[#0B132B] tracking-tight">
              {isEditMode ? "Edit Property" : "Post a Property"}
            </h2>
            <p className="text-xs sm:text-[13px] text-slate-500 mt-0.5">
              {isEditMode && editDetailQuery.isLoading
                ? "Loading saved property details..."
                : "List your property in a few simple steps. It only takes 2-3 minutes"}
            </p>
          </div>
        </div>

        {/* Need Help Box */}
        <div className="flex items-center gap-3 bg-slate-50/70 border border-slate-200 rounded-2xl p-3 shrink-0">
          <div className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-800 shrink-0 shadow-2xs">
            <Headphones size={20} strokeWidth={2.2} />
          </div>
          <div>
            <h5 className="text-[12px] font-bold text-[#0B132B]">Need Help?</h5>
            <p className="text-[10.5px] text-slate-500 leading-tight">
              Get step-by-step guidance to create the best listing .
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowHelpGuide((prev) => !prev)}
            className="ml-2 px-3.5 py-1.5 rounded-lg border border-slate-300 hover:border-[#1865F2] text-[11px] font-semibold text-[#1865F2] bg-white transition-colors cursor-pointer whitespace-nowrap shadow-2xs"
          >
            {showHelpGuide ? "Hide Help Guide" : "View Help Guide ➔"}
          </button>
        </div>
      </div>

      {showHelpGuide && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 sm:p-5 text-xs text-slate-700 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-[#0B132B]">Quick Guide: Posting a Great Listing</h4>
            <button
              type="button"
              onClick={() => setShowHelpGuide(false)}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11.5px] text-slate-600 list-disc pl-4">
            <li>Enter exact Society/Project name, City, Locality, and 6-digit Pincode.</li>
            <li>Upload clear exterior and interior photos (first photo becomes Cover).</li>
            <li>Use <strong>Save as Draft</strong> anytime — multiple drafts are saved separately.</li>
            <li>Review all details in Step 7 before clicking Publish / Update Listing.</li>
          </ul>
        </div>
      )}

      {!isWorkspaceVerified && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-900">
            <Clock size={16} className="text-amber-600 shrink-0" />
            <span>
              <strong>Verification pending ({workspace?.verificationStatus}):</strong>{" "}
              You can save drafts now, and publishing a listing requires verification.
            </span>
          </div>
          <Link
            href={kycPath}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors shrink-0 self-start sm:self-auto"
          >
            <span>Complete KYC</span>
            <ArrowRight size={13} />
          </Link>
        </div>
      )}

      {/* 2. 7-Step Stepper Progress Bar (Figma 1:1) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 sm:px-8 shadow-2xs">
        <div className="flex items-center justify-between overflow-x-auto no-scrollbar py-1">
          {STEPPER.map((st, idx) => {
            const isCurrent = currentStep === st.num;

            return (
              <div key={st.num} className="flex items-center flex-1 last:flex-none">
                <button
                  type="button"
                  onClick={() => handleStepClick(st.num)}
                  className="flex items-center gap-2.5 shrink-0 group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full bg-[#1865F2] text-white flex items-center justify-center font-bold text-xs shadow-xs transition-transform group-hover:scale-105 shrink-0">
                    {st.num}
                  </div>
                  <span
                    className={`text-[13px] font-semibold whitespace-nowrap ${isCurrent ? "text-[#0B132B] font-bold" : "text-slate-700 font-medium"
                      }`}
                  >
                    {st.label}
                  </span>
                </button>

                {/* Connecting Line */}
                {idx < STEPPER.length - 1 && (
                  <div className="h-[1.5px] bg-slate-200 flex-1 mx-3 min-w-[16px] max-w-[80px]" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ==================== STEP 1: BASIC (Figma 1:1) ==================== */}
      {currentStep === 1 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
          <div>
            <h3 className="text-[17px] sm:text-[18px] font-bold text-[#0B132B]">
              1. Property Basics
            </h3>
            <p className="text-xs sm:text-[13px] text-slate-400 mt-0.5">
              Start with the basic property information.
            </p>
          </div>

          {/* Row 0: Seller Role / Posting As */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              I am posting as <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: "Owner", label: "Individual Owner", desc: "Property owned by me", icon: User },
                { id: "Agent/Broker", label: "Broker / Agent", desc: "Certified real estate agent", icon: Building2 },
                { id: "Builder/Developer", label: "Builder / Developer", desc: "Direct project developer", icon: Building },
              ].map((role) => {
                const Icon = role.icon;
                const isSelected = sellerRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setSellerRole(role.id as any)}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${isSelected
                        ? "border-2 border-[#1865F2] bg-[#EAF2FF] shadow-2xs"
                        : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${isSelected ? "bg-[#1865F2] text-white" : "bg-slate-100 text-slate-600"
                        }`}
                    >
                      <Icon size={17} />
                    </div>
                    <div>
                      <span className={`block text-xs font-bold ${isSelected ? "text-[#1865F2]" : "text-slate-800"}`}>
                        {role.label}
                      </span>
                      <span className="block text-[11px] text-slate-400 font-normal">
                        {role.desc}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {(sellerRole === "Agent/Broker" || sellerRole === "Builder/Developer") && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 pt-3 border-t border-slate-100 animate-in fade-in duration-200">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {sellerRole === "Agent/Broker" ? "Agency / Firm Name" : "Developer / Company Name"}
                  </label>
                  <input
                    type="text"
                    placeholder={sellerRole === "Agent/Broker" ? "e.g. Apex Realty" : "e.g. Max Estates"}
                    value={agencyName}
                    onChange={(e) => setAgencyName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    RERA Registration Number (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. UPRERAAGT12345"
                    value={reraNumber}
                    onChange={(e) => setReraNumber(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Row 1: Property Type & Property Category */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-1">
            {/* Property Type (Left) */}
            <div className="lg:col-span-7">
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Property Type <span className="text-rose-500">*</span>
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                {[
                  { id: "All", label: "All", icon: MapPin },
                  { id: "Residential", label: "Residential", icon: Building2 },
                  { id: "Commercial", label: "Commercial", icon: Store },
                  { id: "Plot/Land", label: "Plot/Land", icon: Compass },
                ].map((item) => {
                  const Icon = item.icon;
                  const isSelected = propertyType === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (item.id !== "All") {
                          setPropertyType(item.id as any);
                          const list =
                            item.id === "Residential"
                              ? RESIDENTIAL_SUBTYPES
                              : item.id === "Commercial"
                                ? COMMERCIAL_SUBTYPES
                                : PLOT_SUBTYPES;
                          if (list[0]) setSelectedSubtype(list[0].label);
                        }
                      }}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all border flex items-center gap-2 cursor-pointer ${isSelected
                          ? "border-2 border-[#1865F2] bg-[#EAF2FF] text-[#1865F2] shadow-2xs font-bold"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                        }`}
                    >
                      <Icon size={14} className={isSelected ? "text-[#1865F2]" : "text-slate-500"} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Property Category (Right) */}
            <div className="lg:col-span-5">
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Property Category <span className="text-rose-500">*</span>
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                {[
                  { id: "Sell", label: "Sell", icon: Home },
                  { id: "Rent", label: "Rent", icon: Building },
                  { id: "PG/Co-Living", label: "PG/Co-Living", icon: Users },
                ].map((item) => {
                  const Icon = item.icon;
                  const isSelected = propertyCategory === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPropertyCategory(item.id as any)}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all border flex items-center gap-2 cursor-pointer ${isSelected
                          ? "border-2 border-[#1865F2] bg-[#EAF2FF] text-[#1865F2] shadow-2xs font-bold"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                        }`}
                    >
                      <Icon size={14} className={isSelected ? "text-[#1865F2]" : "text-slate-500"} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Row 2: Society Name & Listed Type */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Society name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="Project or Society name"
                value={societyName}
                onChange={(e) => setSocietyName(e.target.value)}
                className="w-full h-11 px-4 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] shadow-2xs bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Listed Type <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white shadow-2xs">
                <User size={15} className="text-slate-500 mr-2.5 shrink-0" />
                <input
                  type="text"
                  readOnly
                  value={listedUserName}
                  className="w-full text-xs font-semibold text-slate-800 bg-transparent focus:outline-none cursor-default"
                />
                <Lock size={14} className="text-slate-400 shrink-0" />
              </div>
            </div>
          </div>

          {/* Row 3: Property Type Subtypes (8 cards matching Figma) */}
          <div className="pt-2">
            <label className="block text-xs font-bold text-slate-700 mb-3">
              Property Type <span className="text-rose-500">*</span>
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 sm:gap-3.5">
              {currentSubtypes.map((sub) => {
                const isSelected = selectedSubtype === sub.label;

                return (
                  <div
                    key={sub.id}
                    onClick={() => setSelectedSubtype(sub.label)}
                    className={`rounded-xl border overflow-hidden transition-all cursor-pointer group bg-white shadow-2xs ${isSelected
                        ? "border-2 border-[#1865F2] ring-2 ring-blue-100/60"
                        : "border-slate-200 hover:border-slate-300"
                      }`}
                  >
                    <div className="relative h-20 sm:h-22 w-full overflow-hidden bg-slate-100">
                      <Image
                        src={sub.img}
                        alt={sub.label}
                        fill
                        sizes="(max-width: 640px) 50vw, 180px"
                        className="object-cover group-hover:scale-105 transition-transform duration-200"
                        onError={(e) => {
                          (e.target as any).src = "/images/subtypes/apartment.png";
                        }}
                      />
                    </div>
                    <div className="p-2 text-center bg-white">
                      <span
                        className={`block text-[11px] truncate leading-tight ${isSelected ? "font-bold text-[#1865F2]" : "font-medium text-slate-700"
                          }`}
                      >
                        {sub.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Row 4: Bottom Action Bar inside Card (Figma 1:1) */}
          <div className="pt-6 border-t border-slate-100 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={handlePrev}
              className="px-7 py-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <span>← Cancel</span>
            </button>

            <div className="flex items-center gap-3">
              <Can action="property.create">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="px-6 py-2.5 rounded-xl border border-blue-200 bg-[#EAF2FF] hover:bg-blue-100/80 text-xs font-bold text-[#1865F2] transition-colors cursor-pointer flex items-center gap-2 shadow-2xs"
                >
                  <FileText size={15} className="text-[#1865F2]" />
                  <span>Save as Draft</span>
                </button>
              </Can>

              <Can action="property.create">
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-8 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center gap-2 active:scale-98"
                >
                  <span>Save & Continue</span>
                  <span>→</span>
                </button>
              </Can>
            </div>
          </div>
        </div>
      )}

      {/* ==================== STEP 2: LOCATION ==================== */}
      {currentStep === 2 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
          <div>
            <h3 className="text-[17px] font-bold text-[#0B132B]">
              2. Location
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Where is your property location? Add the exact location so buyers can find your property easily.
            </p>
          </div>

          {/* Search Box */}
          <div className="relative flex items-center border border-slate-200 rounded-xl px-4 py-2.5 bg-white shadow-2xs focus-within:border-[#1865F2]">
            <Search size={16} className="text-slate-400 mr-2 shrink-0" />
            <input
              type="text"
              value={locationSearch}
              onChange={(e) => setLocationSearch(e.target.value)}
              placeholder="Search property location"
              className="w-full text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
            {locationSearch && (
              <button
                type="button"
                onClick={() => setLocationSearch("")}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {/* Popular Locations Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            <span className="text-[11px] text-slate-400 font-medium shrink-0">
              Popular locations
            </span>
            {[
              "Greater Noida West",
              "Noida Extension",
              "Sector 1",
              "Sector 4",
              "Sector 10",
              "Tech Zone 4",
              "Gaur City",
              "Noida",
            ].map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => {
                  setLocationSearch(loc);
                  setSelectedLocality(loc);
                  if (loc.toLowerCase().includes("greater noida")) setSelectedCity("Greater Noida");
                  else if (loc.toLowerCase().includes("noida")) setSelectedCity("Noida");
                }}
                className={`px-3 py-1 rounded-full text-[11px] font-medium border transition-colors shrink-0 cursor-pointer ${locationSearch.includes(loc)
                    ? "bg-[#1865F2] text-white border-[#1865F2]"
                    : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                  }`}
              >
                {loc}
              </button>
            ))}
          </div>

          {/* Map & Form Grid (Screenshot 1:1) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
            {/* Map View Box (Span 7) */}
            <div className="lg:col-span-7 relative h-[300px] sm:h-[340px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              <Image
                src="/temp_check_img2.jpg"
                alt="Map View"
                fill
                sizes="(max-width: 1024px) 100vw, 60vw"
                className="object-cover"
                onError={(e) => {
                  (e.target as any).src = "/banner/price_trends.png";
                }}
              />

              {/* Pin Tooltip */}
              <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-[10px] font-bold text-slate-800 shadow-md">
                  Drag the pin to adjust the exact location
                </div>
                <div className="w-8 h-8 rounded-full bg-[#1865F2] text-white flex items-center justify-center border-2 border-white shadow-lg mt-1">
                  <MapPin size={16} />
                </div>
              </div>

              {/* Map / Satellite Toggle */}
              <div className="absolute bottom-3 right-3 flex items-center rounded-xl bg-white/95 border border-slate-200 p-0.5 shadow-md text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setMapMode("map")}
                  className={`px-3 py-1 rounded-lg transition-colors ${mapMode === "map" ? "bg-[#1865F2] text-white" : "text-slate-600"
                    }`}
                >
                  Map View
                </button>
                <button
                  type="button"
                  onClick={() => setMapMode("satellite")}
                  className={`px-3 py-1 rounded-lg transition-colors ${mapMode === "satellite" ? "bg-[#1865F2] text-white" : "text-slate-600"
                    }`}
                >
                  Satellite View
                </button>
              </div>
            </div>

            {/* Form Inputs (Span 5) */}
            <div className="lg:col-span-5 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    City <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white shadow-2xs"
                  >
                    <option value="Greater Noida">Greater Noida</option>
                    <option value="Noida">Noida</option>
                    <option value="Gurugram">Gurugram</option>
                    <option value="Delhi">Delhi</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Locality/Sector <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={selectedLocality}
                    onChange={(e) => setSelectedLocality(e.target.value)}
                    placeholder="e.g. Noida Extension"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white shadow-2xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Tower/ Block
                  </label>
                  <input
                    type="text"
                    value={towerBlock}
                    onChange={(e) => setTowerBlock(e.target.value)}
                    placeholder="e.g. Tower A"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Pin Code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="6-digit pincode"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white shadow-2xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Full Address (Optional)
                </label>
                <input
                  type="text"
                  value={fullAddress}
                  onChange={(e) => setFullAddress(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] shadow-2xs"
                />
              </div>

              {/* Pin Helper Box */}
              <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 flex items-center gap-2.5">
                <MapPin size={18} className="text-[#1865F2] shrink-0" />
                <div>
                  <h6 className="text-[11.5px] font-bold text-[#1865F2]">
                    Pin Your Property on the Map
                  </h6>
                  <p className="text-[10px] text-slate-500">
                    Drag the pin to the exact location of your property.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== STEP 3: DETAILS (EXACT FIGMA 1:1) ==================== */}
      {currentStep === 3 && (
        <div className="space-y-4">
          {/* 1. Top Configuration & Specs Row Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                  Construction Status <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {["1 BHK", "2 BHK", "3 BHK", "4 BHK", "5+ BHK"].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setBhk(val)}
                      className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-bold border transition-colors whitespace-nowrap cursor-pointer ${bhk === val
                          ? "bg-[#EAF2FF] text-[#1865F2] border-[#1865F2]"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                        }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                  Build up Area <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden h-9 shadow-2xs bg-white">
                  <input
                    type="text"
                    value={builtUpArea}
                    onChange={(e) => setBuiltUpArea(e.target.value)}
                    className="w-full px-2.5 text-xs text-slate-800 focus:outline-none"
                  />
                  <div className="relative border-l border-slate-200 h-full flex items-center bg-slate-50 px-2 text-[11px] text-slate-600 font-medium">
                    <span>Sq.ft.</span>
                    <ChevronDown size={11} className="ml-1 text-slate-400" />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                  Floor number <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={floorNumber}
                    onChange={(e) => setFloorNumber(e.target.value)}
                    className="w-full h-9 pl-3 pr-7 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white appearance-none cursor-pointer focus:outline-none focus:border-[#1865F2] shadow-2xs font-medium"
                  >
                    <option value="1 Floor">1 Floor</option>
                    <option value="2 Floor">2 Floor</option>
                    <option value="3 Floor">3 Floor</option>
                    <option value="4 Floor">4 Floor</option>
                    <option value="5 Floor">5 Floor</option>
                  </select>
                  <ChevronDown
                    size={12}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                  Total floor <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={totalFloor}
                    onChange={(e) => setTotalFloor(e.target.value)}
                    className="w-full h-9 pl-3 pr-7 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white appearance-none cursor-pointer focus:outline-none focus:border-[#1865F2] shadow-2xs font-medium"
                  >
                    <option value="10 Floor">10 Floor</option>
                    <option value="14 Floor">14 Floor</option>
                    <option value="18 Floor">18 Floor</option>
                    <option value="22 Floor">22 Floor</option>
                    <option value="28 Floor">28 Floor</option>
                  </select>
                  <ChevronDown
                    size={12}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                  Construction Status <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center gap-1.5">
                  {["Ready to Move", "Under Construction"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setConstructionStatus(st)}
                      className={`px-3 py-1.5 rounded-lg text-[10.5px] font-bold border transition-colors whitespace-nowrap cursor-pointer ${constructionStatus === st
                          ? "bg-[#EAF2FF] text-[#1865F2] border-[#1865F2]"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                        }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 2. About Property Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-3">
            <div className="flex items-center gap-2 text-[14px] font-bold text-[#0B132B]">
              <span className="w-1 h-4 bg-[#14A0F8] rounded-xs inline-block" />
              <span>About Property</span>
            </div>
            <div className="rounded-xl border border-slate-200 p-4 bg-white relative">
              <div className="text-[12.5px] font-bold text-[#0B132B] mb-1.5">
                Address : Sector 103 , Noida Ext
              </div>
              <textarea
                rows={3}
                value={aboutDescription}
                onChange={(e) => setAboutDescription(e.target.value)}
                className="w-full text-xs text-slate-700 leading-relaxed focus:outline-none resize-none"
              />
              <span className="block text-right text-[11px] text-slate-400 mt-1 font-medium">
                {aboutDescription.length}/500
              </span>
            </div>
          </div>

          {/* 3. Furnish Type, Facing & Inclusions Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center gap-8">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                  Furnish Type <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center gap-1.5">
                  {["Fully Furnished", "Semi-Furnished", "Unfurnished"].map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFurnishType(f)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${furnishType === f
                          ? "bg-[#EAF2FF] text-[#1865F2] border-[#1865F2]"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                        }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                  Facing <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={facing}
                    onChange={(e) => setFacing(e.target.value)}
                    className="h-8.5 pl-3 pr-7 rounded-lg border border-slate-200 text-xs text-slate-800 bg-white appearance-none cursor-pointer focus:outline-none focus:border-[#1865F2] font-medium"
                  >
                    <option value="East">East</option>
                    <option value="North">North</option>
                    <option value="West">West</option>
                    <option value="South">South</option>
                  </select>
                  <ChevronDown
                    size={12}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                </div>
              </div>
            </div>

            {/* Inclusions Unified 7-Column Grid matching Figma 1:1 */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 pt-2">
              {/* Row 1: 7 Items with Steppers */}
              {[
                { key: "ac", label: "AC", iconSrc: "/semifurnished_icon/ac.png" },
                { key: "bed", label: "Bed", iconSrc: "/semifurnished_icon/bed.png" },
                { key: "lift", label: "Lift", iconSrc: "/semifurnished_icon/lift.png" },
                { key: "tv", label: "TV", iconSrc: "/semifurnished_icon/tv.png" },
                { key: "sofa", label: "Sofa", iconSrc: "/semifurnished_icon/sofa.png" },
                { key: "bathroom", label: "AC", iconSrc: "/semifurnished_icon/bathroom.png" },
                { key: "cabinet", label: "Cabinet", iconSrc: "/semifurnished_icon/cabinet.png" },
              ].map((item) => (
                <div
                  key={item.key}
                  className="h-14 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 flex items-center justify-between bg-white hover:border-slate-300 transition-colors shadow-2xs"
                >
                  <div className="w-8 h-8 rounded-full bg-[#EEF4FE] flex items-center justify-center shrink-0">
                    <Image
                      src={item.iconSrc}
                      alt={item.label}
                      width={20}
                      height={20}
                      className="object-contain"
                    />
                  </div>
                  <div className="flex flex-col items-center justify-center flex-1 ml-1 min-w-0">
                    <span className="text-[11px] font-bold text-slate-700 leading-none whitespace-nowrap mb-1">
                      {item.label}
                    </span>
                    <div className="flex items-center gap-1.5 text-xs font-semibold leading-none">
                      <button
                        type="button"
                        onClick={() => updateInclusionCount(item.key, -1)}
                        className="border-0 bg-transparent outline-none p-0 text-slate-400 hover:text-slate-700 cursor-pointer text-xs font-bold leading-none select-none"
                      >
                        -
                      </button>
                      <span className="text-[#1865F2] font-bold text-xs min-w-[10px] text-center leading-none">
                        {inclusions[item.key] || 2}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateInclusionCount(item.key, 1)}
                        className="border-0 bg-transparent outline-none p-0 text-slate-400 hover:text-slate-700 cursor-pointer text-xs font-bold leading-none select-none"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {/* Row 2: 6 Items perfectly aligned with columns 1-6 in the exact same 7-col grid */}
              {[
                { key: "refrigerator", lines: ["Refrigera", "tor"], iconSrc: "/semifurnished_icon/refrigerator.png" },
                { key: "stove", lines: ["Stove"], iconSrc: "/semifurnished_icon/stove.png" },
                { key: "washing", lines: ["Washing", "Machine"], iconSrc: "/semifurnished_icon/washing_machine.png" },
                { key: "dining", lines: ["Dining", "Table"], iconSrc: "/semifurnished_icon/dining_table.png" },
                { key: "microwave", lines: ["Microwave"], iconSrc: "/semifurnished_icon/microwave.png" },
                { key: "power", lines: ["Power", "Backup"], iconSrc: "/semifurnished_icon/power_backup.png" },
              ].map((item) => {
                const isSelected = (inclusions[item.key] ?? 0) > 0;
                return (
                  <div
                    key={item.key}
                    onClick={() => updateInclusionCount(item.key, isSelected ? -1 : 1)}
                    className={`h-14 rounded-lg border px-3 py-1.5 flex items-center gap-2.5 transition-colors cursor-pointer shadow-2xs ${isSelected
                        ? "border-[#1865F2] bg-[#F2F7FF]"
                        : "border-[#E2E8F0] bg-white hover:border-slate-300"
                      }`}
                  >
                    <div className="w-8 h-8 rounded-full bg-[#EEF4FE] flex items-center justify-center shrink-0">
                      <Image
                        src={item.iconSrc}
                        alt={item.lines.join(" ")}
                        width={20}
                        height={20}
                        className="object-contain"
                      />
                    </div>
                    <div className="flex flex-col justify-center min-w-0 text-[11px] font-bold text-slate-700 leading-tight">
                      {item.lines.map((line, idx) => (
                        <span key={idx} className="block leading-tight">
                          {line}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. Floor Plan Card (Figma 1:1) */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-2 text-[14px] font-bold text-[#0B132B]">
              <span className="w-1 h-4 bg-[#14A0F8] rounded-xs inline-block" />
              <span>Floor Plan</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              {[
                "Living Room",
                "Modular Kitchen",
                "Bedrooms",
                "Bathrooms",
                "Balconies",
              ].map((fp) => (
                <div key={fp} className="space-y-1.5">
                  <label className="block text-[11px] font-bold text-slate-700">
                    {fp} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      value={floorPlanCounts[fp] || 1}
                      onChange={(e) =>
                        setFloorPlanCounts((prev) => ({
                          ...prev,
                          [fp]: parseInt(e.target.value, 10),
                        }))
                      }
                      className="w-full h-9 pl-3 pr-7 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white appearance-none cursor-pointer focus:outline-none focus:border-[#1865F2] shadow-2xs font-medium"
                    >
                      <option value={1}>1</option>
                      <option value={2}>2</option>
                      <option value={3}>3</option>
                      <option value={4}>4</option>
                      <option value={5}>5</option>
                    </select>
                    <ChevronDown
                      size={12}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 5. Key Highlights Card (Figma 1:1) */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-2 text-[14px] font-bold text-[#0B132B]">
              <span className="w-1 h-4 bg-[#14A0F8] rounded-xs inline-block" />
              <span>Key Highlights</span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-1">
              {/* Left Column Checklist */}
              <div className="lg:col-span-7 space-y-3.5">
                {[
                  "Prime Location With Excellent Connectivity",
                  "Well- Ventilated Home With Ample Natural Light",
                  "Modern Design With Premium Fittings",
                  "Vastu Compliant Home",
                ].map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 pb-2.5 border-b border-slate-200"
                  >
                    <Check size={16} className="text-[#1865F2] shrink-0" strokeWidth={2.5} />
                    <span className="text-xs font-semibold text-slate-700">{item}</span>
                  </div>
                ))}
              </div>

              {/* Right Column Checkboxes */}
              <div className="lg:col-span-5 grid grid-cols-2 gap-3.5 content-start">
                {[
                  { id: "gated-1", label: "Gated Society", checked: true },
                  { id: "server", label: "Server Room", checked: true },
                  { id: "corner", label: "Corner Property", checked: false },
                  { id: "vastu", label: "Vastu Compliant", checked: false },
                  { id: "gated-2", label: "Gated Society", checked: true },
                ].map((item) => (
                  <label
                    key={item.id}
                    className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-slate-700 select-none"
                  >
                    <input
                      type="checkbox"
                      defaultChecked={item.checked}
                      className="w-4.5 h-4.5 rounded border-slate-300 text-[#1865F2] focus:ring-0 cursor-pointer"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== STEP 4: PRICE & AVAILABILITY ==================== */}
      {currentStep === 4 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
          <div>
            <h3 className="text-[17px] font-bold text-[#0B132B]">
              4. Price &amp; Availability
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Set the right price for your property. Provide accurate pricing details to attract genuine buyers or tenants.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Box: Listing Price (Conditional for Sell vs Rent) */}
            <div className="rounded-2xl border border-slate-200 p-5 space-y-4">
              <h4 className="text-[13px] font-bold text-[#0B132B]">
                {propertyCategory === "Sell" ? "Sales Pricing" : "Rental Pricing"}
              </h4>

              {propertyCategory === "Sell" ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Sales Price <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative flex items-center">
                        <span className="absolute left-3 text-xs text-slate-400">₹</span>
                        <input
                          type="text"
                          value={salesPrice}
                          onChange={(e) => setSalesPrice(e.target.value)}
                          className="w-full h-10 pl-7 pr-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Price per sq.ft <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative flex items-center">
                        <span className="absolute left-3 text-xs text-slate-400">₹</span>
                        <input
                          type="text"
                          value={pricePerSqft}
                          onChange={(e) => setPricePerSqft(e.target.value)}
                          className="w-full h-10 pl-7 pr-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Total Price <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative flex items-center">
                        <span className="absolute left-3 text-xs text-slate-400">₹</span>
                        <input
                          type="text"
                          value={totalPrice}
                          onChange={(e) => setTotalPrice(e.target.value)}
                          className="w-full h-10 pl-7 pr-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Discount <span className="text-rose-500">*</span>
                      </label>
                      {(() => {
                        const sp = parseInt(salesPrice.replace(/[^\d]/g, ""), 10);
                        const tp = parseInt(totalPrice.replace(/[^\d]/g, ""), 10);
                        const disc =
                          !isNaN(sp) && !isNaN(tp) && sp > tp && sp > 0
                            ? Math.round(((sp - tp) / sp) * 100)
                            : 0;
                        return (
                          <div className="h-10 px-3 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-xs font-extrabold text-rose-600">
                            {disc > 0 ? `${disc}% OFF` : "Standard Price"}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Monthly Rent <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative flex items-center">
                        <span className="absolute left-3 text-xs text-slate-400">₹</span>
                        <input
                          type="text"
                          value={monthlyRent}
                          onChange={(e) => {
                            setMonthlyRent(e.target.value);
                            setTotalPrice(e.target.value);
                          }}
                          className="w-full h-10 pl-7 pr-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Security Deposit <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative flex items-center">
                        <span className="absolute left-3 text-xs text-slate-400">₹</span>
                        <input
                          type="text"
                          value={securityDeposit}
                          onChange={(e) => setSecurityDeposit(e.target.value)}
                          className="w-full h-10 pl-7 pr-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Available From
                      </label>
                      <select
                        value={availableFrom}
                        onChange={(e) => setAvailableFrom(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white"
                      >
                        <option>Immediate</option>
                        <option>Within 15 days</option>
                        <option>Within 30 days</option>
                        <option>Next month</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Preferred Tenant
                      </label>
                      <select
                        value={preferredTenant}
                        onChange={(e) => setPreferredTenant(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white"
                      >
                        <option>Any (Family / Bachelor)</option>
                        <option>Family Only</option>
                        <option>Bachelors Only</option>
                        <option>Company Lease</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {/* Price Suggestion Box */}
              <div className="p-3 rounded-xl bg-[#E6F9F0] border border-[#B3F0D2] flex items-center gap-3">
                <span className="text-lg">📊</span>
                <div>
                  <h5 className="text-[13px] font-extrabold text-[#00A859]">
                    {propertyCategory === "Sell" ? "₹1.15 cr – ₹1.52 cr" : "₹28,000 – ₹42,000 / month"}
                  </h5>
                  <p className="text-[10px] text-slate-600">
                    Typical market range for similar properties in {selectedLocality || "Noida"}
                  </p>
                </div>
              </div>
            </div>

            {/* Right Box: Additional Charges */}
            <div className="rounded-2xl border border-slate-200 p-5 space-y-4">
              <h4 className="text-[13px] font-bold text-[#0B132B]">
                Additional Charges <span className="text-slate-400 font-normal">(Optional)</span>
              </h4>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Maintenance Charges
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2 relative flex items-center">
                    <span className="absolute left-3 text-xs text-slate-400">₹</span>
                    <input
                      type="text"
                      value={maintenanceCharges}
                      onChange={(e) => setMaintenanceCharges(e.target.value)}
                      className="w-full h-10 pl-7 pr-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800"
                    />
                  </div>
                  <select className="h-10 px-2 rounded-xl border border-slate-200 text-xs text-slate-700 bg-white">
                    <option>Per month</option>
                    <option>Per year</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Booking Amount
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3 text-xs text-slate-400">₹</span>
                  <input
                    type="text"
                    value={bookingAmount}
                    onChange={(e) => setBookingAmount(e.target.value)}
                    className="w-full h-10 pl-7 pr-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Other Charges
                </label>
                <input
                  type="text"
                  placeholder="Enter Amount( Optional)"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>

          {/* Pricing Terms (Negotiable) */}
          <div className="pt-2">
            <h4 className="text-[13px] font-bold text-[#0B132B] mb-2">Pricing Terms</h4>
            <div className="space-y-2">
              {[
                "Yes, sightly negotiable",
                "Yes, Open to negotiation",
                "No, fixed price",
              ].map((term) => (
                <label key={term} className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="radio"
                    name="pricingTerms"
                    checked={negotiable === term}
                    onChange={() => setNegotiable(term)}
                    className="w-4 h-4 text-[#1865F2] border-slate-300"
                  />
                  <span>{term}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== STEP 5: AMENITIES ==================== */}
      {currentStep === 5 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
          <div>
            <h3 className="text-[17px] font-bold text-[#0B132B]">5. Amenities</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Select The Amenities Available In Your Property And Society.
            </p>
          </div>

          {/* Amenities Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5">
            {amenitiesList.map((item, idx) => (
              <div
                key={item.id}
                onClick={() => {
                  setAmenitiesList((prev) =>
                    prev.map((a, i) => (i === idx ? { ...a, selected: !a.selected } : a))
                  );
                }}
                className={`p-3 rounded-xl border flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer ${item.selected
                    ? "border-[#1865F2] bg-blue-50/60 shadow-2xs"
                    : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
              >
                <div className="w-8 h-8 rounded-lg flex items-center justify-center">
                  <Image
                    src={item.iconSrc}
                    alt={item.label}
                    width={26}
                    height={26}
                    className="object-contain"
                  />
                </div>
                <span className="text-[10.5px] font-semibold text-slate-700 truncate max-w-full">
                  {item.label}
                </span>
              </div>
            ))}
          </div>

          {/* Location Advantage & Other Advantages Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-slate-100">
            {/* Left: Location Advantage */}
            <div className="lg:col-span-6 space-y-3">
              <h4 className="text-[13px] font-bold text-[#1865F2] border-l-2 border-[#1865F2] pl-2">
                Location advantage
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {LOCATION_ADVANTAGES_LIST.map((loc) => (
                  <div key={loc.id} className="rounded-xl border border-slate-200 p-2.5 bg-white shadow-2xs">
                    <div className="flex items-center gap-2 mb-1.5">
                      <Image
                        src={loc.iconSrc}
                        alt={loc.label}
                        width={16}
                        height={16}
                        className="object-contain"
                      />
                      <span className="block text-[11px] font-bold text-slate-700 truncate">
                        {loc.label}
                      </span>
                    </div>
                    <select className="w-full text-[10px] h-7 px-1.5 rounded-lg border border-slate-200 bg-slate-50/50 font-medium">
                      <option>10 Min</option>
                      <option>15 Min</option>
                      <option>20 Min</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Other Advantages */}
            <div className="lg:col-span-6 space-y-3">
              <h4 className="text-[13px] font-bold text-[#1865F2] border-l-2 border-[#1865F2] pl-2">
                Other Advantages
              </h4>

              <div className="space-y-2">
                {OTHER_ADVANTAGES_LIST.map((adv) => {
                  const isChecked = selectedAdvantages.includes(adv.id);
                  return (
                    <div
                      key={adv.id}
                      onClick={() =>
                        setSelectedAdvantages((prev) =>
                          isChecked ? prev.filter((i) => i !== adv.id) : [...prev, adv.id]
                        )
                      }
                      className="p-3 rounded-xl border border-slate-200 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer bg-white"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-50/70 flex items-center justify-center shrink-0 p-1.5">
                          <Image
                            src={adv.iconSrc}
                            alt={adv.title}
                            width={22}
                            height={22}
                            className="object-contain"
                          />
                        </div>
                        <div>
                          <h5 className="text-[12px] font-bold text-[#0B132B]">{adv.title}</h5>
                          <p className="text-[10px] text-slate-500">{adv.sub}</p>
                        </div>
                      </div>
                      <div
                        className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${isChecked
                            ? "bg-[#1865F2] border-[#1865F2] text-white"
                            : "border-slate-300 bg-white"
                          }`}
                      >
                        {isChecked && <Check size={14} />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== STEP 6: MEDIA ==================== */}
      {currentStep === 6 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[17px] font-bold text-[#0B132B]">6. Media</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Add photos, videos and other media to make your listing stand out. High-quality media gets up to 3x more enquiries.
              </p>
            </div>
            <span className="text-[11px] text-slate-400">
              Drag and drop to reorder photos.
            </span>
          </div>

          {/* Media Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {["All Media", "Photos (8)", "Videos (2)", "Virtual Tour (1)", "Floor Plan (1)"].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setActiveMediaFilter(m)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${activeMediaFilter === m
                    ? "bg-[#1865F2] text-white border-[#1865F2]"
                    : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                  }`}
              >
                {m}
              </button>
            ))}
          </div>

          {/* Photos Upload & Grid */}
          <div className="space-y-3">
            <h4 className="text-[13px] font-bold text-[#0B132B]">Photos *</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              {/* Upload Box */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="rounded-xl border-2 border-dashed border-blue-200 p-4 flex flex-col items-center justify-center text-center bg-blue-50/40 hover:bg-blue-50/70 transition-colors cursor-pointer min-h-[120px]"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handlePhotoUpload}
                  multiple
                  accept="image/*"
                  className="hidden"
                />
                <Upload size={22} className="text-[#1865F2] mb-1.5" />
                <span className="text-[11px] font-bold text-[#1865F2]">Upload Photos</span>
                <span className="text-[9px] text-slate-400 mt-0.5">JPG, PNG up to 10MB</span>
              </div>

              {/* Dynamic uploaded photo thumbnails */}
              {uploadedPhotos.map((item) => (
                <div key={item.id} className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[120px] group shadow-2xs">
                  <Image src={item.img} alt={item.tag} fill sizes="(max-width: 640px) 50vw, 180px" className="object-cover" />
                  <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9px] font-bold">
                    {item.tag}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(item.id)}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/50 hover:bg-rose-500 text-white flex items-center justify-center text-[10px] cursor-pointer transition-colors shadow-xs"
                    title="Delete photo"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Videos & 360 Tour Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div>
              <h4 className="text-[13px] font-bold text-[#0B132B] mb-2">Videos *</h4>
              {uploadedVideo ? (
                <div className="rounded-xl border border-blue-200 p-4 bg-blue-50/50 flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#1865F2] text-white flex items-center justify-center shrink-0">
                      <Video size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#0B132B] truncate max-w-[200px] sm:max-w-[260px]">{uploadedVideo.name}</p>
                      <p className="text-[10px] text-slate-500 font-medium">{uploadedVideo.size} • Ready for buyers</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setUploadedVideo(null)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Remove video"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => videoInputRef.current?.click()}
                  className={`rounded-xl border-2 border-dashed border-slate-200 hover:border-blue-300 p-6 flex flex-col items-center justify-center text-center bg-slate-50/50 hover:bg-blue-50/30 transition-colors cursor-pointer ${can("video.upload") ? "" : "hidden"
                    }`}
                >
                  <Video size={24} className="text-[#1865F2] mb-2" />
                  <span className="text-xs font-bold text-slate-800">Upload Video Tour</span>
                  <span className="text-[10px] text-slate-400 mt-0.5">MP4 or WEBM (Max 200 MB)</span>
                </div>
              )}
            </div>

            <div>
              <h4 className="text-[13px] font-bold text-[#0B132B] mb-2">360° Virtual Tour</h4>
              {uploadedTour ? (
                <div className="rounded-xl border border-blue-200 p-4 bg-blue-50/50 flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#1865F2] text-white flex items-center justify-center shrink-0">
                      <Sparkles size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#0B132B] truncate max-w-[200px] sm:max-w-[260px]">{uploadedTour.name}</p>
                      <p className="text-[10px] text-slate-500 font-medium">{uploadedTour.size} • 3D Interactive Tour</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setUploadedTour(null)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Remove 360 tour"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => tourInputRef.current?.click()}
                  className="rounded-xl border-2 border-dashed border-slate-200 hover:border-blue-300 p-6 flex flex-col items-center justify-center text-center bg-slate-50/50 hover:bg-blue-50/30 transition-colors cursor-pointer"
                >
                  <Sparkles size={24} className="text-[#1865F2] mb-2" />
                  <span className="text-xs font-bold text-slate-800">Upload 360° Tour</span>
                  <span className="text-[10px] text-slate-400 mt-0.5">3D Interactive Tour file</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== STEP 7: PREVIEW (SCREENSHOTS 1 TO 4) ==================== */}
      {currentStep === 7 && !isSubmitted && (
        <div className="space-y-6">
          {/* 1. Property Highlights Box (Screenshot 1:1) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-3">
            <h4 className="text-[13.5px] font-bold text-[#1865F2] border-l-2 border-[#1865F2] pl-2">
              Property Highlights
            </h4>
            <p className="text-xs text-slate-500">
              Select key highlights that make your property special
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {ALL_HIGHLIGHTS.map((h) => {
                const isSelected = propertyHighlights.includes(h);
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => toggleHighlight(h)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${isSelected
                        ? "bg-[#1865F2] text-white border-[#1865F2] shadow-2xs"
                        : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                      }`}
                  >
                    <span>{isSelected ? "✓" : "+"}</span>
                    <span>{h}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. SEO Keywords Box (Screenshot 1:1) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
            <div>
              <h4 className="text-[13.5px] font-bold text-[#1865F2] border-l-2 border-[#1865F2] pl-2">
                SEO Keywords
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Add relevant keywords to help buyers find your property easily
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              {/* Popular Keywords (Span 7) */}
              <div className="lg:col-span-7 space-y-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                  Popular Keywords
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {POPULAR_KEYWORDS.map((kw) => {
                    const isSelected = seoKeywords.includes(kw);
                    return (
                      <button
                        key={kw}
                        type="button"
                        onClick={() => toggleKeyword(kw)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${isSelected
                            ? "bg-[#1865F2] text-white border-[#1865F2]"
                            : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                          }`}
                      >
                        <span>{isSelected ? "✓" : "+"}</span>
                        <span>{kw}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Add Custom Keywords (Span 5) */}
              <div className="lg:col-span-5 bg-slate-50/70 p-3.5 rounded-2xl border border-slate-200/80 space-y-2">
                <span className="text-xs font-bold text-[#0B132B]">
                  Add custom keywords
                </span>
                <form onSubmit={handleAddCustomKeyword} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customKeyword}
                    onChange={(e) => setCustomKeyword(e.target.value)}
                    placeholder="Type Keywords and press Enter"
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2]"
                  />
                  <button
                    type="submit"
                    className="px-4 h-9 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors shrink-0"
                  >
                    ADD
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* 3. Main Preview Section Header */}
          <div className="pt-2">
            <h3 className="text-[19px] font-bold text-[#0B132B]">
              7. Preview
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Review all your property details before publishing your listing on Roofin.
            </p>
          </div>

          {/* Full Cascaded Preview Cards Matching Figma Screenshots 1 to 4 */}
          <div className="space-y-6">
            {/* 1. Property Basics (Figma Screenshot 1) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-5">
              <div>
                <h4 className="text-[16px] font-bold text-[#0B132B]">
                  1. Property Basics
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Start with the basic property information.
                </p>
              </div>

              {/* Type & Category */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    Property Type <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {(["All", "Residential", "Commercial", "Plot/Land"] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          if (type !== "All") setPropertyType(type as any);
                        }}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all border cursor-pointer ${propertyType === type
                            ? "border-[#1865F2] bg-blue-50/70 text-[#1865F2] shadow-2xs font-bold"
                            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                          }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    Property Category <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {(["Sell", "Rent", "PG/Co-Living"] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setPropertyCategory(cat)}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all border cursor-pointer ${propertyCategory === cat
                            ? "border-[#1865F2] bg-blue-50/70 text-[#1865F2] shadow-2xs font-bold"
                            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                          }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Society & Listed Type */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Society name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Project or Society name"
                    value={societyName}
                    onChange={(e) => setSocietyName(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Listed Type <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <User size={15} className="absolute left-3.5 text-slate-400" />
                    <input
                      type="text"
                      readOnly
                      value={listedUserName}
                      className="w-full h-11 pl-9 pr-9 rounded-xl border border-slate-200 bg-slate-50/60 text-xs font-medium text-slate-700 cursor-not-allowed shadow-2xs"
                    />
                    <Lock size={14} className="absolute right-3.5 text-slate-400" />
                  </div>
                </div>
              </div>

              {/* Property Subtypes with Images */}
              <div className="pt-2">
                <label className="block text-xs font-bold text-slate-700 mb-3">
                  Property Type <span className="text-rose-500">*</span>
                </label>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                  {currentSubtypes.map((sub) => {
                    const isSelected = selectedSubtype === sub.label;
                    return (
                      <div
                        key={sub.id}
                        onClick={() => setSelectedSubtype(sub.label)}
                        className={`rounded-xl border overflow-hidden transition-all cursor-pointer group bg-white shadow-2xs ${isSelected
                            ? "border-[#1865F2] ring-2 ring-blue-100"
                            : "border-slate-200 hover:border-slate-300"
                          }`}
                      >
                        <div className="relative h-18 sm:h-20 w-full overflow-hidden bg-slate-100">
                          <Image
                            src={sub.img}
                            alt={sub.label}
                            fill
                            sizes="(max-width: 640px) 50vw, 180px"
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                            onError={(e) => {
                              (e.target as any).src = "/images/properties/villa-popular-figma.jpg";
                            }}
                          />
                        </div>
                        <div className="p-2 text-center">
                          <span
                            className={`block text-[11px] truncate leading-tight ${isSelected ? "font-bold text-[#1865F2]" : "font-medium text-slate-700"
                              }`}
                          >
                            {sub.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 2. Location (Figma Screenshot 1 & 2) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
              <div>
                <h4 className="text-[16px] font-bold text-[#0B132B]">
                  2. Location
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Where is your property location? Add the exact location so buyers can find your property easily.
                </p>
              </div>

              {/* Location Search Input */}
              <div className="relative flex items-center border border-slate-200 rounded-xl px-4 py-2.5 bg-white shadow-2xs focus-within:border-[#1865F2]">
                <Search size={16} className="text-slate-400 mr-2 shrink-0" />
                <input
                  type="text"
                  value={locationSearch}
                  onChange={(e) => setLocationSearch(e.target.value)}
                  placeholder="Search property location"
                  className="w-full text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
                {locationSearch && (
                  <button
                    type="button"
                    onClick={() => setLocationSearch("")}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              {/* Popular Locations Pills */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                <span className="text-[11px] text-slate-400 font-medium shrink-0">
                  Popular locations
                </span>
                {[
                  "Greater Noida West",
                  "Noida Extension",
                  "Sector 1",
                  "Sector 4",
                  "Sector 10",
                  "Tech Zone 4",
                  "Gaur City",
                  "Noida",
                ].map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setLocationSearch(loc)}
                    className={`px-3 py-1 rounded-full text-[11px] font-medium border transition-colors shrink-0 cursor-pointer ${locationSearch.includes(loc)
                        ? "bg-[#1865F2] text-white border-[#1865F2]"
                        : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                      }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>

              {/* Map & Right Form Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
                {/* Map View Box (Span 7) */}
                <div className="lg:col-span-7 relative h-[300px] sm:h-[340px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                  <Image
                    src="/temp_check_img2.jpg"
                    alt="Map View"
                    fill
                    sizes="(max-width: 1024px) 100vw, 60vw"
                    className="object-cover"
                    onError={(e) => {
                      (e.target as any).src = "/banner/price_trends.png";
                    }}
                  />

                  {/* Pin Tooltip */}
                  <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                    <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-[10px] font-bold text-slate-800 shadow-md">
                      Drag the pin to adjust the exact location
                    </div>
                    <div className="w-8 h-8 rounded-full bg-[#1865F2] text-white flex items-center justify-center border-2 border-white shadow-lg mt-1">
                      <MapPin size={16} />
                    </div>
                  </div>

                  {/* Map / Satellite Toggle */}
                  <div className="absolute bottom-3 right-3 flex items-center rounded-xl bg-white/95 border border-slate-200 p-0.5 shadow-md text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setMapMode("map")}
                      className={`px-3 py-1 rounded-lg transition-colors ${mapMode === "map" ? "bg-[#1865F2] text-white" : "text-slate-600"
                        }`}
                    >
                      Map View
                    </button>
                    <button
                      type="button"
                      onClick={() => setMapMode("satellite")}
                      className={`px-3 py-1 rounded-lg transition-colors ${mapMode === "satellite" ? "bg-[#1865F2] text-white" : "text-slate-600"
                        }`}
                    >
                      Satellite View
                    </button>
                  </div>
                </div>

                {/* Form Inputs (Span 5) */}
                <div className="lg:col-span-5 space-y-3.5">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        City <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={selectedCity}
                        onChange={(e) => setSelectedCity(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white shadow-2xs"
                      >
                        <option value="Greater Noida">Greater Noida</option>
                        <option value="Noida">Noida</option>
                        <option value="Gurugram">Gurugram</option>
                        <option value="Delhi">Delhi</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Locality/Sector <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={selectedLocality}
                        onChange={(e) => setSelectedLocality(e.target.value)}
                        placeholder="e.g. Noida Extension"
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white shadow-2xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Tower/ Block
                      </label>
                      <input
                        type="text"
                        value={towerBlock}
                        onChange={(e) => setTowerBlock(e.target.value)}
                        placeholder="e.g. Tower A"
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white shadow-2xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Pin Code <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        maxLength={6}
                        value={pinCode}
                        onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ""))}
                        placeholder="6-digit pincode"
                        className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white shadow-2xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Full Address (Optional)
                    </label>
                    <input
                      type="text"
                      value={fullAddress}
                      onChange={(e) => setFullAddress(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] shadow-2xs"
                    />
                  </div>

                  <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 flex items-center gap-2.5">
                    <MapPin size={18} className="text-[#1865F2] shrink-0" />
                    <div>
                      <h6 className="text-[11.5px] font-bold text-[#1865F2]">
                        Pin Your Property on the Map
                      </h6>
                      <p className="text-[10px] text-slate-500">
                        Drag the pin to the exact location of your property.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Details (Figma Screenshot 2) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
              <div>
                <h4 className="text-[16px] font-bold text-[#0B132B]">
                  3. Details
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Share the key details about property.
                </p>
              </div>

              {/* Specs Row */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 pt-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                    Configuration <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center gap-1">
                    {["1 BHK", "2 BHK", "3 BHK", "4 BHK", "5+ BHK"].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setBhk(val)}
                        className={`px-2 py-1.5 rounded-lg text-[10.5px] font-semibold border transition-colors ${bhk === val
                            ? "bg-[#1865F2] text-white border-[#1865F2]"
                            : "bg-white text-slate-600 border-slate-200"
                          }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                    Build up Area <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden h-9 shadow-2xs">
                    <input
                      type="text"
                      value={builtUpArea}
                      onChange={(e) => setBuiltUpArea(e.target.value)}
                      className="w-full px-2.5 text-xs text-slate-800 focus:outline-none"
                    />
                    <span className="px-2 text-[11px] text-slate-400 bg-slate-50 border-l border-slate-200 h-full flex items-center">
                      Sq.ft
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                    Floor number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={floorNumber}
                    onChange={(e) => setFloorNumber(e.target.value)}
                    placeholder="e.g. 2nd Floor"
                    className="w-full h-9 px-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white shadow-2xs focus:outline-none focus:border-[#1865F2]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                    Total Floor <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={totalFloor}
                    onChange={(e) => setTotalFloor(e.target.value)}
                    placeholder="e.g. 18 Floors"
                    className="w-full h-9 px-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white shadow-2xs focus:outline-none focus:border-[#1865F2]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                    Construction Status <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center gap-1">
                    {["Ready to Move", "Under Construction"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setConstructionStatus(st)}
                        className={`px-2 py-1.5 rounded-lg text-[10.5px] font-semibold border transition-colors whitespace-nowrap ${constructionStatus === st
                            ? "bg-[#1865F2] text-white border-[#1865F2]"
                            : "bg-white text-slate-600 border-slate-200"
                          }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* About Property */}
              <div className="pt-2">
                <h5 className="text-[13px] font-bold text-[#1865F2] mb-1.5 border-l-2 border-[#1865F2] pl-2">
                  About Property
                </h5>
                <div className="relative border border-slate-200 rounded-xl p-3 bg-white shadow-2xs focus-within:border-[#1865F2]">
                  <textarea
                    rows={4}
                    value={aboutDescription}
                    onChange={(e) => setAboutDescription(e.target.value)}
                    className="w-full text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none resize-none leading-relaxed"
                  />
                  <span className="block text-right text-[10.5px] text-slate-400 mt-1">
                    {aboutDescription.length}/500
                  </span>
                </div>
              </div>

              {/* Furnishing Type & Inclusions */}
              <div className="pt-2">
                <div className="flex flex-wrap items-center gap-6 mb-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                      Furnish Type <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      {["Fully Furnished", "Semi-Furnished", "Unfurnished"].map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setFurnishType(f)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${furnishType === f
                              ? "bg-[#1865F2] text-white border-[#1865F2]"
                              : "bg-white text-slate-600 border-slate-200"
                            }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                      Facing <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={facing}
                      onChange={(e) => setFacing(e.target.value)}
                      className="h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white"
                    >
                      <option value="East">East</option>
                      <option value="North">North</option>
                      <option value="West">West</option>
                      <option value="South">South</option>
                    </select>
                  </div>
                </div>

                {/* Inclusions Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
                  {INCLUSION_LIST.map((item) => (
                    <div
                      key={item.key}
                      className="rounded-xl border border-slate-200 p-2.5 flex items-center justify-between bg-white hover:border-slate-300 transition-colors shadow-2xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 rounded-lg bg-blue-50/80 p-1 flex items-center justify-center shrink-0">
                          <Image
                            src={item.iconSrc}
                            alt={item.label}
                            width={18}
                            height={18}
                            className="object-contain"
                          />
                        </div>
                        <span className="text-[11px] font-bold text-slate-700 truncate">{item.label}</span>
                      </div>
                      <div className="flex items-center gap-1 text-xs shrink-0">
                        <button
                          type="button"
                          onClick={() => updateInclusionCount(item.key, -1)}
                          className="w-5 h-5 rounded bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-[11px] font-bold text-slate-700 cursor-pointer transition-colors"
                        >
                          -
                        </button>
                        <span className="font-bold text-[11px] w-3.5 text-center text-[#1865F2]">
                          {inclusions[item.key] || 0}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateInclusionCount(item.key, 1)}
                          className="w-5 h-5 rounded bg-blue-50 hover:bg-blue-100 flex items-center justify-center text-[11px] font-bold text-[#1865F2] cursor-pointer transition-colors"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Floor Plan Dropdowns */}
              <div className="pt-2">
                <h5 className="text-[13px] font-bold text-[#1865F2] mb-2 border-l-2 border-[#1865F2] pl-2">
                  Floor Plan
                </h5>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {[
                    "Living Room",
                    "Modular Kitchen",
                    "Bedrooms",
                    "Bathrooms",
                    "Balconies",
                  ].map((fp) => (
                    <div key={fp}>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        {fp} <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={floorPlanCounts[fp] || 1}
                        onChange={(e) =>
                          setFloorPlanCounts((prev) => ({
                            ...prev,
                            [fp]: parseInt(e.target.value, 10),
                          }))
                        }
                        className="w-full h-9 px-2 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white"
                      >
                        <option value={1}>1</option>
                        <option value={2}>2</option>
                        <option value={3}>3</option>
                        <option value={4}>4</option>
                        <option value={5}>5</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              {/* Key Highlights Checklist (Figma 1:1 dual column) */}
              <div className="pt-2">
                <h5 className="text-[13px] font-bold text-[#1865F2] mb-2 border-l-2 border-[#1865F2] pl-2">
                  Key Highlights
                </h5>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 rounded-xl border border-slate-200 bg-slate-50/40">
                  {/* Left Column Checklist */}
                  <div className="space-y-2.5">
                    {[
                      "Prime Location With Excellent Connectivity",
                      "Well- Ventilated Home With Ample Natural Light",
                      "Modern Design With Premium Fittings",
                      "Vastu Compliant Home",
                      "Gated Community With 24*7 Security",
                      "Close To Schools, Hospitals &Shopping Hubs",
                    ].map((item) => (
                      <div key={item} className="flex items-center gap-2.5">
                        <div className="w-4 h-4 rounded-full bg-[#1865F2] text-white flex items-center justify-center shrink-0">
                          <Check size={11} strokeWidth={3} />
                        </div>
                        <span className="text-xs font-semibold text-slate-700">{item}</span>
                      </div>
                    ))}
                  </div>

                  {/* Right Column Checkboxes */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {[
                      { label: "Gated Society", checked: true },
                      { label: "Server Room", checked: true },
                      { label: "Corner Property", checked: false },
                      { label: "Vastu Compliant", checked: false },
                      { label: "Gated Society", checked: true },
                      { label: "Gated Society", checked: true },
                      { label: "Corner Property", checked: false },
                      { label: "Corner Property", checked: false },
                    ].map((box, i) => (
                      <label key={i} className="flex items-center gap-2 cursor-pointer text-slate-700">
                        <input
                          type="checkbox"
                          defaultChecked={box.checked}
                          className="w-4 h-4 rounded text-[#1865F2] border-slate-300"
                        />
                        <span className="text-[11.5px] font-medium">{box.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 4. Price & Availability (Figma Screenshot 2 & 3) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
              <div>
                <h4 className="text-[16px] font-bold text-[#0B132B]">
                  4. Price & Availability
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Set the right price for your property. Provide accurate pricing details to attract genuine buyers or tenants.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left: Listing Price */}
                <div className="rounded-2xl border border-slate-200 p-5 space-y-4">
                  <h5 className="text-[13px] font-bold text-[#0B132B]">Listing Price</h5>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Sales Price <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative flex items-center">
                        <span className="absolute left-3 text-xs text-slate-400">₹</span>
                        <input
                          type="text"
                          value={salesPrice}
                          onChange={(e) => setSalesPrice(e.target.value)}
                          className="w-full h-10 pl-7 pr-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Price per sq.ft <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative flex items-center">
                        <span className="absolute left-3 text-xs text-slate-400">₹</span>
                        <input
                          type="text"
                          value={pricePerSqft}
                          onChange={(e) => setPricePerSqft(e.target.value)}
                          className="w-full h-10 pl-7 pr-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Total Price <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative flex items-center">
                        <span className="absolute left-3 text-xs text-slate-400">₹</span>
                        <input
                          type="text"
                          value={totalPrice}
                          onChange={(e) => setTotalPrice(e.target.value)}
                          className="w-full h-10 pl-7 pr-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Discount <span className="text-rose-500">*</span>
                      </label>
                      {(() => {
                        const sp = parseInt(salesPrice.replace(/[^\d]/g, ""), 10);
                        const tp = parseInt(totalPrice.replace(/[^\d]/g, ""), 10);
                        const disc =
                          !isNaN(sp) && !isNaN(tp) && sp > tp && sp > 0
                            ? Math.round(((sp - tp) / sp) * 100)
                            : 0;
                        return (
                          <div className="h-10 px-3 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-xs font-extrabold text-rose-600">
                            {disc > 0 ? `${disc}% OFF` : "Standard Price"}
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Price Suggestion Box */}
                  <div className="p-3 rounded-xl bg-[#E6F9F0] border border-[#B3F0D2] flex items-center gap-3">
                    <span className="text-xl">📊</span>
                    <div>
                      <span className="block text-[10px] text-slate-500 font-medium">Based on your area and property details</span>
                      <h6 className="text-[13.5px] font-extrabold text-[#00A859]">
                        ₹1.95 cr–₹1.52cr
                      </h6>
                      <p className="text-[10px] text-slate-600">
                        Typical range for similar properties in Greater Noida West
                      </p>
                    </div>
                  </div>
                </div>

                {/* Right: Additional Charges */}
                <div className="rounded-2xl border border-slate-200 p-5 space-y-4">
                  <h5 className="text-[13px] font-bold text-[#0B132B]">
                    Additional Charges <span className="text-slate-400 font-normal">(Optional)</span>
                  </h5>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Maintenance Charges
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="col-span-2 relative flex items-center">
                        <span className="absolute left-3 text-xs text-slate-400">₹</span>
                        <input
                          type="text"
                          value={maintenanceCharges}
                          onChange={(e) => setMaintenanceCharges(e.target.value)}
                          className="w-full h-10 pl-7 pr-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800"
                        />
                      </div>
                      <select className="h-10 px-2 rounded-xl border border-slate-200 text-xs text-slate-700 bg-white">
                        <option>Per month</option>
                        <option>Per year</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Booking Amount
                    </label>
                    <div className="relative flex items-center">
                      <span className="absolute left-3 text-xs text-slate-400">₹</span>
                      <input
                        type="text"
                        value={bookingAmount}
                        onChange={(e) => setBookingAmount(e.target.value)}
                        className="w-full h-10 pl-7 pr-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Other Charges
                    </label>
                    <input
                      type="text"
                      placeholder="Enter Amount( Optional)"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400"
                    />
                  </div>
                </div>
              </div>

              {/* Pricing Terms & Justification (Screenshot 3) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <div>
                  <h5 className="text-[13px] font-bold text-[#0B132B] mb-1.5">Pricing Terms</h5>
                  <span className="block text-[11px] text-slate-500 mb-2 font-medium">Negotiable</span>
                  <div className="space-y-2">
                    {[
                      "Yes, sightly negotiable",
                      "Yes, Open to negotiation",
                      "No, fixed price",
                    ].map((term) => (
                      <label key={term} className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="radio"
                          name="pricingTermsPreview"
                          checked={negotiable === term}
                          onChange={() => setNegotiable(term)}
                          className="w-4 h-4 text-[#1865F2] border-slate-300"
                        />
                        <span>{term}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <h5 className="text-[13px] font-bold text-[#0B132B] mb-1">
                    Price Justification <span className="text-slate-400 font-normal">(Optional)</span>
                  </h5>
                  <p className="text-[11px] text-slate-500 mb-2">
                    Add a few details that justify your price(eg. prime location, premium interior, corner unit)
                  </p>
                  <div className="relative border border-slate-200 rounded-xl p-3 bg-white shadow-2xs">
                    <textarea
                      rows={3}
                      value={priceJustification}
                      onChange={(e) => setPriceJustification(e.target.value)}
                      className="w-full text-xs text-slate-800 focus:outline-none resize-none leading-relaxed"
                    />
                    <span className="block text-right text-[10px] text-slate-400 mt-1">
                      {priceJustification.length}/100
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 5. Amenities (Figma Screenshot 3) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
              <div>
                <h4 className="text-[16px] font-bold text-[#0B132B]">5. Amenities</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select The Amenities Available In Your Property And Society.
                </p>
              </div>

              {/* 9 Amenities Grid */}
              <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5">
                {amenitiesList.map((item, idx) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setAmenitiesList((prev) =>
                        prev.map((a, i) => (i === idx ? { ...a, selected: !a.selected } : a))
                      );
                    }}
                    className={`p-3 rounded-xl border flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer ${item.selected
                        ? "border-[#1865F2] bg-blue-50/60 shadow-2xs"
                        : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                  >
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center">
                      <Image
                        src={item.iconSrc}
                        alt={item.label}
                        width={24}
                        height={24}
                        className="object-contain"
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-slate-700 truncate max-w-full">
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>

              {/* Location Advantage & Other Advantages Row */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-slate-100">
                {/* Location advantage */}
                <div className="lg:col-span-6 space-y-3">
                  <h5 className="text-[13px] font-bold text-[#1865F2] border-l-2 border-[#1865F2] pl-2">
                    Location advantage
                  </h5>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {LOCATION_ADVANTAGES_LIST.map((loc) => (
                      <div key={loc.id} className="rounded-xl border border-slate-200 p-2.5 bg-slate-50/50">
                        <div className="flex items-center gap-2 mb-1.5">
                          <Image
                            src={loc.iconSrc}
                            alt={loc.label}
                            width={16}
                            height={16}
                            className="object-contain"
                          />
                          <span className="block text-[11px] font-bold text-slate-700 truncate">
                            {loc.label}
                          </span>
                        </div>
                        <select className="w-full text-[10px] h-7 px-1.5 rounded-lg border border-slate-200 bg-white">
                          <option>Min</option>
                          <option>5 Min</option>
                          <option>10 Min</option>
                          <option>15 Min</option>
                        </select>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Other Advantages */}
                <div className="lg:col-span-6 space-y-3">
                  <h5 className="text-[13px] font-bold text-[#1865F2] border-l-2 border-[#1865F2] pl-2">
                    Other Advantages
                  </h5>

                  <div className="space-y-2">
                    {OTHER_ADVANTAGES_LIST.map((adv) => {
                      const isChecked = selectedAdvantages.includes(adv.id);
                      return (
                        <div
                          key={adv.id}
                          onClick={() =>
                            setSelectedAdvantages((prev) =>
                              isChecked ? prev.filter((i) => i !== adv.id) : [...prev, adv.id]
                            )
                          }
                          className="p-3 rounded-xl border border-slate-200 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                              <Image
                                src={adv.iconSrc}
                                alt={adv.title}
                                width={18}
                                height={18}
                                className="object-contain"
                              />
                            </div>
                            <div>
                              <h6 className="text-[12px] font-bold text-[#0B132B]">{adv.title}</h6>
                              <p className="text-[10px] text-slate-500">{adv.sub}</p>
                            </div>
                          </div>
                          <div
                            className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${isChecked
                                ? "bg-[#1865F2] border-[#1865F2] text-white"
                                : "border-slate-300 bg-white"
                              }`}
                          >
                            {isChecked && <Check size={14} />}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Market Outlook (Screenshot 3) */}
              <div className="pt-2 border-t border-slate-100">
                <h5 className="text-[13px] font-bold text-[#1865F2] mb-2.5">
                  Market Outlook
                </h5>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {[
                    "Price Growth",
                    "Rental Demand",
                    "Connectivity",
                    "Future Potentials",
                    "Infrastructure Growth",
                  ].map((mo) => (
                    <div key={mo}>
                      <span className="block text-[10.5px] font-semibold text-slate-600 mb-1 truncate">
                        {mo}
                      </span>
                      <select className="w-full h-8 px-2 rounded-xl border border-slate-200 text-xs text-slate-700 bg-white">
                        <option>4.5/10</option>
                        <option>4.0/10</option>
                        <option>5.0/10</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 6. Media (Figma Screenshot 3 & 4) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-[16px] font-bold text-[#0B132B]">6. Media</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Add photos, videos and other media to make your listing stand out. High-quality media gets up to 3x more enquiries.
                  </p>
                </div>
                <span className="text-[11px] text-slate-400">
                  Drag and drop to reorder photos.
                </span>
              </div>

              {/* Filter Pills */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {["All Media", "Photos 8", "Videos 2", "Virtual Tour 1", "Floor Plan 1"].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setActiveMediaFilter(m)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${activeMediaFilter === m
                        ? "bg-[#1865F2] text-white border-[#1865F2]"
                        : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                      }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              {/* Photos Grid (Figma 1:1) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h5 className="text-[13px] font-bold text-[#0B132B]">Photos <span className="text-rose-500">*</span></h5>
                  <button type="button" className="text-xs text-[#1865F2] font-semibold hover:underline">See all</button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                  {/* Upload Photos Card */}
                  <div className="rounded-xl border-2 border-dashed border-blue-200 p-4 flex flex-col items-center justify-center text-center bg-blue-50/40 hover:bg-blue-50/70 transition-colors cursor-pointer min-h-[120px]">
                    <Upload size={22} className="text-[#1865F2] mb-1.5" />
                    <span className="text-[11px] font-bold text-[#1865F2]">Upload Photos</span>
                    <span className="text-[9px] text-slate-400 mt-0.5">Drag and drop or click to upload<br />JPG, PNG OR WEBP (Max 10 MB each)</span>
                    <button type="button" className="mt-2 px-3 py-1 bg-[#1865F2] text-white rounded-lg text-[10px] font-bold">
                      Select Photos
                    </button>
                  </div>

                  {/* Render uploaded photos dynamically */}
                  {uploadedPhotos.map((p, idx) => {
                    const isSelected = selectedPhotoId === p.id;
                    return (
                      <div
                        key={p.id}
                        onClick={() => setSelectedPhotoId(p.id)}
                        className={`relative rounded-xl overflow-hidden border bg-slate-100 min-h-[120px] group transition-all cursor-pointer ${isSelected
                            ? "border-[#1865F2] ring-2 ring-[#1865F2] shadow-sm"
                            : "border-slate-200 hover:border-slate-300"
                          }`}
                      >
                        <Image src={p.img} alt={p.tag} fill sizes="(max-width: 640px) 50vw, 180px" className="object-cover" />
                        <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-white text-[9px] font-bold">
                          {idx === 0 ? "Cover" : `0${idx + 1}`}
                        </span>
                        <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9px] font-semibold truncate max-w-[90%]">
                          {p.tag}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemovePhoto(p.id);
                          }}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/50 hover:bg-rose-500 text-white flex items-center justify-center text-[10px] transition-colors"
                        >
                          ✕
                        </button>
                      </div>
                    );
                  })}

                  {/* Add More Card */}
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="relative rounded-xl border border-dashed border-slate-300 hover:border-blue-400 bg-slate-50 p-3 flex flex-col items-center justify-center text-center min-h-[120px] cursor-pointer"
                  >
                    <Plus size={20} className="text-slate-500 mb-1" />
                    <span className="text-[11px] font-bold text-slate-700">Add More</span>
                  </div>
                </div>

                {/* Selected Photo Action Bar */}
                {selectedPhotoId && (
                  <div className="flex flex-wrap items-center justify-between gap-3 p-2.5 rounded-xl border border-slate-200 bg-white text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        onClick={() => setSelectedPhotoId("")}
                        className="text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        ✕
                      </span>
                      <span className="font-semibold text-slate-700 text-[11px]">Selected: 1 photo</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleTriggerReplacePhoto(selectedPhotoId)}
                        className="px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 flex items-center gap-1 cursor-pointer"
                      >
                        <span>🔁</span> Replace Photo
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetCoverPhoto(selectedPhotoId)}
                        className="px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 flex items-center gap-1 cursor-pointer"
                      >
                        <span>⭐</span> Set as Cover
                      </button>
                      <button
                        type="button"
                        onClick={() => toast.success("Photo caption saved")}
                        className="px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 flex items-center gap-1 cursor-pointer"
                      >
                        <span>📝</span> Add Caption
                      </button>
                      <button
                        type="button"
                        onClick={handleDeleteSelectedPhoto}
                        className="px-3 py-1 rounded-lg border border-rose-200 hover:bg-rose-50 text-[11px] font-semibold text-rose-600 flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Videos & 360 Tour Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                {/* Videos */}
                <div className="space-y-3">
                  <h5 className="text-[13px] font-bold text-[#0B132B]">Videos <span className="text-rose-500">*</span></h5>
                  <div className="grid grid-cols-2 gap-3">
                    <div
                      onClick={() => videoInputRef.current?.click()}
                      className={`rounded-xl border-2 border-dashed border-blue-200 p-4 flex flex-col items-center justify-center text-center bg-blue-50/40 hover:bg-blue-50/70 transition-colors cursor-pointer min-h-[130px] ${can("video.upload") ? "" : "hidden"
                        }`}
                    >
                      <Video size={22} className="text-[#1865F2] mb-1.5" />
                      <span className="text-[11px] font-bold text-[#1865F2]">Update Video</span>
                      <span className="text-[9px] text-slate-400 mt-0.5">MP4 or WEBM (Max 200 MB)</span>
                      <button type="button" className="mt-2 px-3 py-1 bg-white border border-[#1865F2] text-[#1865F2] rounded-lg text-[10px] font-bold">
                        Select Video
                      </button>
                    </div>

                    <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[130px] flex flex-col justify-between p-3">
                      {uploadedVideo ? (
                        <>
                          <div className="flex items-center justify-between">
                            <span className="px-1.5 py-0.5 rounded bg-blue-100 text-[#1865F2] text-[9px] font-bold">Video Tour</span>
                            <button
                              type="button"
                              onClick={() => setUploadedVideo(null)}
                              className="w-5 h-5 rounded-full bg-slate-200 hover:bg-rose-500 hover:text-white flex items-center justify-center text-[10px] transition-colors"
                            >
                              ✕
                            </button>
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-800 truncate">{uploadedVideo.name}</p>
                            <p className="text-[10px] text-slate-500">{uploadedVideo.size}</p>
                          </div>
                        </>
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 text-xs">
                          <Video size={20} className="mb-1 text-slate-300" />
                          <span>No video uploaded</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 360° Tour */}
                <div className="space-y-3">
                  <h5 className="text-[13px] font-bold text-[#0B132B]">360° Tour</h5>
                  <div className="grid grid-cols-2 gap-3">
                    <div
                      onClick={() => tourInputRef.current?.click()}
                      className="rounded-xl border-2 border-dashed border-blue-200 p-4 flex flex-col items-center justify-center text-center bg-blue-50/40 hover:bg-blue-50/70 transition-colors cursor-pointer min-h-[130px]"
                    >
                      <Sparkles size={22} className="text-[#1865F2] mb-1.5" />
                      <span className="text-[11px] font-bold text-[#1865F2]">Upload 360 Tour</span>
                      <span className="text-[9px] text-slate-400 mt-0.5">3D Interactive Tour file</span>
                      <button type="button" className="mt-2 px-3 py-1 bg-white border border-[#1865F2] text-[#1865F2] rounded-lg text-[10px] font-bold">
                        Select File
                      </button>
                    </div>

                    <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[130px] flex flex-col justify-between p-3">
                      {uploadedTour ? (
                        <>
                          <div className="flex items-center justify-between">
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 text-[9px] font-bold">360° Tour</span>
                            <button
                              type="button"
                              onClick={() => setUploadedTour(null)}
                              className="w-5 h-5 rounded-full bg-slate-200 hover:bg-rose-500 hover:text-white flex items-center justify-center text-[10px] transition-colors"
                            >
                              ✕
                            </button>
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-800 truncate">{uploadedTour.name}</p>
                            <p className="text-[10px] text-slate-500">{uploadedTour.size}</p>
                          </div>
                        </>
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 text-xs">
                          <Sparkles size={20} className="mb-1 text-slate-300" />
                          <span>No tour uploaded</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Floor Plan (1) */}
              <div className="space-y-3 pt-2">
                <h5 className="text-[13px] font-bold text-[#0B132B]">Floor Plan (1)</h5>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div
                    onClick={() => floorPlanInputRef.current?.click()}
                    className="rounded-xl border-2 border-dashed border-blue-200 p-4 flex flex-col items-center justify-center text-center bg-blue-50/40 hover:bg-blue-50/70 transition-colors cursor-pointer min-h-[120px]"
                  >
                    <FileText size={22} className="text-[#1865F2] mb-1.5" />
                    <span className="text-[11px] font-bold text-[#1865F2]">Upload Floor Plan</span>
                    <span className="text-[9px] text-slate-400 mt-0.5">JPG, PNG OR PDF (Max 200 MB)</span>
                    <button type="button" className="mt-2 px-3 py-1 bg-white border border-[#1865F2] text-[#1865F2] rounded-lg text-[10px] font-bold">
                      Select File
                    </button>
                  </div>

                  {uploadedFloorPlan ? (
                    <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50 min-h-[120px] flex flex-col justify-between p-3">
                      <div className="flex items-center justify-between">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[9px] font-bold">Floor Plan</span>
                        <button
                          type="button"
                          onClick={() => setUploadedFloorPlan(null)}
                          className="w-5 h-5 rounded-full bg-slate-200 hover:bg-rose-500 hover:text-white flex items-center justify-center text-[10px] transition-colors"
                        >
                          ✕
                        </button>
                      </div>
                      <p className="text-xs font-bold text-slate-800 truncate">{uploadedFloorPlan.name}</p>
                    </div>
                  ) : (
                    <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[120px] flex items-center justify-center text-slate-400 text-xs">
                      <span>Standard 2D/3D Plan</span>
                    </div>
                  )}

                  <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[120px] flex items-center justify-center text-slate-400 text-xs">
                    <span>Layout Specifications</span>
                  </div>
                </div>
              </div>

              {/* Brochure Section (Screenshot 4) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div
                  onClick={() => brochureInputRef.current?.click()}
                  className="rounded-2xl border border-slate-200 p-4 flex items-center gap-3 bg-white hover:bg-blue-50/40 transition-colors cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-[#1865F2] flex items-center justify-center font-bold text-lg shrink-0">
                    +
                  </div>
                  <div>
                    <h6 className="text-xs font-bold text-[#0B132B]">
                      {uploadedBrochure ? uploadedBrochure.name : "Brochure"}
                    </h6>
                    <p className="text-[10px] text-slate-400">
                      {uploadedBrochure ? `${uploadedBrochure.size} • Attached` : "Upload PDF Of Brochure"}
                    </p>
                  </div>
                </div>

                <div
                  onClick={() => {
                    if (uploadedBrochure) {
                      toast.success(`Viewing brochure: ${uploadedBrochure.name}`);
                    } else {
                      toast("Please upload a brochure first", { icon: "ℹ️" });
                    }
                  }}
                  className="rounded-2xl border border-slate-200 p-4 flex items-center justify-center bg-white cursor-pointer hover:bg-slate-50 transition-colors"
                >
                  <span className="text-xs font-bold text-[#0B132B]">
                    {uploadedBrochure ? "✓ View Brochure (PDF)" : "View Brochure"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== CELEBRATION SUCCESS SCREEN (SCREENSHOT 5 1:1) ==================== */}
      {isSubmitted && (
        <div className="rounded-3xl border border-slate-200 bg-white p-8 sm:p-12 shadow-sm text-center space-y-8 animate-in fade-in zoom-in-95 duration-300">
          {/* 3D Isometric Building with Confetti Illustration */}
          <div className="relative w-72 sm:w-84 h-64 sm:h-76 mx-auto">
            <Image
              src="/icon/status/submit.svg"
              alt="Property Submitted Successfully"
              fill
              sizes="340px"
              unoptimized
              className="object-contain"
              priority
            />
          </div>

          {/* Heading & Subtitle */}
          <div className="space-y-1.5">
            <h2 className="text-[26px] sm:text-[30px] font-black text-[#0B132B] tracking-tight">
              Property Submitted !
            </h2>
            <p className="text-xs sm:text-[14px] text-slate-500 font-medium">
              Your property has been submited successfully and is under review.
            </p>
          </div>

          {/* 4-Stage Horizontal Status Tracker */}
          <div className="max-w-md mx-auto flex items-center justify-between relative py-2">
            {[
              { label: "Submitted", status: "done" },
              { label: "Verification", status: "active" },
              { label: "Approved", status: "pending" },
              { label: "Live", status: "pending" },
            ].map((step, idx) => (
              <div key={step.label} className="flex flex-col items-center relative z-10">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${step.status === "done"
                      ? "bg-[#00A859] text-white shadow-xs"
                      : step.status === "active"
                        ? "bg-[#1865F2] text-white shadow-xs"
                        : "bg-slate-200 text-slate-400"
                    }`}
                >
                  <Check size={16} strokeWidth={3} />
                </div>
                <span className="text-[11px] font-bold text-slate-700 mt-2">
                  {step.label}
                </span>
              </div>
            ))}
            {/* Connecting line behind circles */}
            <div className="absolute top-[26px] inset-x-8 h-1 bg-slate-200 -z-0">
              <div className="h-full bg-gradient-to-r from-[#00A859] to-[#1865F2] w-1/3" />
            </div>
          </div>

          {/* Green Information Notice Banner */}
          <div className="max-w-xl mx-auto rounded-2xl bg-[#E6F9F0] border border-[#B3F0D2] p-4 flex items-center gap-3.5 text-left">
            <div className="w-8 h-8 rounded-full bg-[#00A859] text-white flex items-center justify-center shrink-0">
              <Check size={18} strokeWidth={3} />
            </div>
            <p className="text-xs font-semibold text-slate-800 leading-snug">
              We Usually Review Approve Listing Within 24 Hours. You Will Be Notified Once Your Property Gets Live.
            </p>
          </div>

          {/* Bottom Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={onComplete}
              className="px-7 py-3 rounded-xl border border-[#1865F2] text-[#1865F2] bg-white hover:bg-blue-50 font-bold text-xs transition-all shadow-2xs cursor-pointer"
            >
              Go to My Properties
            </button>

            <button
              type="button"
              onClick={() => {
                setIsSubmitted(false);
                setCurrentStep(1);
                setActiveDraftId(null);
                if (isEditMode || draftParam) {
                  router.replace(pathname);
                }
              }}
              className="px-8 py-3 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs transition-all shadow-sm cursor-pointer active:scale-98"
            >
              Post Another Property
            </button>
          </div>
        </div>
      )}

      {/* 4. Bottom Action Bar (Figma 1:1) - For steps 2 to 7 */}
      {!isSubmitted && currentStep > 1 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:px-6 shadow-2xs flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handlePrev}
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
          >
            <ArrowLeft size={14} />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-3">
            <Can action="property.create">
              <button
                type="button"
                onClick={handleSaveDraft}
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs disabled:opacity-50"
              >
                <FileText size={14} className="text-slate-400" />
                <span>Save as Draft</span>
              </button>
            </Can>

            {currentStep === 7 ? (
              <Can anyOf={["property.publish", "property.create", "property.update"]}>
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={isSubmitting}
                  className="px-7 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition-all cursor-pointer flex items-center gap-1.5 active:scale-98 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span>
                    {isSubmitting
                      ? isEditMode
                        ? "Updating..."
                        : "Publishing..."
                      : isEditMode
                        ? "Update Listing"
                        : "Publish Listing"}
                  </span>
                  <ArrowRight size={14} />
                </button>
              </Can>
            ) : (
              <Can action="property.create">
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-7 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition-all cursor-pointer flex items-center gap-1.5 active:scale-98"
                >
                  <span>Save & Continue</span>
                  <ArrowRight size={14} />
                </button>
              </Can>
            )}
          </div>
        </div>
      )}

      {/* Hidden File Inputs for Native System File Dialogs */}
      <input
        type="file"
        ref={videoInputRef}
        onChange={handleVideoUpload}
        accept="video/*"
        className="hidden"
      />
      <input
        type="file"
        ref={tourInputRef}
        onChange={handleTourUpload}
        accept=".mp4,.webm,.mov,.zip"
        className="hidden"
      />
      <input
        type="file"
        ref={floorPlanInputRef}
        onChange={handleFloorPlanUpload}
        accept="image/*,.pdf"
        className="hidden"
      />
      <input
        type="file"
        ref={brochureInputRef}
        onChange={handleBrochureUpload}
        accept=".pdf"
        className="hidden"
      />
      <input
        type="file"
        ref={replacePhotoInputRef}
        onChange={handleReplacePhotoFile}
        accept="image/*"
        className="hidden"
      />
    </div>
  );
};
