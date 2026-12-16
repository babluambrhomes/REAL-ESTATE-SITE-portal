"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ChevronDown } from "lucide-react";
import { usePermissions } from "@/lib/auth/usePermissions";
import { getScopedPortalPath } from "@/lib/auth/access-control";
import { crmApi, type ApiEnquiry } from "@/lib/features/crm/crmApi";
import {
  formatPriceInr,
  isPropertyLive,
} from "@/lib/features/property/propertyAdapter";
import { useMyProperties } from "@/lib/features/property/useProperties";
import { useAppSelector } from "@/store/hooks";
import type { PortalPropertyRecord } from "@/types";
import { PortfolioSpotlightMap } from "./PortfolioSpotlightMap";

interface PortalWidgetsProps {
  onPostProperty: () => void;
  onSelectView?: (view: string) => void;
}

const STATUS_BADGE_MAP: Record<string, { label: string; style: string }> = {
  NEW: { label: "New", style: "bg-[#EAF2FF] text-[#1865F2]" },
  CONTACTED: { label: "Contacted", style: "bg-[#FEF3C7] text-[#D97706]" },
  SITE_VISIT: { label: "Site Visit", style: "bg-[#F3E8FF] text-[#7E22CE]" },
  CONFIRMED: { label: "Confirmed", style: "bg-[#E8F8F0] text-[#00BA63]" },
  RESCHEDULED: { label: "Rescheduled", style: "bg-[#FEF3C7] text-[#D97706]" },
  NEGOTIATION: { label: "Negotiation", style: "bg-[#E0F2FE] text-[#0369A1]" },
  WON: { label: "Converted", style: "bg-emerald-50 text-emerald-700" },
  COMPLETED: { label: "Completed", style: "bg-emerald-50 text-emerald-700" },
  CONVERTED: { label: "Converted", style: "bg-emerald-50 text-emerald-700" },
  LOST: { label: "No Reply", style: "bg-[#FFE4E6] text-[#E11D48]" },
  NO_SHOW: { label: "No Show", style: "bg-[#FFE4E6] text-[#E11D48]" },
  NOT_RESPOND: { label: "No Reply", style: "bg-[#FFE4E6] text-[#E11D48]" },
  CANCELLED: { label: "Cancelled", style: "bg-[#FFE4E6] text-[#E11D48]" },
};

export const PortalWidgets = ({ onPostProperty, onSelectView }: PortalWidgetsProps) => {
  const pathname = usePathname();
  const router = useRouter();
  const { can, canAny, userScope, isOperations } = usePermissions();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const workspaceId = useAppSelector((s) => s.workspace.selectedWorkspaceId);
  const [selectedCity, setSelectedCity] = useState("All Cities");
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null);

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

  const filteredSpotlightProperties = useMemo(
    () =>
      selectedCity === "All Cities"
        ? myProperties
        : myProperties.filter((p) => p.city === selectedCity),
    [myProperties, selectedCity]
  );

  const featuredProperty = useMemo<PortalPropertyRecord | null>(() => {
    if (selectedPropertyId) {
      const chosen = filteredSpotlightProperties.find((p) => p.id === selectedPropertyId);
      if (chosen) return chosen;
    }
    return (
      filteredSpotlightProperties.find((p) => isPropertyLive(p)) ??
      filteredSpotlightProperties[0] ??
      null
    );
  }, [filteredSpotlightProperties, selectedPropertyId]);

  const propertiesHref = getScopedPortalPath(pathname, userScope, "/property");
  const crmHref = getScopedPortalPath(pathname, userScope, "/crm");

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
                  onClick={() =>
                    isOperations
                      ? onSelectView?.("crm-leads")
                      : router.push(`${crmHref}/${encodeURIComponent(item.id)}`)
                  }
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

        <PortfolioSpotlightMap
          properties={filteredSpotlightProperties}
          activeProperty={featuredProperty}
          onSelectProperty={(p) => setSelectedPropertyId(p.id)}
          propertiesHref={propertiesHref}
          canReadProperty={!isOperations && can("property.read")}
          onPostProperty={onPostProperty}
          canCreateProperty={!isOperations && can("property.create")}
        />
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
