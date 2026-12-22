"use client";

import { Suspense, useMemo, useState } from "react";
import Image from "next/image";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ArrowLeft,
  BadgeCheck,
  Bath,
  BedDouble,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Compass,
  Download,
  Edit3,
  Eye,
  FileText,
  Heart,
  Images,
  IndianRupee,
  Layers,
  Loader2,
  MapPin,
  Maximize2,
  Monitor,
  Phone,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageLoader } from "@/components/ui/PageLoader";
import { getScopedPortalPath } from "@/helpers/accessControl";
import { usePermissions } from "@/helpers/usePermissions";
import { propertyApi } from "@/modules/property/property.api";
import {
  formatApiErrorMessage,
  formatPriceInr,
  getSavedPropertyDrafts,
  isPropertyLive,
  isUnoptimizedPropertyImage,
  loadLegacyLocalProperties,
  resolvePropertyImageUrl,
} from "@/modules/property/property.helpers";
import {
  AMENITY_ICONS,
  CITY_COORDINATES,
  INCLUSION_GRID_ITEMS,
  INCLUSION_TOGGLE_ITEMS,
  type PostPropertyFormState,
  type UploadedPhotoItem,
} from "@/modules/post-property/postProperty.constants";
import {
  calculateDiscountPercent,
  createInitialFormState,
  isPlotDomain,
  isResidentialDomain,
  mapApiPropertyToFormState,
  mapDraftToFormState,
  parseNumericValue,
} from "@/modules/post-property/postProperty.helpers";
import { PropertyLocationMap } from "@/modules/post-property/PropertyLocationMap";
import type { PortalPropertyRecord } from "@/types";

interface ApiImageLike {
  id?: string;
  url?: string;
  imageUrl?: string;
  tag?: string;
  isFeatured?: boolean;
}

const AREA_UNIT_LABELS: Record<PostPropertyFormState["areaUnit"], string> = {
  sqft: "sq.ft",
  sqyd: "sq.yd",
  sqmt: "sq.m",
};

const INCLUSION_LABEL_BY_KEY = new Map<string, string>([
  ...INCLUSION_GRID_ITEMS.map((item) => [item.key, item.label] as const),
  ...INCLUSION_TOGGLE_ITEMS.map((item) => [item.key, item.lines.join(" ")] as const),
]);

function extractPreviewImages(record: PortalPropertyRecord): UploadedPhotoItem[] {
  const extra = record as unknown as {
    images?: Array<string | ApiImageLike>;
    coverImage?: string;
    thumbnailUrl?: string;
  };
  const candidates: Array<string | ApiImageLike> = [
    ...(record.variants?.[0]?.images ?? []),
    ...(record.variant?.images ?? []),
    ...(Array.isArray(extra.images) ? extra.images : []),
  ];

  const seen = new Set<string>();
  const photos: UploadedPhotoItem[] = [];

  candidates.forEach((img, idx) => {
    const rawUrl = typeof img === "string" ? img : img?.url || img?.imageUrl || "";
    if (!rawUrl) return;
    const resolvedUrl = resolvePropertyImageUrl(rawUrl, "");
    if (!resolvedUrl || seen.has(resolvedUrl)) return;
    seen.add(resolvedUrl);
    photos.push({
      id: typeof img === "object" && img?.id ? img.id : `photo-${idx}`,
      img: resolvedUrl,
      tag:
        (typeof img === "object" && (img?.tag || (img?.isFeatured ? "Cover Photo" : undefined))) ||
        (photos.length === 0 ? "Cover Photo" : `Photo ${photos.length + 1}`),
    });
  });

  if (photos.length === 0) {
    photos.push({
      id: "photo-0",
      img: resolvePropertyImageUrl(
        record.featuredImage || extra.coverImage || extra.thumbnailUrl
      ),
      tag: "Cover Photo",
    });
  }

  return photos;
}

export function PropertyPreviewView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams<{ propertyId: string }>();
  const searchParams = useSearchParams();
  const { userScope } = usePermissions();

  const routeKey = decodeURIComponent(params?.propertyId || "");
  const propertiesBaseHref = getScopedPortalPath(pathname, userScope, "/property");
  const initialMode = searchParams.get("mode") === "mobile" ? "mobile" : "desktop";

  const [viewMode, setViewMode] = useState<"desktop" | "mobile">(initialMode);
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [downloadingBrochure, setDownloadingBrochure] = useState(false);

  const isUuid = propertyApi.isUUID(routeKey);

  const { data: apiProperty, isLoading } = useQuery({
    queryKey: ["property-preview", routeKey],
    enabled: Boolean(routeKey) && !routeKey.startsWith("draft-"),
    queryFn: async (): Promise<PortalPropertyRecord | null> => {
      if (isUuid) {
        try {
          const res = await propertyApi.getMyProperty(routeKey);
          if (res?.data) return res.data;
        } catch {
          // Fall back to list lookup below
        }
      }

      const listRes = await propertyApi.getMyProperties({ limit: 100 });
      const raw = listRes?.data;
      const arr = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
      const matched = arr.find(
        (item) => item.id === routeKey || (item.slug && item.slug === routeKey)
      );
      if (!matched) return null;

      try {
        const detailRes = await propertyApi.getMyProperty(matched.id);
        return detailRes?.data ?? matched;
      } catch {
        return matched;
      }
    },
  });

  const resolved = useMemo(() => {
    const base = createInitialFormState();

    if (apiProperty) {
      const form = mapApiPropertyToFormState(apiProperty, base);
      const extra = apiProperty as unknown as {
        seller?: { name?: string };
        user?: { sellerProfile?: { displayName?: string; companyName?: string } };
        organization?: { name?: string };
      };
      const primaryVariant = apiProperty.variants?.[0] ?? apiProperty.variant;
      const sellerName =
        extra.seller?.name ||
        extra.organization?.name ||
        extra.user?.sellerProfile?.displayName ||
        extra.user?.sellerProfile?.companyName ||
        "Property Owner";

      return {
        propertyId: apiProperty.id,
        slug: apiProperty.slug,
        propertyCode: apiProperty.propertyCode,
        listedByRole: apiProperty.listedBy || "OWNER",
        listedBy: sellerName,
        form,
        photos: extractPreviewImages(apiProperty),
        statusLabel: isPropertyLive(apiProperty) ? "Live" : "Under Review",
        isLive: isPropertyLive(apiProperty),
        viewsCount: apiProperty.viewsCount ?? 0,
        likesCount: apiProperty.likesCount ?? 0,
        primaryVariantId: primaryVariant?.id,
        brochureUrl: primaryVariant?.brochure ?? null,
        floorPlan: primaryVariant?.floorPlans?.[0] ?? null,
        canEdit: true,
      };
    }

    const drafts = getSavedPropertyDrafts();
    const matchedDraft = drafts.find(
      (d) => d.draftId === routeKey || `edit-${d.draftId}` === routeKey
    );
    if (matchedDraft) {
      return {
        propertyId: matchedDraft.draftId || routeKey,
        slug: undefined,
        propertyCode: undefined,
        listedByRole: matchedDraft.sellerRole || "Owner",
        listedBy: matchedDraft.agencyName || "Draft Owner",
        form: mapDraftToFormState(matchedDraft),
        photos: [
          {
            id: "photo-0",
            img: "/images/properties/tower-popular-figma.jpg",
            tag: "Cover Photo",
          },
        ],
        statusLabel: "Draft Preview",
        isLive: false,
        viewsCount: 0,
        likesCount: 0,
        primaryVariantId: undefined,
        brochureUrl: null,
        floorPlan: null,
        canEdit: true,
      };
    }

    const legacyList = loadLegacyLocalProperties();
    const legacyItem = legacyList.find((item) => item.id === routeKey);
    if (legacyItem) {
      return {
        propertyId: legacyItem.id,
        slug: undefined,
        propertyCode: undefined,
        listedByRole: "Owner",
        listedBy: "Seller",
        form: {
          ...base,
          societyName: legacyItem.subtitle || legacyItem.title,
          selectedLocality: legacyItem.location,
          selectedCity: legacyItem.city || "",
          totalPrice: legacyItem.price.replace(/[^\d.,]/g, ""),
          selectedSubtype: legacyItem.propertyType || base.selectedSubtype,
        },
        photos: [
          {
            id: "photo-0",
            img: resolvePropertyImageUrl(legacyItem.image),
            tag: "Cover Photo",
          },
        ],
        statusLabel: legacyItem.status || "Under Review",
        isLive: false,
        viewsCount: 0,
        likesCount: 0,
        primaryVariantId: undefined,
        brochureUrl: null,
        floorPlan: null,
        canEdit: false,
      };
    }

    return null;
  }, [apiProperty, routeKey]);

  const handleModeSwitch = (mode: "desktop" | "mobile") => {
    setViewMode(mode);
    const targetUrl =
      mode === "mobile" ? `${pathname}?mode=mobile` : pathname;
    window.history.replaceState(null, "", targetUrl);
  };

  const handleDownloadBrochure = async () => {
    if (!resolved) return;
    if (resolved.propertyId && resolved.primaryVariantId && propertyApi.isUUID(resolved.propertyId)) {
      setDownloadingBrochure(true);
      try {
        const blob = await propertyApi.getBrochure(resolved.propertyId, resolved.primaryVariantId);
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${(resolved.slug || "property").replace(/[^a-z0-9-]+/gi, "-")}-brochure.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        toast.success("Brochure downloaded");
        return;
      } catch (err) {
        if (!resolved.brochureUrl) {
          toast.error(formatApiErrorMessage(err, "Brochure PDF is not available yet."));
          setDownloadingBrochure(false);
          return;
        }
      } finally {
        setDownloadingBrochure(false);
      }
    }

    if (resolved.brochureUrl) {
      window.open(resolvePropertyImageUrl(resolved.brochureUrl), "_blank", "noopener,noreferrer");
    } else {
      toast("No brochure PDF attached to this listing yet.", { icon: "ℹ️" });
    }
  };

  if (isLoading && !resolved) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-500 font-jakarta">
        <Loader2 className="animate-spin text-[#1865F2]" size={28} />
        <p className="text-xs font-semibold">Loading buyer listing preview...</p>
      </div>
    );
  }

  if (!resolved) {
    return (
      <div className="max-w-lg mx-auto my-12 rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-3 font-jakarta">
        <h2 className="text-base font-bold text-[#0B132B]">Property Preview Unavailable</h2>
        <p className="text-xs text-slate-500">
          We couldn&apos;t find this listing&apos;s preview details. Return to My Properties and open it again.
        </p>
        <button
          type="button"
          onClick={() => router.push(propertiesBaseHref)}
          className="px-5 py-2.5 rounded-xl bg-[#1865F2] text-white text-xs font-bold hover:bg-blue-700 cursor-pointer"
        >
          Back to My Properties
        </button>
      </div>
    );
  }

  const { form, photos } = resolved;
  const isMobilePreview = viewMode === "mobile";
  const isSell = form.propertyCategory === "Sell";
  const isResidential = isResidentialDomain(form);
  const isPlot = isPlotDomain(form);
  const safePhotoIndex = Math.min(selectedPhotoIdx, Math.max(0, photos.length - 1));
  const coverPhoto = photos[safePhotoIndex] ?? photos[0];
  const sideThumbnails = photos.slice(0, 4);

  const activePriceStr = isSell ? form.totalPrice : form.monthlyRent;
  const activePriceNum = parseNumericValue(activePriceStr);
  const mrpNum = isSell ? parseNumericValue(form.salesPrice) : 0;
  const discountPercent = isSell ? calculateDiscountPercent(form.salesPrice, form.totalPrice) : 0;
  const unitLabel = AREA_UNIT_LABELS[form.areaUnit] ?? "sq.ft";
  const titlePrefix = isResidential ? `${form.bhk} ` : "";
  const displayTitle = `${titlePrefix}${form.selectedSubtype} in ${
    form.societyName || form.selectedLocality || "Prime Location"
  }`;
  const fullLocation = [form.selectedLocality, form.selectedCity, form.selectedState, form.pinCode]
    .map((v) => v.trim())
    .filter(Boolean)
    .join(", ");

  const activeInclusions = Object.entries(form.inclusions)
    .filter(([, count]) => count > 0)
    .map(([key, count]) => ({
      key,
      label: INCLUSION_LABEL_BY_KEY.get(key) ?? key,
      count,
    }));

  const selectedAmenities = form.selectedAmenityIds.map((id) => {
    const match = AMENITY_ICONS.find((a) => a.id === id);
    return {
      id,
      label: match?.label ?? id,
      iconSrc: match?.iconSrc,
    };
  });

  const cityCoords = CITY_COORDINATES[form.selectedCity] ?? { lat: 28.4744, lng: 77.504 };
  const mapLat =
    typeof form.latitude === "number" && Number.isFinite(form.latitude)
      ? form.latitude
      : cityCoords.lat;
  const mapLng =
    typeof form.longitude === "number" && Number.isFinite(form.longitude)
      ? form.longitude
      : cityCoords.lng;

  const editHref = `${propertiesBaseHref}/add-new?edit=${encodeURIComponent(resolved.propertyId)}`;
  const healthHref = `${propertiesBaseHref}/health-score/${encodeURIComponent(
    resolved.slug || displayTitle
  )}`;

  return (
    <div className="space-y-5 font-jakarta pb-14 antialiased">
      {/* Top Preview Control Bar */}
      <div className="rounded-2xl border border-slate-200/90 bg-white px-4 sm:px-6 py-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3 sticky top-2 z-20">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(propertiesBaseHref)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Back</span>
          </button>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-bold text-[#0B132B]">
                Property Listing Preview
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${
                  resolved.isLive
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-amber-50 text-amber-700 border-amber-200"
                }`}
              >
                {resolved.statusLabel}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Read-only buyer preview — see how buyers experience your listing
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center p-1 rounded-xl border border-slate-200 bg-slate-50">
            <button
              type="button"
              onClick={() => handleModeSwitch("desktop")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                !isMobilePreview
                  ? "bg-[#1865F2] text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Monitor size={13} />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch("mobile")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                isMobilePreview
                  ? "bg-[#1865F2] text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Smartphone size={13} />
              <span>Mobile</span>
            </button>
          </div>

          {resolved.canEdit && (
            <button
              type="button"
              onClick={() => router.push(editHref)}
              className="px-4 py-2 rounded-xl bg-[#EAF2FF] border border-[#BFDBFE] hover:bg-blue-100 text-[#1865F2] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Edit3 size={13} />
              <span>Edit Listing</span>
            </button>
          )}
        </div>
      </div>

      {/* Buyer Listing Preview Container */}
      <div
        className={`mx-auto transition-all duration-300 ${
          isMobilePreview
            ? "max-w-[430px] rounded-[34px] border-[6px] border-slate-900 bg-[#F8FAFC] p-3.5 shadow-2xl space-y-4"
            : "w-full space-y-5"
        }`}
      >
        {isMobilePreview && (
          <div className="mx-auto w-24 h-1.5 rounded-full bg-slate-300 mb-1" />
        )}

        {/* Hero Gallery + Key Summary Card */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-6 shadow-2xs space-y-5">
          {/* Gallery */}
          <div className={`grid gap-3 ${isMobilePreview ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-12"}`}>
            <div
              onClick={() => setGalleryOpen(true)}
              className={`relative overflow-hidden rounded-2xl bg-slate-100 cursor-pointer group ${
                isMobilePreview ? "h-56" : "lg:col-span-8 h-[280px] sm:h-[380px]"
              }`}
            >
              <Image
                src={coverPhoto.img}
                alt={displayTitle}
                fill
                unoptimized={isUnoptimizedPropertyImage(coverPhoto.img)}
                className="object-cover group-hover:scale-[1.02] transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15" />

              <div className="absolute top-3.5 left-3.5 flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-[#1865F2] text-white text-[11px] font-bold shadow-xs">
                  {isSell ? "For Sale" : form.propertyCategory} • {form.selectedSubtype}
                </span>
                <span className="px-3 py-1 rounded-full bg-white/95 text-[#0B132B] text-[11px] font-bold shadow-xs">
                  {form.constructionStatus}
                </span>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setGalleryOpen(true);
                }}
                className="absolute bottom-3.5 right-3.5 px-3.5 py-2 rounded-xl bg-white/95 hover:bg-white text-[#0B132B] text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <Images size={14} className="text-[#1865F2]" />
                <span>View All {photos.length} Photos</span>
              </button>
            </div>

            {/* Thumbnail Column / Strip */}
            <div
              className={
                isMobilePreview
                  ? "grid grid-cols-4 gap-2"
                  : "lg:col-span-4 grid grid-cols-4 lg:grid-cols-2 gap-2.5"
              }
            >
              {sideThumbnails.map((photo, idx) => {
                const isActive = idx === safePhotoIndex;
                const extraCount = idx === 3 && photos.length > 4 ? photos.length - 4 : 0;
                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() =>
                      extraCount > 0 ? setGalleryOpen(true) : setSelectedPhotoIdx(idx)
                    }
                    className={`relative rounded-xl overflow-hidden bg-slate-100 border transition-all cursor-pointer ${
                      isMobilePreview ? "h-16" : "h-20 lg:h-[185px]"
                    } ${
                      isActive
                        ? "border-2 border-[#1865F2] ring-2 ring-[#1865F2]/20"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <Image
                      src={photo.img}
                      alt={photo.tag}
                      fill
                      unoptimized={isUnoptimizedPropertyImage(photo.img)}
                      className="object-cover"
                    />
                    {extraCount > 0 && (
                      <div className="absolute inset-0 bg-black/55 flex items-center justify-center text-white text-xs font-extrabold">
                        +{extraCount} more
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title, Location & Price Header */}
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pt-1">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {resolved.propertyCode && (
                  <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10.5px] font-bold">
                    {resolved.propertyCode}
                  </span>
                )}
                {form.reraNumber && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10.5px] font-bold">
                    <ShieldCheck size={12} />
                    RERA: {form.reraNumber}
                  </span>
                )}
              </div>

              <h1
                className={`font-extrabold text-[#0B132B] leading-snug ${
                  isMobilePreview ? "text-lg" : "text-xl sm:text-2xl"
                }`}
              >
                {displayTitle}
              </h1>

              <p className="flex items-start gap-1.5 text-xs sm:text-[13px] text-slate-500">
                <MapPin size={15} className="text-[#1865F2] shrink-0 mt-0.5" />
                <span>{fullLocation || "Location details not added yet"}</span>
              </p>
            </div>

            <div className={`${isMobilePreview ? "pt-2 border-t border-slate-100" : "md:text-right"} shrink-0`}>
              <span className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                {isSell ? "Expected Price" : "Monthly Rent"}
              </span>
              <div className="flex items-baseline gap-2 md:justify-end">
                <span className="text-2xl sm:text-[26px] font-black text-[#1865F2]">
                  {formatPriceInr(activePriceNum)}
                </span>
                {!isSell && <span className="text-xs text-slate-500 font-semibold">/ month</span>}
              </div>

              {(mrpNum > activePriceNum && discountPercent > 0) || form.pricePerSqft ? (
                <div className="flex flex-wrap items-center gap-2 mt-1 md:justify-end">
                  {mrpNum > activePriceNum && discountPercent > 0 && (
                    <>
                      <span className="text-xs text-slate-400 line-through">
                        {formatPriceInr(mrpNum)}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 text-[10px] font-bold border border-rose-200">
                        {discountPercent}% OFF
                      </span>
                    </>
                  )}
                  {form.pricePerSqft && (
                    <span className="text-[11px] font-semibold text-slate-500">
                      ₹ {form.pricePerSqft} / {unitLabel}
                    </span>
                  )}
                </div>
              ) : null}
            </div>
          </div>

          {/* Quick Specs Strip */}
          <div
            className={`grid gap-3 pt-4 border-t border-slate-100 ${
              isMobilePreview ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6"
            }`}
          >
            <div className="rounded-xl bg-slate-50/80 border border-slate-100 p-3 flex items-center gap-2.5">
              <Maximize2 size={16} className="text-[#1865F2] shrink-0" />
              <div className="min-w-0">
                <span className="block text-[10px] text-slate-400 font-semibold">Built-up Area</span>
                <span className="block text-xs font-bold text-[#0B132B] truncate">
                  {form.builtUpArea ? `${form.builtUpArea} ${unitLabel}` : "—"}
                </span>
              </div>
            </div>

            {isResidential && (
              <div className="rounded-xl bg-slate-50/80 border border-slate-100 p-3 flex items-center gap-2.5">
                <BedDouble size={16} className="text-[#1865F2] shrink-0" />
                <div className="min-w-0">
                  <span className="block text-[10px] text-slate-400 font-semibold">Configuration</span>
                  <span className="block text-xs font-bold text-[#0B132B] truncate">{form.bhk}</span>
                </div>
              </div>
            )}

            {!isPlot && (
              <div className="rounded-xl bg-slate-50/80 border border-slate-100 p-3 flex items-center gap-2.5">
                <Bath size={16} className="text-[#1865F2] shrink-0" />
                <div className="min-w-0">
                  <span className="block text-[10px] text-slate-400 font-semibold">Bathrooms</span>
                  <span className="block text-xs font-bold text-[#0B132B] truncate">
                    {form.floorPlanCounts.Bathrooms ?? 1} Baths
                    {(form.floorPlanCounts.Balconies ?? 0) > 0
                      ? ` • ${form.floorPlanCounts.Balconies} Bal`
                      : ""}
                  </span>
                </div>
              </div>
            )}

            {!isPlot && (
              <div className="rounded-xl bg-slate-50/80 border border-slate-100 p-3 flex items-center gap-2.5">
                <Layers size={16} className="text-[#1865F2] shrink-0" />
                <div className="min-w-0">
                  <span className="block text-[10px] text-slate-400 font-semibold">Floor</span>
                  <span className="block text-xs font-bold text-[#0B132B] truncate">
                    {form.floorNumber} of {form.totalFloor}
                  </span>
                </div>
              </div>
            )}

            {!isPlot && (
              <div className="rounded-xl bg-slate-50/80 border border-slate-100 p-3 flex items-center gap-2.5">
                <Building2 size={16} className="text-[#1865F2] shrink-0" />
                <div className="min-w-0">
                  <span className="block text-[10px] text-slate-400 font-semibold">Furnishing</span>
                  <span className="block text-xs font-bold text-[#0B132B] truncate">
                    {form.furnishType}
                  </span>
                </div>
              </div>
            )}

            <div className="rounded-xl bg-slate-50/80 border border-slate-100 p-3 flex items-center gap-2.5">
              <Compass size={16} className="text-[#1865F2] shrink-0" />
              <div className="min-w-0">
                <span className="block text-[10px] text-slate-400 font-semibold">Facing</span>
                <span className="block text-xs font-bold text-[#0B132B] truncate">{form.facing}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Grid: Details Left + Seller Contact Right */}
        <div className={`grid gap-5 items-start ${isMobilePreview ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-12"}`}>
          {/* Left Details Column */}
          <div className={`${isMobilePreview ? "" : "lg:col-span-8"} space-y-5`}>
            {/* About Property & Highlights */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="flex items-center gap-2 text-[15px] font-bold text-[#0B132B]">
                <span className="w-[3px] h-4 bg-[#1865F2] rounded-full inline-block" />
                <span>About This Property</span>
              </div>

              <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed whitespace-pre-line">
                {form.aboutDescription ||
                  `Well-maintained ${displayTitle} located in ${fullLocation || "a prime neighborhood"}.`}
              </p>

              {form.propertyHighlights.length > 0 && (
                <div className="pt-2 space-y-2">
                  <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    Key Highlights
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {form.propertyHighlights.map((highlight) => (
                      <span
                        key={highlight}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F4F8FF] border border-[#DBEAFE] text-[#1865F2] text-xs font-semibold"
                      >
                        <CheckCircle2 size={13} />
                        <span>{highlight}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Pricing Breakdown */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="flex items-center gap-2 text-[15px] font-bold text-[#0B132B]">
                <span className="w-[3px] h-4 bg-[#1865F2] rounded-full inline-block" />
                <span>Pricing &amp; Charges Breakdown</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <span className="block text-[10px] text-slate-400 font-semibold">
                    {isSell ? "Offer Price" : "Monthly Rent"}
                  </span>
                  <span className="block text-xs font-extrabold text-[#0B132B] mt-0.5">
                    {formatPriceInr(activePriceNum)}
                  </span>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <span className="block text-[10px] text-slate-400 font-semibold">Maintenance</span>
                  <span className="block text-xs font-bold text-[#0B132B] mt-0.5">
                    {form.maintenanceCharges ? `₹ ${form.maintenanceCharges}` : "—"}
                  </span>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <span className="block text-[10px] text-slate-400 font-semibold">Booking Amount</span>
                  <span className="block text-xs font-bold text-[#0B132B] mt-0.5">
                    {form.bookingAmount ? `₹ ${form.bookingAmount}` : "—"}
                  </span>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <span className="block text-[10px] text-slate-400 font-semibold">Other Charges</span>
                  <span className="block text-xs font-bold text-[#0B132B] mt-0.5">
                    {form.otherCharges ? `₹ ${form.otherCharges}` : "—"}
                  </span>
                </div>
              </div>

              {form.priceJustification && (
                <div className="rounded-xl bg-[#F4F8FF] border border-[#E3ECFF] p-3.5 text-xs text-slate-700 flex items-start gap-2.5">
                  <IndianRupee size={15} className="text-[#1865F2] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-[#0B132B] block mb-0.5">
                      Why This Price Fits
                    </span>
                    <span>{form.priceJustification}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Amenities & Furnishings */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="flex items-center gap-2 text-[15px] font-bold text-[#0B132B]">
                <span className="w-[3px] h-4 bg-[#1865F2] rounded-full inline-block" />
                <span>Amenities &amp; Society Features</span>
              </div>

              {selectedAmenities.length > 0 ? (
                <div
                  className={`grid gap-2.5 ${
                    isMobilePreview ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4"
                  }`}
                >
                  {selectedAmenities.map((amenity) => (
                    <div
                      key={amenity.id}
                      className="rounded-xl border border-slate-200/80 bg-white px-3 py-2.5 flex items-center gap-2.5"
                    >
                      {amenity.iconSrc ? (
                        <Image
                          src={amenity.iconSrc}
                          alt={amenity.label}
                          width={20}
                          height={20}
                          className="object-contain shrink-0"
                        />
                      ) : (
                        <Sparkles size={16} className="text-[#1865F2] shrink-0" />
                      )}
                      <span className="text-xs font-semibold text-slate-700 truncate">
                        {amenity.label}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">No amenities specified yet.</p>
              )}

              {activeInclusions.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    Furnishings &amp; Inclusions
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {activeInclusions.map((inc) => (
                      <span
                        key={inc.key}
                        className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700"
                      >
                        {inc.label} × {inc.count}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Floor Plan & Brochure */}
            {(resolved.floorPlan?.url || resolved.brochureUrl || resolved.primaryVariantId) && (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[15px] font-bold text-[#0B132B]">
                    <span className="w-[3px] h-4 bg-[#1865F2] rounded-full inline-block" />
                    <span>Floor Plan &amp; Brochure</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDownloadBrochure()}
                    disabled={downloadingBrochure}
                    className="px-4 py-2 rounded-xl bg-[#EAF2FF] hover:bg-blue-100 text-[#1865F2] text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Download size={14} />
                    <span>{downloadingBrochure ? "Downloading..." : "Download Brochure"}</span>
                  </button>
                </div>

                {resolved.floorPlan?.url && (
                  <div className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-3 bg-slate-50/70">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText size={18} className="text-[#1865F2] shrink-0" />
                      <span className="text-xs font-bold text-[#0B132B] truncate">
                        {resolved.floorPlan.title || "Attached Floor Plan"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        window.open(
                          resolvePropertyImageUrl(resolved.floorPlan?.url),
                          "_blank",
                          "noopener,noreferrer"
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#1865F2] text-[11px] font-bold text-[#1865F2] cursor-pointer shrink-0"
                    >
                      Open
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Location & Map */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="flex items-center gap-2 text-[15px] font-bold text-[#0B132B]">
                <span className="w-[3px] h-4 bg-[#1865F2] rounded-full inline-block" />
                <span>Location &amp; Connectivity</span>
              </div>

              <div className="relative h-64 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                <PropertyLocationMap
                  latitude={mapLat}
                  longitude={mapLng}
                  mapMode={form.mapMode}
                  label={fullLocation || displayTitle}
                  onChangeCoordinates={() => {}}
                  onChangeMapMode={() => {}}
                />
              </div>

              {apiProperty?.locationAdvantage && (
                <p className="text-xs text-slate-600 leading-relaxed">
                  <span className="font-bold text-[#0B132B]">Nearby &amp; Advantages: </span>
                  {apiProperty.locationAdvantage}
                </p>
              )}
            </div>
          </div>

          {/* Right Sticky Seller Preview Card */}
          <div className={`${isMobilePreview ? "" : "lg:col-span-4 lg:sticky lg:top-24"} space-y-4`}>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#EAF2FF] text-[#1865F2] font-black text-lg flex items-center justify-center shrink-0">
                  {resolved.listedBy.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-sm font-bold text-[#0B132B] truncate">
                      {resolved.listedBy}
                    </h4>
                    <BadgeCheck size={16} className="text-[#1865F2] shrink-0" />
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                    <UserCheck size={12} className="text-emerald-600" />
                    Listed By {resolved.listedByRole}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    toast("Buyer preview: Site visit modal opens here for buyers.", { icon: "📅" })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CalendarCheck size={14} />
                  <span>Book Site Visit</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    toast("Buyer preview: Direct enquiry / call opens here for buyers.", {
                      icon: "📞",
                    })
                  }
                  className="px-3.5 py-2.5 rounded-xl border border-[#1865F2] text-[#1865F2] hover:bg-[#EAF2FF] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Phone size={14} />
                  <span>Contact Seller</span>
                </button>
              </div>
            </div>

            {/* Listing Engagement Summary */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3">
              <h5 className="text-xs font-bold text-[#0B132B] uppercase tracking-wider">
                Seller Quick Insights
              </h5>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-3 flex items-center gap-2.5">
                  <Eye size={16} className="text-[#1865F2]" />
                  <div>
                    <span className="block text-[10px] text-slate-400 font-semibold">Views</span>
                    <span className="block text-sm font-extrabold text-[#0B132B]">
                      {resolved.viewsCount}
                    </span>
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 flex items-center gap-2.5">
                  <Heart size={16} className="text-rose-500" />
                  <div>
                    <span className="block text-[10px] text-slate-400 font-semibold">Likes</span>
                    <span className="block text-sm font-extrabold text-[#0B132B]">
                      {resolved.likesCount}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => router.push(healthHref)}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Activity size={14} className="text-[#1865F2]" />
                  <span>Check Health Score</span>
                </button>
                {resolved.canEdit && (
                  <button
                    type="button"
                    onClick={() => router.push(editHref)}
                    className="w-full px-4 py-2 rounded-xl bg-[#EAF2FF] hover:bg-blue-100 text-xs font-bold text-[#1865F2] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 size={14} />
                    <span>Update Listing Details</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Photo Lightbox Modal */}
      {galleryOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex flex-col items-center justify-center p-4">
          <button
            type="button"
            onClick={() => setGalleryOpen(false)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
            aria-label="Close gallery"
          >
            <X size={20} />
          </button>

          <div className="relative w-full max-w-4xl h-[65vh] rounded-2xl overflow-hidden bg-black">
            <Image
              src={coverPhoto.img}
              alt={coverPhoto.tag}
              fill
              unoptimized={isUnoptimizedPropertyImage(coverPhoto.img)}
              className="object-contain"
            />
          </div>

          <div className="flex items-center gap-2 mt-4 overflow-x-auto max-w-4xl py-1">
            {photos.map((photo, idx) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setSelectedPhotoIdx(idx)}
                className={`relative w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                  idx === safePhotoIndex ? "border-[#1865F2]" : "border-transparent opacity-60 hover:opacity-100"
                }`}
              >
                <Image
                  src={photo.img}
                  alt={photo.tag}
                  fill
                  unoptimized={isUnoptimizedPropertyImage(photo.img)}
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function PortalPropertyPreviewPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading listing preview..." />}>
      <PropertyPreviewView />
    </Suspense>
  );
}
