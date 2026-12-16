"use client";

import { useMemo, useState } from "react";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Edit3, Loader2, Monitor, Smartphone } from "lucide-react";
import { getScopedPortalPath } from "@/lib/auth/access-control";
import { usePermissions } from "@/lib/auth/usePermissions";
import { propertyApi } from "@/lib/features/property/propertyApi";
import {
  getSavedPropertyDrafts,
  isPropertyLive,
  resolvePropertyImageUrl,
} from "@/lib/features/property/propertyAdapter";
import {
  createInitialFormState,
  mapApiPropertyToFormState,
  mapDraftToFormState,
} from "@/components/post-property/helpers";
import { loadLegacyLocalProperties } from "@/components/properties/helpers";
import { ReviewStep } from "@/components/post-property/steps/ReviewStep";
import type {
  PostPropertyFormState,
  UploadedPhotoItem,
} from "@/components/post-property/types";

interface ApiImageLike {
  id?: string;
  url?: string;
  imageUrl?: string;
  tag?: string;
  isFeatured?: boolean;
}

export function PropertyPreviewView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams<{ propertyId: string }>();
  const searchParams = useSearchParams();
  const { userScope } = usePermissions();

  const propertyId = decodeURIComponent(params?.propertyId || "");
  const propertiesBaseHref = getScopedPortalPath(pathname, userScope, "/property");
  const initialMode = searchParams.get("mode") === "mobile" ? "mobile" : "desktop";

  const [viewMode, setViewMode] = useState<"desktop" | "mobile">(initialMode);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);

  const isUuid = propertyApi.isUUID(propertyId);

  const { data: apiProperty, isLoading } = useQuery({
    queryKey: ["property-preview", propertyId],
    enabled: isUuid,
    queryFn: async () => {
      try {
        const res = await propertyApi.getMyProperty(propertyId);
        if (res?.data) return res.data;
      } catch {
        // Fallback to list lookup if single endpoint fails
      }
      const listRes = await propertyApi.getMyProperties();
      const raw = listRes?.data;
      const arr = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
      return arr.find((item) => item.id === propertyId) ?? null;
    },
  });

  const resolved = useMemo<{
    form: PostPropertyFormState;
    photos: UploadedPhotoItem[];
    statusLabel: string;
    listedBy: string;
  } | null>(() => {
    const base = createInitialFormState();

    // 1. Live / Under-Review Backend Property
    if (apiProperty) {
      const mapped = mapApiPropertyToFormState(apiProperty, base);
      const recordExtra = apiProperty as unknown as {
        images?: Array<string | ApiImageLike>;
        coverImage?: string;
        thumbnailUrl?: string;
        seller?: { name?: string };
      };

      const candidateImages: Array<string | ApiImageLike> = [
        ...(apiProperty.variants?.[0]?.images ?? []),
        ...(apiProperty.variant?.images ?? []),
        ...(Array.isArray(recordExtra.images) ? recordExtra.images : []),
      ];

      const seenUrls = new Set<string>();
      const photos: UploadedPhotoItem[] = [];

      candidateImages.forEach((img, idx) => {
        const rawUrl = typeof img === "string" ? img : img?.url || img?.imageUrl || "";
        if (!rawUrl) return;
        const resolvedUrl = resolvePropertyImageUrl(rawUrl, "");
        if (!resolvedUrl || seenUrls.has(resolvedUrl)) return;
        seenUrls.add(resolvedUrl);
        photos.push({
          id: typeof img === "object" && img?.id ? img.id : `photo-${idx}`,
          img: resolvedUrl,
          tag:
            (typeof img === "object" && (img?.tag || (img?.isFeatured ? "Cover Photo" : undefined))) ||
            (photos.length === 0 ? "Cover" : "Exterior"),
        });
      });

      if (photos.length === 0) {
        const fallbackUrl = resolvePropertyImageUrl(
          apiProperty.featuredImage || recordExtra.coverImage || recordExtra.thumbnailUrl
        );
        photos.push({
          id: "photo-0",
          img: fallbackUrl,
          tag: "Cover",
        });
      }

      return {
        form: mapped,
        photos,
        statusLabel: isPropertyLive(apiProperty) ? "Live" : "Under Review",
        listedBy: recordExtra.seller?.name || "Seller",
      };
    }

    // 2. Local Draft Property fallback
    const drafts = getSavedPropertyDrafts();
    const matchedDraft = drafts.find(
      (d) => d.draftId === propertyId || `edit-${d.draftId}` === propertyId
    );
    if (matchedDraft) {
      return {
        form: mapDraftToFormState(matchedDraft),
        photos: [
          {
            id: "photo-0",
            img: "/images/properties/tower-popular-figma.jpg",
            tag: "Cover",
          },
        ],
        statusLabel: "Draft Preview",
        listedBy: matchedDraft.agencyName || "Seller",
      };
    }

    // 3. Legacy Local Property fallback
    const legacyList = loadLegacyLocalProperties();
    const legacyItem = legacyList.find((item) => item.id === propertyId);
    if (legacyItem) {
      return {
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
            tag: "Cover",
          },
        ],
        statusLabel: legacyItem.status || "Under Review",
        listedBy: "Seller",
      };
    }

    return null;
  }, [apiProperty, propertyId]);

  if (isUuid && isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-500 font-jakarta">
        <Loader2 className="animate-spin text-[#1865F2]" size={28} />
        <p className="text-xs font-semibold">Loading listing review preview...</p>
      </div>
    );
  }

  if (!resolved) {
    return (
      <div className="max-w-lg mx-auto my-12 rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-3 font-jakarta">
        <h2 className="text-base font-bold text-[#0B132B]">Property Preview Unavailable</h2>
        <p className="text-xs text-slate-500">
          We couldn&apos;t load this listing&apos;s preview details. Please return to My Properties and try again.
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

  const activePhotoId = selectedPhotoId || resolved.photos[0]?.id || "photo-0";

  return (
    <div className="space-y-5 font-jakarta pb-14 antialiased">
      {/* Sticky Top Control Bar */}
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
              <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                {resolved.statusLabel}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Read-only buyer preview of your listing
            </p>
          </div>
        </div>

        {/* Desktop / Mobile Switcher + Edit Button */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center p-1 rounded-xl border border-slate-200 bg-slate-50">
            <button
              type="button"
              onClick={() => setViewMode("desktop")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === "desktop"
                  ? "bg-[#1865F2] text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Monitor size={13} />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("mobile")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === "mobile"
                  ? "bg-[#1865F2] text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Smartphone size={13} />
              <span>Mobile</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              router.push(`${propertiesBaseHref}/add-new?edit=${encodeURIComponent(propertyId)}`)
            }
            className="px-4 py-2 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] hover:bg-blue-100 text-[#1865F2] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Edit3 size={13} />
            <span>Edit Listing</span>
          </button>
        </div>
      </div>

      {/* Exact ReviewStep Design */}
      <div
        className={`mx-auto transition-all duration-300 ${
          viewMode === "mobile"
            ? "max-w-[420px] rounded-[28px] border-4 border-slate-800 bg-slate-50 p-4 shadow-2xl"
            : "w-full"
        }`}
      >
        <ReviewStep
          form={resolved.form}
          listedUserName={resolved.listedBy}
          isEditMode={true}
          uploadedPhotos={resolved.photos}
          selectedPhotoId={activePhotoId}
          uploadedVideo={null}
          uploadedTour={null}
          uploadedFloorPlan={null}
          uploadedBrochure={null}
          onChange={() => {}}
          onDomainChange={() => {}}
          onSelectPhoto={setSelectedPhotoId}
          onTriggerPhotoUpload={() =>
            router.push(`${propertiesBaseHref}/add-new?edit=${encodeURIComponent(propertyId)}`)
          }
          onDropPhotos={() => {}}
          onReorderPhotos={() => {}}
          onRemovePhoto={() => {}}
          onSetCoverPhoto={(id) => setSelectedPhotoId(id)}
          onTriggerReplacePhoto={() =>
            router.push(`${propertiesBaseHref}/add-new?edit=${encodeURIComponent(propertyId)}`)
          }
          onUpdatePhotoTag={() => {}}
          onTriggerVideoUpload={() => {}}
          onRemoveVideo={() => {}}
          onTriggerTourUpload={() => {}}
          onRemoveTour={() => {}}
          onTriggerFloorPlanUpload={() => {}}
          onRemoveFloorPlan={() => {}}
          onTriggerBrochureUpload={() => {}}
        />
      </div>
    </div>
  );
}
