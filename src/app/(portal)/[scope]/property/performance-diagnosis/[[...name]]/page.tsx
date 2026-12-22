"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Eye,
  MapPin,
  CheckCircle,
  ChevronRight,
  Layers,
  FileText,
  Radio,
  IndianRupee,
  Loader2,
  Building2,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { getScopedPortalPath } from "@/helpers/accessControl";
import { usePermissions } from "@/helpers/usePermissions";
import { useMyProperties } from "@/modules/property/property.hooks";
import { isPropertyLive } from "@/modules/property/property.helpers";
import { crmApi, type ApiEnquiry, type ApiSiteVisit } from "@/modules/crm/crm.api";
import { useAppSelector } from "@/store/hooks";

export default function PortalPerformanceDiagnosis() {
  const pathname = usePathname();
  const { userScope, can } = usePermissions();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const workspaceId = useAppSelector((s) => s.workspace.selectedWorkspaceId);
  const params = useParams<{ name?: string | string[] }>();
  const firstSegment = Array.isArray(params?.name) ? params.name[0] : params?.name;
  const rawName = typeof firstSegment === "string" ? decodeURIComponent(firstSegment) : "";

  const { data: properties = [], isLoading: propsLoading } = useMyProperties();
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>("");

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

  const { data: crmRaw, isLoading: crmLoading } = useQuery({
    queryKey: ["performance-diagnosis", "crm", workspaceId ?? "individual"],
    enabled: isAuthenticated && can("lead.read"),
    queryFn: async () => {
      const [enqRes, visitRes] = await Promise.allSettled([
        crmApi.getEnquiries({ limit: 100 }),
        crmApi.getSellerSiteVisits({ limit: 100 }),
      ]);
      const enqPayload = enqRes.status === "fulfilled" ? enqRes.value?.data : null;
      const enquiries: ApiEnquiry[] = Array.isArray(enqPayload)
        ? enqPayload
        : Array.isArray(enqPayload?.data)
        ? enqPayload.data
        : [];
      const visitPayload = visitRes.status === "fulfilled" ? visitRes.value?.data : null;
      const visits: ApiSiteVisit[] = Array.isArray(visitPayload)
        ? visitPayload
        : Array.isArray(visitPayload?.data)
        ? visitPayload.data
        : [];
      return { enquiries, visits };
    },
  });

  const propertiesPath = getScopedPortalPath(pathname, userScope, "/property");
  const addNewPath = getScopedPortalPath(pathname, userScope, "/property/add-new");
  const healthScorePath = getScopedPortalPath(
    pathname,
    userScope,
    `/property/health-score/${encodeURIComponent(activeProperty?.title || "property")}`
  );

  const metrics = useMemo(() => {
    const allEnquiries = crmRaw?.enquiries ?? [];
    const allVisits = crmRaw?.visits ?? [];

    const propEnquiries = activeProperty
      ? allEnquiries.filter((e) => e.property?.id === activeProperty.id)
      : allEnquiries;
    const propVisits = activeProperty
      ? allVisits.filter((v) => v.property?.id === activeProperty.id)
      : allVisits;

    const views = activeProperty?.viewsCount ?? 0;
    const enquiriesCount = propEnquiries.length;
    const visitsCount = propVisits.length;
    const convertedCount = propEnquiries.filter((e) =>
      ["WON", "COMPLETED", "CONVERTED"].includes(e.status)
    ).length;
    const likesCount = activeProperty?.likesCount ?? 0;

    const pct = (part: number, base: number) =>
      base > 0 ? `${Math.round((part / base) * 1000) / 10}%` : "0%";

    const funnelSteps = [
      {
        count: views.toLocaleString("en-IN"),
        label: "Property Views",
        pct: views > 0 ? "100%" : "0%",
        color: "#B6D4FD",
        leftTop: 0,
        leftBottom: 3.8,
        rightTop: 77.0,
        rightBottom: 71.0,
      },
      {
        count: enquiriesCount.toLocaleString("en-IN"),
        label: "Enquiries",
        pct: pct(enquiriesCount, Math.max(views, enquiriesCount)),
        color: "#B6FDE4",
        leftTop: 4.0,
        leftBottom: 7.8,
        rightTop: 68.0,
        rightBottom: 62.0,
      },
      {
        count: visitsCount.toLocaleString("en-IN"),
        label: "Site Visits",
        pct: pct(visitsCount, Math.max(enquiriesCount, visitsCount)),
        color: "#FDDBEE",
        leftTop: 8.0,
        leftBottom: 11.8,
        rightTop: 59.0,
        rightBottom: 53.0,
      },
      {
        count: convertedCount.toLocaleString("en-IN"),
        label: "Converted",
        pct: pct(convertedCount, Math.max(enquiriesCount, convertedCount)),
        color: "#E5DAFE",
        leftTop: 12.0,
        leftBottom: 15.8,
        rightTop: 50.0,
        rightBottom: 44.0,
      },
    ];

    const monthBuckets = new Map<
      string,
      { month: string; enquiries: number; visits: number; sortKey: number }
    >();
    for (const e of propEnquiries) {
      const d = new Date(e.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const label = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
      const row = monthBuckets.get(key) ?? {
        month: label,
        enquiries: 0,
        visits: 0,
        sortKey: new Date(d.getFullYear(), d.getMonth(), 1).getTime(),
      };
      row.enquiries += 1;
      monthBuckets.set(key, row);
    }
    for (const v of propVisits) {
      const d = new Date(v.visitDate || v.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const label = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
      const row = monthBuckets.get(key) ?? {
        month: label,
        enquiries: 0,
        visits: 0,
        sortKey: new Date(d.getFullYear(), d.getMonth(), 1).getTime(),
      };
      row.visits += 1;
      monthBuckets.set(key, row);
    }

    const activities = Array.from(monthBuckets.values()).sort(
      (a, b) => a.sortKey - b.sortKey
    );

    const photoCount =
      (activeProperty?.featuredImage ? 1 : 0) +
      (activeProperty?.variant?.images?.length ?? 0) +
      (activeProperty?.variants?.reduce((s, v) => s + (v.images?.length ?? 0), 0) ?? 0);
    const hasLongDesc = (activeProperty?.description?.trim().length ?? 0) >= 100;
    const hasPrice = Boolean(
      activeProperty?.minPrice && Number(activeProperty.minPrice) > 0
    );

    const issues = [
      photoCount < 3 && {
        icon: Radio,
        title: `Only ${photoCount} photo${photoCount === 1 ? "" : "s"} uploaded`,
        desc: "Add more exterior & interior images to improve buyer engagement.",
      },
      !hasLongDesc && {
        icon: FileText,
        title: "Description can be more detailed",
        desc: "Include neighbourhood highlights, connectivity, and key features.",
      },
      !hasPrice && {
        icon: IndianRupee,
        title: "Asking price not specified",
        desc: "Adding price helps listings appear in buyer budget searches.",
      },
      activeProperty &&
        !isPropertyLive(activeProperty) && {
          icon: Layers,
          title: `Listing verification is ${activeProperty.verificationStatus || activeProperty.listingStatus || activeProperty.propertyStatus || "PENDING"}`,
          desc: "Complete KYC verification and admin publishing to go live for buyer enquiries.",
        },
    ].filter(Boolean) as Array<{ icon: typeof Radio; title: string; desc: string }>;

    return {
      views,
      enquiriesCount,
      visitsCount,
      convertedCount,
      likesCount,
      funnelSteps,
      activities,
      issues,
    };
  }, [activeProperty, crmRaw]);

  if (propsLoading || crmLoading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-xs text-slate-500 font-jakarta">
        <Loader2 size={20} className="animate-spin text-[#1865F2]" />
        <span>Loading performance diagnosis...</span>
      </div>
    );
  }

  if (!activeProperty) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3 font-jakarta">
        <Building2 size={32} className="mx-auto text-slate-300" />
        <h3 className="text-base font-bold text-[#0B132B]">No properties posted yet</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Post a property first to track its conversion funnel, enquiries, site visits, and listing diagnostics.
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

  return (
    <div className="space-y-6 font-jakarta pb-12 antialiased">
      {/* 1. Header with Breadcrumb & Health Score link */}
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
              Property Performance Diagnosis
            </h1>
            <p className="text-xs sm:text-[13px] text-slate-500 font-normal mt-0.5">
              Live funnel metrics, buyer activity, and improvement suggestions for this listing.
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
              href={healthScorePath}
              className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#1865F2] text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
            >
              <span>View Health Score</span>
              <ChevronRight size={13} />
            </Link>
          </div>
        </div>
      </div>

      {/* 2. 5 Top KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#EAF2FF] flex items-center justify-center shrink-0 text-[#1865F2]">
            <Eye size={18} />
          </div>
          <div>
            <span className="text-lg font-bold text-[#0B132B] block leading-tight">
              {metrics.views}
            </span>
            <span className="text-[11px] font-medium text-slate-400">Views</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#F3E8FF] flex items-center justify-center shrink-0">
            <span className="w-4 h-4 rounded-full border-2 border-[#8B5CF6] text-[#8B5CF6] flex items-center justify-center text-[10px] font-bold leading-none">
              i
            </span>
          </div>
          <div>
            <span className="text-lg font-bold text-[#0B132B] block leading-tight">
              {metrics.enquiriesCount}
            </span>
            <span className="text-[11px] font-medium text-slate-400">Enquiries</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#FFEDD5] flex items-center justify-center shrink-0 text-[#EA580C]">
            <MapPin size={17} />
          </div>
          <div>
            <span className="text-lg font-bold text-[#0B132B] block leading-tight">
              {metrics.visitsCount}
            </span>
            <span className="text-[11px] font-medium text-slate-400">Site Visits</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#DCFCE7] flex items-center justify-center shrink-0 text-[#16A34A]">
            <CheckCircle size={17} />
          </div>
          <div>
            <span className="text-lg font-bold text-[#0B132B] block leading-tight">
              {metrics.convertedCount}
            </span>
            <span className="text-[11px] font-medium text-slate-400">Converted</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs flex items-center gap-3 col-span-2 sm:col-span-1">
          <div className="w-10 h-10 rounded-full bg-[#1865F2] text-white flex items-center justify-center text-[10px] font-black shrink-0 tracking-tight">
            LIKE
          </div>
          <div>
            <span className="text-lg font-bold text-[#0B132B] block leading-tight">
              {metrics.likesCount}
            </span>
            <span className="text-[11px] font-medium text-slate-400">Saved / Likes</span>
          </div>
        </div>
      </div>

      {/* 3. Conversion Funnel + Activities Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-4 flex flex-col justify-between">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
            <div>
              <h3 className="text-[20px] font-bold text-[#0B132B] tracking-tight">
                Conversion Funnel
              </h3>
              <p className="text-xs sm:text-[13px] text-slate-500 mt-0.5">
                Track progression from views to enquiries, visits, and deals.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              {metrics.funnelSteps.map((step) => (
                <div
                  key={step.label}
                  className="relative w-full h-[50px] flex items-center select-none"
                >
                  <div
                    className="absolute inset-0 bg-[#F0F6FE] rounded-r-md"
                    style={{
                      clipPath: `polygon(${step.leftTop}% 0%, 100% 0%, 100% 100%, ${step.leftBottom}% 100%)`,
                    }}
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      backgroundColor: step.color,
                      clipPath: `polygon(${step.leftTop}% 0%, ${step.rightTop}% 0%, ${step.rightBottom}% 100%, ${step.leftBottom}% 100%)`,
                    }}
                  />
                  <div
                    className="relative z-10 flex flex-col justify-center"
                    style={{ paddingLeft: `calc(${step.leftTop}% + 18px)` }}
                  >
                    <span className="font-bold text-[14px] sm:text-[15px] text-[#0B132B] leading-none">
                      {step.count}
                    </span>
                    <span className="text-[11px] text-slate-700 font-medium mt-0.5">
                      {step.label}
                    </span>
                  </div>
                  <div
                    className="absolute right-0 top-0 bottom-0 z-10 flex items-center justify-center font-semibold text-xs sm:text-[13px] text-[#0B132B]"
                    style={{ width: `calc(100% - ${step.rightBottom}%)` }}
                  >
                    {step.pct}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {metrics.views > 20 && metrics.enquiriesCount === 0 && (
            <div className="rounded-2xl bg-[#FFF0F2] p-4.5 sm:p-5 flex items-center gap-4 shadow-2xs">
              <div className="w-12 h-12 rounded-full bg-[#FFE0E4] flex items-center justify-center shrink-0 text-[#FF002E] font-black text-lg">
                !
              </div>
              <div>
                <h4 className="text-[15px] font-bold text-[#FF002E] leading-tight">
                  Views received, no enquiries yet
                </h4>
                <p className="text-xs text-slate-700 mt-1">
                  Consider updating photos, description, or pricing to boost buyer inquiries.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-3 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <h3 className="text-[18px] font-bold text-[#0B132B]">Monthly Activity</h3>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-slate-500 font-medium text-[11px]">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#1865F2]" />
                Enquiries
              </span>
              <span className="flex items-center gap-1.5 text-slate-500 font-medium text-[11px]">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#F472B6]" />
                Site visits
              </span>
            </div>
          </div>

          <div className="h-64 sm:h-72 w-full pt-1">
            {metrics.activities.length === 0 ? (
              <div className="h-full rounded-xl border border-dashed border-slate-200 bg-slate-50/50 flex items-center justify-center text-xs text-slate-400">
                No enquiries or site visit activity recorded for this property yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={metrics.activities}
                  margin={{ top: 15, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="enqGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1865F2" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#1865F2" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="visitsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F472B6" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#F472B6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "#94A3B8" }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: "#94A3B8" }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#E2E8F0",
                      borderRadius: "12px",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="enquiries"
                    name="Enquiries"
                    stroke="#1865F2"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#enqGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="visits"
                    name="Site Visits"
                    stroke="#F472B6"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#visitsGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* 4. Diagnostic Recommendations */}
      <div className="space-y-3">
        <h3 className="text-base font-bold text-[#0B132B]">
          Key Optimization Opportunities ({metrics.issues.length})
        </h3>

        {metrics.issues.length === 0 ? (
          <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-800">
            No listing bottlenecks found! Photos, description, pricing, and active status are all set.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {metrics.issues.map((issue) => {
              const Icon = issue.icon;
              return (
                <div
                  key={issue.title}
                  className="p-4 rounded-xl border border-slate-200/80 bg-white shadow-2xs space-y-2 hover:border-slate-300 transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#1865F2] flex items-center justify-center">
                    <Icon size={18} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[#0B132B]">{issue.title}</h4>
                    <p className="text-[11px] text-slate-400 leading-snug mt-0.5">{issue.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
