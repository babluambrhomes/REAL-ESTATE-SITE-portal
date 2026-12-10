"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ChevronDown, MapPin } from "lucide-react";
import { usePermissions } from "@/lib/auth/usePermissions";
import { getScopedPortalPath } from "@/lib/auth/access-control";
import { crmApi, type ApiEnquiry } from "@/lib/features/crm/crmApi";
import {
  isPropertyLive,
  resolvePropertyImageUrl,
} from "@/lib/features/property/propertyAdapter";
import { useMyProperties } from "@/lib/features/property/useProperties";
import { formatPriceInr } from "@/lib/features/property/propertyAdapter";
import { useAppSelector } from "@/store/hooks";

interface PortalWidgetsProps {
  onPostProperty: () => void;
  onSelectView?: (view: string) => void;
}

const STATUS_BADGE_MAP: Record<string, { label: string; style: string }> = {
  NEW: { label: "New", style: "bg-[#EAF2FF] text-[#1865F2]" },
  CONTACTED: { label: "Contacted", style: "bg-[#FEF3C7] text-[#D97706]" },
  SITE_VISIT: { label: "Site Visit", style: "bg-[#E8F8F0] text-[#00BA63]" },
  CONVERTED: { label: "Converted", style: "bg-emerald-50 text-emerald-700" },
  NOT_RESPOND: { label: "No Reply", style: "bg-[#FFE4E6] text-[#E11D48]" },
  CANCELLED: { label: "Cancelled", style: "bg-[#FFE4E6] text-[#E11D48]" },
};

export const PortalWidgets = ({ onPostProperty, onSelectView }: PortalWidgetsProps) => {
  const pathname = usePathname();
  const { can, canAny, userScope, isOperations } = usePermissions();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const workspaceId = useAppSelector((s) => s.workspace.selectedWorkspaceId);
  const [selectedCity, setSelectedCity] = useState("All Cities");

  const { data: myProperties = [] } = useMyProperties();

  const { data: recentEnquiries = [] } = useQuery<ApiEnquiry[]>({
    queryKey: ["dashboard", "recent-enquiries", workspaceId ?? "individual"],
    enabled: isAuthenticated && !isOperations && can("lead.read"),
    queryFn: async () => {
      const res = await crmApi.getEnquiries({ limit: 5 });
      const raw = res?.data;
      if (Array.isArray(raw)) return raw;
      if (raw && Array.isArray(raw.data)) return raw.data;
      return [];
    },
  });

  const cityOptions = useMemo(() => {
    const cities = new Set<string>();
    for (const p of myProperties) {
      if (p.city) cities.add(p.city);
    }
    return ["All Cities", ...Array.from(cities)];
  }, [myProperties]);

  const featuredProperty = useMemo(() => {
    const pool =
      selectedCity === "All Cities"
        ? myProperties
        : myProperties.filter((p) => p.city === selectedCity);
    return pool.find((p) => isPropertyLive(p)) ?? pool[0] ?? null;
  }, [myProperties, selectedCity]);

  const propertiesHref = getScopedPortalPath(pathname, userScope, "/property");
  const featuredImage = resolvePropertyImageUrl(
    featuredProperty?.featuredImage ||
      featuredProperty?.variant?.images?.[0]?.url ||
      featuredProperty?.variants?.[0]?.images?.[0]?.url
  );
  const featuredMinPrice =
    featuredProperty?.minPrice !== undefined && featuredProperty?.minPrice !== null
      ? Number(featuredProperty.minPrice)
      : NaN;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 font-jakarta">
      {/* 1. Recent Buyer Enquiries (Span 4) */}
      <div className="lg:col-span-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="text-[16px] font-bold text-[#0B132B]">
            Recent Buyer Enquiries
          </h3>
          <button
            type="button"
            onClick={() => onSelectView?.("crm-leads")}
            className={`text-[12px] font-semibold text-[#1865F2] hover:underline flex items-center gap-1 cursor-pointer ${
              can("lead.read") ? "" : "hidden"
            }`}
          >
            <span>View All</span>
            <ArrowRight size={13} />
          </button>
        </div>

        <div className="divide-y divide-slate-100/70 pt-1 flex-1">
          {recentEnquiries.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No buyer enquiries yet.
            </div>
          ) : (
            recentEnquiries.slice(0, 5).map((item) => {
              const badge = STATUS_BADGE_MAP[item.status] ?? {
                label: item.status || "New",
                style: "bg-slate-100 text-slate-600",
              };
              const minPriceNum =
                item.property?.minPrice !== undefined && item.property?.minPrice !== null
                  ? Number(item.property.minPrice)
                  : NaN;
              const priceLabel = !Number.isNaN(minPriceNum)
                ? formatPriceInr(minPriceNum)
                : item.phone || item.email;

              return (
                <div
                  key={item.id}
                  onClick={() => onSelectView?.("crm-leads")}
                  className="flex items-center justify-between gap-3 py-2.5 hover:bg-slate-50/60 px-1 rounded-xl transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-[#EAF2FF] text-[#1865F2] flex items-center justify-center shrink-0 text-xs font-bold">
                      {(item.name?.[0] || "L").toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h5 className="text-[12.5px] font-bold text-[#0B132B] truncate leading-tight">
                        {item.property?.title || item.name || "Enquiry"}
                      </h5>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5 font-normal">
                        {item.name} • {priceLabel}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold shrink-0 ${badge.style}`}
                  >
                    {badge.label}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 2. Featured Portfolio Card (Span 4) */}
      <div className="lg:col-span-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="text-[16px] font-bold text-[#0B132B]">
            Portfolio Spotlight
          </h3>
          <div className="relative">
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="h-7 pl-2.5 pr-6 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-700 bg-white appearance-none cursor-pointer shadow-2xs focus:outline-none"
            >
              {cityOptions.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
            <ChevronDown size={11} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>

        <div className="relative w-full h-[290px] rounded-xl overflow-hidden border border-slate-200/80 bg-slate-100 mt-2">
          <div className="absolute inset-0">
            <Image
              src="/images/map-overview-exact.png"
              alt="Market Overview Map"
              fill
              sizes="(max-width: 1024px) 100vw, 33vw"
              className="object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = "/images/delhi-ncr-map-figma.png";
              }}
            />
          </div>

          {featuredProperty ? (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[225px] bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-10 p-2.5">
              <div className="relative w-full h-22 rounded-xl overflow-hidden mb-2 bg-slate-100">
                <Image
                  src={featuredImage}
                  alt={featuredProperty.title}
                  fill
                  sizes="225px"
                  className="object-cover"
                />
              </div>

              <span className="inline-block px-2 py-0.5 rounded-full bg-[#EAF2FF] text-[#1865F2] text-[9.5px] font-semibold mb-1">
                {featuredProperty.propertyType || "Property"}
                {!Number.isNaN(featuredMinPrice) ? ` • ${formatPriceInr(featuredMinPrice)}` : ""}
              </span>

              <h5 className="text-[12px] font-bold text-[#0B132B] truncate leading-tight">
                {featuredProperty.title}
              </h5>
              <p className="text-[10.5px] text-slate-500 flex items-center gap-1 truncate mt-0.5">
                <MapPin size={11} className="text-[#1865F2] shrink-0" />
                <span>
                  {[featuredProperty.addressLine, featuredProperty.city].filter(Boolean).join(", ") || "Location listed"}
                </span>
              </p>

              {!isOperations && can("property.read") && (
                <Link
                  href={propertiesHref}
                  className="mt-2.5 block w-full py-1.5 text-center bg-[#1865F2] hover:bg-blue-700 text-white font-semibold text-[11px] rounded-lg transition-colors shadow-2xs"
                >
                  View Details ➔
                </Link>
              )}
            </div>
          ) : (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[225px] bg-white/95 rounded-2xl shadow-xl border border-slate-200 z-10 p-4 text-center space-y-2">
              <p className="text-xs font-bold text-[#0B132B]">No properties posted yet</p>
              <p className="text-[11px] text-slate-500">
                Post your first listing to track buyer demand here.
              </p>
              {!isOperations && can("property.create") && (
                <button
                  type="button"
                  onClick={onPostProperty}
                  className="w-full py-1.5 bg-[#1865F2] hover:bg-blue-700 text-white font-semibold text-[11px] rounded-lg transition-colors cursor-pointer"
                >
                  Post Property
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 3. Quick Actions 6-Grid (Span 4) */}
      <div className="lg:col-span-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex flex-col justify-between">
        <h3 className="text-[16px] font-bold text-[#0B132B] pb-3 border-b border-slate-100">
          Quick Actions
        </h3>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={onPostProperty}
            className={`flex flex-col items-center justify-center p-4 rounded-2xl bg-[#F1F6FE] hover:bg-[#E5EEFD] transition-all text-center cursor-pointer group shadow-2xs border border-blue-50/50 ${
              can("property.create") ? "" : "hidden"
            }`}
          >
            <div className="w-9 h-9 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
              <Image
                src="/icon/quick-actions/post-property.svg"
                alt="Post Property"
                width={30}
                height={30}
                className="object-contain"
              />
            </div>
            <span className="text-[12px] font-bold text-[#0B132B]">
              Post Property
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectView?.("my-projects")}
            className={`flex flex-col items-center justify-center p-4 rounded-2xl bg-[#F1F6FE] hover:bg-[#E5EEFD] transition-all text-center cursor-pointer group shadow-2xs border border-blue-50/50 ${
              can("property.create") ? "" : "hidden"
            }`}
          >
            <div className="w-9 h-9 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
              <Image
                src="/icon/quick-actions/add-project.svg"
                alt="Add Project"
                width={30}
                height={30}
                className="object-contain"
              />
            </div>
            <span className="text-[12px] font-bold text-[#0B132B]">
              Add Project
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectView?.("crm-leads")}
            className={`flex flex-col items-center justify-center p-4 rounded-2xl bg-[#F1F6FE] hover:bg-[#E5EEFD] transition-all text-center cursor-pointer group shadow-2xs border border-blue-50/50 ${
              can("lead.read") ? "" : "hidden"
            }`}
          >
            <div className="w-9 h-9 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
              <Image
                src="/icon/quick-actions/manage-leads.svg"
                alt="Manage Leads"
                width={30}
                height={30}
                className="object-contain"
              />
            </div>
            <span className="text-[12px] font-bold text-[#0B132B]">
              Manage Leads
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectView?.("crm-leads")}
            className={`flex flex-col items-center justify-center p-4 rounded-2xl bg-[#F1F6FE] hover:bg-[#E5EEFD] transition-all text-center cursor-pointer group shadow-2xs border border-blue-50/50 ${
              can("siteVisit.update") ? "" : "hidden"
            }`}
          >
            <div className="w-9 h-9 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
              <Image
                src="/icon/quick-actions/schedule-visit.svg"
                alt="Schedule Visit"
                width={30}
                height={30}
                className="object-contain"
              />
            </div>
            <span className="text-[12px] font-bold text-[#0B132B]">
              Schedule Visit
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectView?.("boost-property")}
            className={`flex flex-col items-center justify-center p-4 rounded-2xl bg-[#F1F6FE] hover:bg-[#E5EEFD] transition-all text-center cursor-pointer group shadow-2xs border border-blue-50/50 ${
              can("property.publish") ? "" : "hidden"
            }`}
          >
            <div className="w-9 h-9 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
              <Image
                src="/icon/quick-actions/boost-listing.svg"
                alt="Boost Listing"
                width={30}
                height={30}
                className="object-contain"
              />
            </div>
            <span className="text-[12px] font-bold text-[#0B132B]">
              Boost Listing
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectView?.("analytics")}
            className={`flex flex-col items-center justify-center p-4 rounded-2xl bg-[#F1F6FE] hover:bg-[#E5EEFD] transition-all text-center cursor-pointer group shadow-2xs border border-blue-50/50 ${
              !isOperations && canAny(["dashboard.analytics", "report.read"]) ? "" : "hidden"
            }`}
          >
            <div className="w-9 h-9 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
              <Image
                src="/icon/quick-actions/view-analytics.svg"
                alt="View Analytics"
                width={30}
                height={30}
                className="object-contain"
              />
            </div>
            <span className="text-[12px] font-bold text-[#0B132B]">
              View Analytics
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
