"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileText,
  RefreshCw,
  ShieldCheck,
  User,
  XCircle,
} from "lucide-react";
import { getIncompleteAccountTab } from "@/modules/account/account.helpers";
import { usePermissions } from "@/helpers/usePermissions";
import { getScopedPortalPath } from "@/helpers/accessControl";
import { crmApi, type ApiEnquiry } from "@/modules/crm/crm.api";
import {
  formatPriceInr,
  isPropertyLive,
} from "@/modules/property/property.helpers";
import { useMyProperties } from "@/modules/property/property.hooks";
import { useAppSelector } from "@/store/hooks";
import type {
  DashboardData,
  DashboardVerificationStatus,
  PortalPropertyRecord,
} from "@/types";
import { PortfolioSpotlightMap } from "./PortfolioSpotlightMap";

interface PortalStatsProps {
  activeProperties?: number;
  totalProperties?: number;
  followers?: number;
  newLeads?: number;
  propertyViews?: number | string;
  siteVisits?: number | string;
  isLoading?: boolean;
}

export const PortalStats = ({
  activeProperties,
  totalProperties,
  followers,
  newLeads,
  propertyViews,
  siteVisits,
  isLoading = false,
}: PortalStatsProps) => {
  const stats = [
    {
      label: "Active Properties",
      value: activeProperties ?? 0,
      iconSrc: "/icon/status/active-properties.svg",
    },
    {
      label: "Followers",
      value: followers ?? 0,
      iconSrc: "/icon/status/followers.svg",
    },
    {
      label: "New Leads",
      value: newLeads ?? 0,
      iconSrc: "/icon/status/new-leads.svg",
    },
    {
      label: propertyViews !== undefined ? "Property Views" : "Total Properties",
      value: propertyViews ?? totalProperties ?? 0,
      iconSrc: "/icon/status/property-view.svg",
    },
    {
      label: "Site Visits",
      value: siteVisits ?? 0,
      iconSrc: "/icon/status/site-visits.svg",
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4 font-jakarta">
      {stats.map((item, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-4.5 shadow-2xs hover:shadow-xs transition-shadow flex items-center gap-3.5"
        >
          <div className="w-12 h-12 rounded-full flex items-center justify-center shrink-0 overflow-hidden relative">
            <Image
              src={item.iconSrc}
              alt={item.label}
              width={48}
              height={48}
              className="w-full h-full object-contain"
            />
          </div>

          <div className="min-w-0">
            {isLoading ? (
              <div className="h-6 w-12 animate-pulse rounded-md bg-slate-100" />
            ) : (
              <h3 className="text-[22px] sm:text-[24px] font-bold text-[#0B132B] leading-none tracking-tight">
                {item.value}
              </h3>
            )}
            <p className="text-[12px] sm:text-[13px] font-medium text-slate-500 mt-1.5 truncate">
              {item.label}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};

interface DashboardVerificationCardProps {
  data?: DashboardData;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry: () => void;
}

function VerificationStatusBadge({
  status,
}: {
  status: DashboardVerificationStatus | string;
}) {
  const styles =
    status === "VERIFIED"
      ? "bg-[#E8F8F0] text-[#00BA63]"
      : status === "REJECTED"
        ? "bg-[#FFE4E6] text-[#E11D48]"
        : "bg-[#FFF3E6] text-[#D97706]";

  const Icon =
    status === "VERIFIED" ? CheckCircle2 : status === "REJECTED" ? XCircle : Clock;

  const formattedLabel = status
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${styles}`}
    >
      <Icon size={11} />
      {formattedLabel}
    </span>
  );
}

function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-slate-100 ${className}`} />;
}

export function DashboardVerificationCard({
  data,
  isLoading,
  isError,
  errorMessage,
  onRetry,
}: DashboardVerificationCardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAppSelector((state) => state.auth.user);
  const { can, userScope, isOperations } = usePermissions();
  const accountPath = getScopedPortalPath(pathname, userScope, "/account");
  const incompleteTab = getIncompleteAccountTab(data, user);
  const completeNowHref =
    incompleteTab === "my-profile" ? accountPath : `${accountPath}?tab=${incompleteTab}`;
  const canOpenAccount = !isOperations && can("sellerProfile.read");

  if (isError && !data) {
    return (
      <div className="compound-small-card flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 font-jakarta sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <AlertCircle size={22} className="text-[#E11D48]" />
          <div>
            <h3 className="text-sm font-bold text-[#0B132B]">
              Dashboard summary unavailable
            </h3>
            <p className="text-xs text-slate-500">
              {errorMessage || "Could not load your dashboard data."}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-[#1865F2] hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw size={13} />
          Retry
        </button>
      </div>
    );
  }

  const listingCounts = data?.listings ?? data?.properties;
  const profilePercentage = data?.profile?.percentage ?? 0;
  const kycRequirements = data?.kyc?.requirements ?? [];
  const requiredDocs = kycRequirements.filter((item) => item.isRequired).length;
  const profileMissing = data?.profile?.missing ?? [];

  return (
    <div className="compound-small-card rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs font-jakarta">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#EAF2FF] text-[#1865F2] flex items-center justify-center">
            <ShieldCheck size={18} />
          </div>
          <div>
            <h3 className="text-[16px] font-bold text-[#0B132B]">
              Verification &amp; Profile
            </h3>
            <p className="text-[11px] text-slate-400">
              Your workspace and account status at a glance
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isLoading ? (
            <SkeletonBlock className="h-6 w-28" />
          ) : (
            <>
              <VerificationStatusBadge status={data?.account?.verificationStatus ?? "PENDING"} />
              <VerificationStatusBadge status={data?.kyc?.status ?? "NOT_SUBMITTED"} />
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 pt-4 lg:grid-cols-3">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
            <Building2 size={13} />
            Workspace
          </div>
          {isLoading ? (
            <div className="space-y-2">
              <SkeletonBlock className="h-4 w-36" />
              <SkeletonBlock className="h-3 w-24" />
            </div>
          ) : (
            <>
              <p className="text-sm font-bold text-[#0B132B]">{data?.workspace?.name || "—"}</p>
              <p className="text-xs text-slate-500">
                {data?.workspace?.type === "ORGANIZATION" ? "Organization" : "Individual"}
                {data?.workspace?.roleName ? ` · ${data.workspace.roleName}` : ""}
              </p>
              <p className="text-xs text-slate-500">
                Properties: {listingCounts?.active ?? 0} active of{" "}
                {listingCounts?.total ?? 0} total
              </p>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <User size={12} />
                  {data?.account?.emailVerified ? "Email verified" : "Email unverified"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <User size={12} />
                  {data?.account?.phoneVerified ? "Phone verified" : "Phone unverified"}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
            <FileText size={13} />
            KYC documents
          </div>
          {isLoading ? (
            <div className="space-y-2">
              <SkeletonBlock className="h-4 w-32" />
              <SkeletonBlock className="h-3 w-40" />
            </div>
          ) : (
            <>
              <p className="text-sm font-bold text-[#0B132B]">
                {data?.kyc?.requiredSubmitted ?? 0} of {requiredDocs} required submitted
              </p>
              <div className="flex flex-wrap gap-1.5">
                {kycRequirements.length ? (
                  kycRequirements.map((item) => (
                    <span
                      key={item.docType}
                      title={item.rejectionReason || item.label}
                      className={`rounded-md px-2 py-1 text-[10px] font-semibold ${
                        item.status === "VERIFIED"
                          ? "bg-[#E8F8F0] text-[#00BA63]"
                          : item.status === "REJECTED"
                            ? "bg-[#FFE4E6] text-[#E11D48]"
                            : item.submitted
                              ? "bg-[#FFF3E6] text-[#D97706]"
                              : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {item.label}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">No documents submitted</span>
                )}
              </div>
            </>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
            <span>Profile completion</span>
            {!isLoading && (
              <span className="text-[13px] font-bold text-[#0B132B]">{profilePercentage}%</span>
            )}
          </div>
          {isLoading ? (
            <SkeletonBlock className="h-2 w-full" />
          ) : (
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#1865F2] transition-all duration-500"
                style={{ width: `${Math.max(0, Math.min(100, profilePercentage))}%` }}
              />
            </div>
          )}
          <p className="text-xs text-slate-500">
            {isLoading
              ? "Loading your profile status..."
              : profileMissing.length
                ? `${profileMissing.length} items pending: ${profileMissing.slice(0, 3).join(", ")}${profileMissing.length > 3 ? ", ..." : ""}`
                : "Your profile is complete."}
          </p>
          {canOpenAccount && (
            <button
              type="button"
              onClick={() => router.push(completeNowHref)}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#1865F2] hover:underline cursor-pointer"
            >
              {profilePercentage >= 100 ? "View Profile" : "Complete Now"}
              <ArrowRight size={12} />
            </button>
          )}
        </div>
      </div>

      {isError && data && (
        <p className="mt-4 flex items-center gap-2 text-[11px] text-[#D97706]">
          <AlertCircle size={12} />
          Showing cached data.{" "}
          <button type="button" onClick={onRetry} className="font-bold underline cursor-pointer">
            Retry
          </button>
        </p>
      )}
    </div>
  );
}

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
                className="h-7 w-auto object-contain"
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
                className="h-7 w-auto object-contain"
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
                className="h-7 w-auto object-contain"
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
                className="h-7 w-auto object-contain"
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
                className="h-7 w-auto object-contain"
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
                className="h-7 w-auto object-contain"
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
