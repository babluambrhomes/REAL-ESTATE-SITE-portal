"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { Building2, ChevronRight, Eye, Loader2 } from "lucide-react";
import { getScopedPortalPath } from "@/helpers/accessControl";
import { usePermissions } from "@/helpers/usePermissions";
import { useDashboardSummary } from "@/modules/dashboard/dashboard.hooks";
import {
  formatPriceInr,
  isPropertyLive,
  resolvePropertyImageUrl,
} from "@/modules/property/property.helpers";
import { useMyProperties } from "@/modules/property/property.hooks";

export default function PropertyHealthScorePage() {
  const router = useRouter();
  const pathname = usePathname();
  const { userScope } = usePermissions();
  const params = useParams<{ name?: string | string[] }>();
  const { data: properties = [], isLoading } = useMyProperties();
  const { data: dashboardSummary } = useDashboardSummary();
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>("");

  const propertiesPath = getScopedPortalPath(pathname, userScope, "/property");
  const addNewPath = getScopedPortalPath(pathname, userScope, "/property/add-new");

  const firstSegment = Array.isArray(params?.name) ? params.name[0] : params?.name;
  const rawName = typeof firstSegment === "string" ? decodeURIComponent(firstSegment) : "";

  const activeProperty = useMemo(() => {
    if (properties.length === 0) return null;
    if (selectedPropertyId) {
      const found = properties.find((p) => p.id === selectedPropertyId);
      if (found) return found;
    }
    if (rawName && rawName.toLowerCase() !== "property") {
      const normalized = rawName.toLowerCase();
      const matched = properties.find(
        (p) =>
          p.id === rawName ||
          p.title.toLowerCase() === normalized ||
          p.title.toLowerCase().includes(normalized)
      );
      if (matched) return matched;
    }
    return properties[0];
  }, [properties, rawName, selectedPropertyId]);

  const diagnosisPath = getScopedPortalPath(
    pathname,
    userScope,
    `/property/performance-diagnosis/${encodeURIComponent(activeProperty?.title || "property")}`
  );

  const metrics = useMemo(() => {
    if (!activeProperty) return null;

    const firstVariant = activeProperty.variant ?? activeProperty.variants?.[0];
    const imageCount =
      (activeProperty.featuredImage ? 1 : 0) +
      (activeProperty.variant?.images?.length ?? 0) +
      (activeProperty.variants?.reduce((sum, v) => sum + (v.images?.length ?? 0), 0) ?? 0);

    const hasBasic = Boolean(activeProperty.title && activeProperty.propertyType);
    const hasLocation = Boolean(activeProperty.city || activeProperty.addressLine);
    const hasDetails = Boolean(
      (activeProperty.description && activeProperty.description.trim().length >= 20) ||
        firstVariant?.bedrooms ||
        firstVariant?.totalArea
    );
    const hasPrice = Boolean(
      (activeProperty.minPrice && Number(activeProperty.minPrice) > 0) ||
        firstVariant?.price
    );
    const hasSpecs = Boolean(firstVariant?.furnishingStatus || firstVariant?.bathrooms);
    const hasMedia = imageCount > 0;

    const sections = [
      {
        id: "basic",
        title: "Basic Details",
        pct: hasBasic ? 100 : 50,
        completed: hasBasic,
        icon: "/icon/health-score/Group 1686560444 (1).png",
      },
      {
        id: "details",
        title: "Details",
        pct: hasDetails ? 100 : 0,
        completed: hasDetails,
        icon: "/icon/health-score/Group 1686560445.png",
      },
      {
        id: "specs",
        title: "Furnishing & Specs",
        pct: hasSpecs ? 100 : 0,
        completed: hasSpecs,
        icon: "/icon/health-score/Group 1686560446.png",
      },
      {
        id: "location",
        title: "Location",
        pct: hasLocation ? 100 : 0,
        completed: hasLocation,
        icon: "/icon/health-score/Group 1686560447.png",
      },
      {
        id: "price",
        title: "Price",
        pct: hasPrice ? 100 : 0,
        completed: hasPrice,
        icon: "/icon/health-score/Group 1686560448.png",
      },
      {
        id: "media",
        title: "Media",
        pct: hasMedia ? 100 : 0,
        completed: hasMedia,
        icon: "/icon/health-score/Group 1686560449.png",
      },
    ];

    const completedCount = sections.filter((s) => s.completed).length;
    const score = Math.round((completedCount / sections.length) * 100);

    const minPriceNum =
      activeProperty.minPrice !== undefined && activeProperty.minPrice !== null
        ? Number(activeProperty.minPrice)
        : firstVariant?.price
          ? Number(firstVariant.price)
          : NaN;
    const startingPrice =
      !Number.isNaN(minPriceNum) && minPriceNum > 0
        ? formatPriceInr(minPriceNum)
        : "Not set";

    const areaVal = firstVariant?.totalArea;
    const areaText = areaVal ? `${areaVal} Sq. Ft` : "Not set";
    const configText = firstVariant?.bedrooms
      ? `${firstVariant.bedrooms} BHK`
      : activeProperty.propertyType || "Property";
    const furnishingText = firstVariant?.furnishingStatus
      ? firstVariant.furnishingStatus.replace(/_/g, " ")
      : "Not set";
    const primaryImage = resolvePropertyImageUrl(
      activeProperty.featuredImage || firstVariant?.images?.[0]?.url
    );

    const recommendations = [
      !hasMedia && {
        id: "photo",
        icon: "/icon/health-score/Frame (5).png",
        title: "Add property photos",
        desc: "Listings with verified photos receive significantly more buyer enquiries.",
        btn: "Add Photos",
        pct: "+17%",
        badgeColor: "bg-[#FFF3F5] text-[#FF4D6D] border-[#FFE0E6]",
      },
      !hasDetails && {
        id: "details",
        icon: "/icon/health-score/floor-plan-svgrepo-com 1.png",
        title: "Complete description & room dimensions",
        desc: "Add area size, bedrooms, and description for better search matching.",
        btn: "Edit Details",
        pct: "+17%",
        badgeColor: "bg-[#FFFBEB] text-[#F59E0B] border-[#FEF3C7]",
      },
      !hasPrice && {
        id: "price",
        icon: "/icon/health-score/Frame (3).png",
        title: "Set transparent asking price",
        desc: "Priced listings rank higher in buyer budget filters.",
        btn: "Set Price",
        pct: "+17%",
        badgeColor: "bg-[#FFF1F2] text-[#F43F5E] border-[#FFE4E6]",
      },
      !hasSpecs && {
        id: "specs",
        icon: "/icon/health-score/Frame (5).png",
        title: "Add furnishing & room specs",
        desc: "Specify furnishing status and bathrooms to improve search filters.",
        btn: "Edit Specs",
        pct: "+16%",
        badgeColor: "bg-[#EFF6FF] text-[#1865F2] border-[#BFDBFE]",
      },
    ].filter(Boolean) as Array<{
      id: string;
      icon: string;
      title: string;
      desc: string;
      btn: string;
      pct: string;
      badgeColor: string;
    }>;

    return {
      sections,
      completedCount,
      score,
      startingPrice,
      areaText,
      configText,
      floorText: furnishingText,
      primaryImage,
      recommendations,
      kycLabel:
        dashboardSummary?.kyc?.status === "VERIFIED" ? "KYC Verified" : "Pending KYC",
    };
  }, [activeProperty, dashboardSummary?.kyc?.status]);

  if (isLoading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-xs text-slate-500 font-jakarta">
        <Loader2 size={20} className="animate-spin text-[#1865F2]" />
        <span>Loading property health score...</span>
      </div>
    );
  }

  if (!activeProperty || !metrics) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3 font-jakarta">
        <Building2 size={32} className="mx-auto text-slate-300" />
        <h3 className="text-base font-bold text-[#0B132B]">No properties posted yet</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Post your first property to inspect its health score, completeness checklist, and buyer readiness.
        </p>
        <div className="pt-2">
          <Link
            href={addNewPath}
            className="inline-flex px-5 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-bold transition-colors"
          >
            Post Property
          </Link>
        </div>
      </div>
    );
  }

  const editHref = `${addNewPath}?edit=${encodeURIComponent(activeProperty.id)}`;

  return (
    <div className="space-y-6 font-jakarta pb-12 antialiased">
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs text-slate-400 font-normal">
          <Link
            href={propertiesPath}
            className="hover:text-[#1865F2] cursor-pointer transition-colors"
          >
            Properties
          </Link>
          <ChevronRight size={13} className="text-slate-400" />
          <span className="text-slate-600 font-medium truncate">
            {activeProperty.title}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-0.5">
          <div>
            <h1 className="text-[22px] sm:text-[24px] font-bold text-[#0B132B] tracking-tight">
              Property Health Score
            </h1>
            <p className="text-xs sm:text-[13px] text-slate-500 font-normal mt-0.5">
              See how complete your listing is and what improves buyer readiness.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
            <select
              value={activeProperty.id}
              onChange={(e) => setSelectedPropertyId(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#1865F2] max-w-[220px]"
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>

            <Link
              href={diagnosisPath}
              className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#1865F2] text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
            >
              <span>Performance Diagnosis</span>
              <ChevronRight size={13} />
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs flex flex-col md:flex-row gap-5">
          <div className="relative w-full md:w-56 h-48 md:h-auto min-h-[190px] rounded-xl overflow-hidden shrink-0 border border-slate-100 bg-slate-100">
            <Image
              src={metrics.primaryImage}
              alt={activeProperty.title}
              fill
              sizes="(max-width: 768px) 100vw, 224px"
              className="object-cover"
              unoptimized
            />
            <span
              className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold shadow-2xs ${
                isPropertyLive(activeProperty)
                  ? "bg-[#E6F7ED] text-[#00A35C]"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              {isPropertyLive(activeProperty) ? "Live" : "Under Review"}
            </span>
            <button
              type="button"
              onClick={() => router.push(propertiesPath)}
              className="absolute bottom-2.5 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-white/95 hover:bg-white text-slate-800 text-[11px] font-semibold flex items-center justify-center gap-1.5 shadow-md backdrop-blur-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Eye size={13} className="text-slate-700" />
              <span>Manage Listings</span>
            </button>
          </div>

          <div className="flex-1 space-y-2.5 min-w-0">
            <div>
              <h3 className="text-[17px] font-bold text-[#0B132B] truncate">
                {activeProperty.title}
              </h3>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                <Image
                  src="/icon/health-score/icon (3).png"
                  alt="Location"
                  width={11}
                  height={14}
                  className="object-contain shrink-0"
                />
                <span className="truncate">
                  {[metrics.configText, activeProperty.addressLine, activeProperty.city]
                    .filter(Boolean)
                    .join(" • ")}
                </span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-3 pt-1 text-xs">
              <div className="flex items-center gap-2.5">
                <Image src="/icon/health-score/Group (6).png" alt="Price" width={32} height={32} className="h-8 w-auto object-contain shrink-0" />
                <div className="min-w-0">
                  <span className="font-bold text-slate-800 block text-[13px] leading-tight truncate">
                    {metrics.startingPrice}
                  </span>
                  <span className="text-[11px] text-slate-400">Starting Price</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Image src="/icon/health-score/Group 1686560439.png" alt="Area" width={32} height={32} className="h-8 w-auto object-contain shrink-0" />
                <div className="min-w-0">
                  <span className="font-bold text-slate-800 block text-[13px] leading-tight truncate">
                    {metrics.areaText}
                  </span>
                  <span className="text-[11px] text-slate-400">Area</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Image src="/icon/health-score/Frame 1984078297.png" alt="Status" width={32} height={32} className="h-8 w-auto object-contain shrink-0" />
                <div className="min-w-0">
                  <span className="font-bold text-slate-800 block text-[13px] leading-tight truncate">
                    {activeProperty.transactionType || "SALE"}
                  </span>
                  <span className="text-[11px] text-slate-400">Listing Type</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Image src="/icon/health-score/Frame 1984078300.png" alt="Floor" width={32} height={32} className="h-8 w-auto object-contain shrink-0" />
                <div className="min-w-0">
                  <span className="font-bold text-slate-800 block text-[13px] leading-tight truncate">
                    {metrics.floorText}
                  </span>
                  <span className="text-[11px] text-slate-400">Furnishing</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Image src="/icon/health-score/Frame 1984078300 (1).png" alt="Configuration" width={32} height={32} className="h-8 w-auto object-contain shrink-0" />
                <div className="min-w-0">
                  <span className="font-bold text-slate-800 block text-[13px] leading-tight truncate">
                    {metrics.configText}
                  </span>
                  <span className="text-[11px] text-slate-400">Configuration</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Image src="/icon/health-score/Frame 1984078297 (1).png" alt="Verified" width={32} height={32} className="h-8 w-auto object-contain shrink-0" />
                <div className="min-w-0">
                  <span className="font-bold text-slate-800 block text-[13px] leading-tight truncate">
                    {metrics.kycLabel}
                  </span>
                  <span className="text-[11px] text-slate-400">Verification</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <h4 className="text-[15px] font-bold text-[#0B132B]">Buyer Ready Score</h4>
            <span className="text-[11px] text-slate-400 font-normal">
              {metrics.completedCount} / {metrics.sections.length} sections complete
            </span>
          </div>

          <div className="flex items-center gap-5 py-1">
            <div className="relative w-28 h-28 sm:w-32 sm:h-32 shrink-0 flex items-center justify-center">
              <Image
                src="/icon/health-score/Ethereum balance.png"
                alt="Buyer Ready Score"
                width={124}
                height={124}
                className="h-28 w-auto object-contain"
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[26px] font-black text-[#0B132B] tracking-tight leading-none">
                  {metrics.score}%
                </span>
                <span className="text-[10px] text-slate-500 font-medium mt-1">
                  Buyer Ready
                </span>
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-slate-700 flex-1 pl-1">
              {metrics.sections.map((sec) => (
                <div key={sec.id} className="flex items-center gap-2">
                  {sec.completed ? (
                    <Image
                      src="/icon/health-score/Group 1686560450.png"
                      alt="Completed"
                      width={15}
                      height={15}
                      className="object-contain shrink-0"
                    />
                  ) : (
                    <div className="w-[15px] h-[15px] rounded-full bg-[#F59E0B] text-white flex items-center justify-center text-[9px] font-black shrink-0 leading-none">
                      !
                    </div>
                  )}
                  <span
                    className={`text-[11.5px] ${
                      sec.completed ? "font-medium text-slate-800" : "text-slate-500"
                    }`}
                  >
                    {sec.title}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#0B132B]">
              Section Wise Completion
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Complete all sections to get maximum visibility and better leads.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-600">
              {metrics.completedCount} out of {metrics.sections.length} completed
            </span>
            <div className="w-32 h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-[#1865F2] rounded-full transition-all"
                style={{ width: `${metrics.score}%` }}
              />
            </div>
            <span className="text-xs font-bold text-[#0B132B]">{metrics.score}%</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
          {metrics.sections.map((sec) => (
            <div
              key={sec.id}
              className="p-3.5 sm:p-4 rounded-xl border border-slate-200/80 bg-white flex items-center justify-between gap-3 shadow-2xs hover:border-slate-300 transition-colors"
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <Image
                  src={sec.icon}
                  alt={sec.title}
                  width={40}
                  height={40}
                  className="object-contain shrink-0"
                />
                <div className="flex-1 min-w-0 pr-1">
                  <div className="flex items-center justify-between mb-1.5">
                    <h5 className="text-[13px] font-bold text-[#0B132B] truncate">
                      {sec.title}
                    </h5>
                    <span
                      className={`text-[11px] font-bold ${
                        sec.completed ? "text-[#00C49F]" : "text-[#EF4444]"
                      }`}
                    >
                      {sec.pct}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        sec.completed ? "bg-[#00C49F]" : "bg-amber-400"
                      }`}
                      style={{ width: `${sec.pct}%` }}
                    />
                  </div>
                </div>
              </div>

              <Link
                href={editHref}
                className="flex flex-col items-center justify-center shrink-0 text-slate-600 hover:text-[#1865F2] transition-colors pl-2 group"
              >
                <Image
                  src="/icon/health-score/add_circle.png"
                  alt="Edit"
                  width={18}
                  height={18}
                  className="object-contain mb-0.5 group-hover:scale-110 transition-transform"
                />
                <span className="text-[10px] font-semibold tracking-tight">
                  {sec.completed ? "EDIT" : "ADD"}
                </span>
              </Link>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 rounded-xl border border-[#A7F3D0]/60 bg-[#E7F6EF] p-5 sm:p-6 shadow-2xs relative overflow-hidden flex flex-col justify-between min-h-[220px]">
          <div>
            <h4 className="text-base font-bold text-[#0B132B]">
              Benefits Of A Higher Health Score
            </h4>
            <div className="space-y-3.5 pt-4">
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-[#D1FAE5] flex items-center justify-center shrink-0 mt-0.5">
                  <Image src="/icon/health-score/Group (7).png" alt="Visibility" width={18} height={18} className="h-4 w-auto object-contain" />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-[#0B132B]">More Visibility</h5>
                  <p className="text-[11px] text-slate-600">Appear higher in buyer search results</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-[#D1FAE5] flex items-center justify-center shrink-0 mt-0.5">
                  <Image src="/icon/health-score/Frame (1).png" alt="Leads" width={18} height={18} className="h-4 w-auto object-contain" />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-[#0B132B]">Better Leads</h5>
                  <p className="text-[11px] text-slate-600">Receive higher-intent buyer enquiries</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-[#D1FAE5] flex items-center justify-center shrink-0 mt-0.5">
                  <Image src="/icon/health-score/Frame (2).png" alt="Deals" width={18} height={18} className="h-4 w-auto object-contain" />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-[#0B132B]">Fast Deals</h5>
                  <p className="text-[11px] text-slate-600">Complete listings close faster</p>
                </div>
              </div>
            </div>
          </div>

          <div className="absolute right-3 sm:right-5 bottom-2 sm:bottom-3 w-36 sm:w-44 h-32 sm:h-36 shrink-0 pointer-events-none">
            <Image
              src="/icon/health-score/Group 1686560453.png"
              alt="Growth"
              fill
              sizes="(max-width: 640px) 144px, 176px"
              className="object-contain"
            />
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-3">
          <h4 className="text-base font-bold text-[#0B132B]">
            Recommendations For This Property
          </h4>

          {metrics.recommendations.length === 0 ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-5 text-xs text-emerald-800 font-semibold">
              All core listing sections are complete! Your property is 100% Buyer Ready.
            </div>
          ) : (
            <div className="space-y-2.5">
              {metrics.recommendations.map((rec) => (
                <div
                  key={rec.id}
                  className="p-3 rounded-xl border border-slate-200/80 bg-white flex items-center justify-between gap-3 hover:border-slate-300 transition-colors"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#FFF7ED] flex items-center justify-center shrink-0 p-1.5">
                      <Image src={rec.icon} alt={rec.title} width={20} height={20} className="object-contain" />
                    </div>
                    <div className="min-w-0">
                      <h5 className="text-xs font-bold text-[#0B132B] truncate">{rec.title}</h5>
                      <p className="text-[11px] text-slate-500 truncate">{rec.desc}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={editHref}
                      className="px-3 py-1.5 rounded-lg border border-[#2563EB] hover:bg-blue-50 text-[#2563EB] text-[11px] font-semibold transition-colors whitespace-nowrap"
                    >
                      {rec.btn}
                    </Link>
                    <span className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${rec.badgeColor}`}>
                      {rec.pct}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
