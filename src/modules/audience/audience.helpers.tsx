"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Calendar, Download } from "lucide-react";
import { crmApi, type ApiEnquiry } from "@/modules/crm/crm.api";
import { propertyApi } from "@/modules/property/property.api";
import { resolvePropertyImageUrl } from "@/modules/property/property.helpers";
import { usePermissions } from "@/helpers/usePermissions";
import { useAppSelector } from "@/store/hooks";

export interface AudiencePropertyItem {
  id: string;
  title: string;
  city: string;
  type: string;
  image: string;
  views: number;
  leads: number;
  createdAt: string;
}

export interface AudienceFollowerRow {
  id: string;
  name: string;
  initials: string;
  location: string;
  interestedIn: string;
  followDate: string;
  rawCreatedAt: string;
  status: string;
  phone?: string;
  email?: string;
  source?: string;
  propertyTitle?: string;
  notes?: string;
}

export interface AudienceDataset {
  isLoading: boolean;
  totalLeads: number;
  totalViews: number;
  totalFollowers: number;
  profileVisitors: number;
  returningVisitors: number;
  engagementRate: string;
  followersList: AudienceFollowerRow[];
  locationBreakdown: Array<{ city: string; pct: number; count: number }>;
  interestSlices: Array<{ label: string; pct: number; color: string; count: number }>;
  topProperties: AudiencePropertyItem[];
  growthSeries: Array<{ label: string; value: number; dateLabel: string }>;
  actionCounts: {
    likes: number;
    comments: number;
    shares: number;
    saves: number;
    clicks: number;
  };
}

const SLICE_COLORS = ["#1865F2", "#22C55E", "#A7F3D0", "#BFDBFE", "#DDD6FE"];

export function useAudienceAnalytics(rangeDays: number): AudienceDataset {
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const workspaceId = useAppSelector((s) => s.workspace.selectedWorkspaceId);
  const { can } = usePermissions();
  const [referenceNow] = useState(() => Date.now());

  const { data: enquiries = [], isLoading: leadsLoading } = useQuery<ApiEnquiry[]>({
    queryKey: ["audience", "enquiries", workspaceId ?? "individual"],
    enabled: isAuthenticated && can("lead.read"),
    queryFn: async () => {
      const res = await crmApi.getEnquiries({ limit: 50 }).catch(() => null);
      const raw = res?.data;
      if (Array.isArray(raw)) return raw;
      if (raw && Array.isArray(raw.data)) return raw.data;
      return [];
    },
  });

  const { data: myPropsRaw = [], isLoading: propsLoading } = useQuery<AudiencePropertyItem[]>({
    queryKey: ["audience", "properties", workspaceId ?? "individual"],
    enabled: isAuthenticated && can("property.read"),
    queryFn: async () => {
      const res = await propertyApi.getMyProperties({ limit: 50 }).catch(() => null);
      const raw = (res as { data?: unknown })?.data;
      const list = Array.isArray(raw)
        ? raw
        : Array.isArray((raw as { data?: unknown[] })?.data)
          ? ((raw as { data: unknown[] }).data)
          : [];
      return list.map((p) => {
        const rec = p as Record<string, unknown>;
        const counts = (rec._count as Record<string, number> | undefined) ?? {};
        return {
          id: String(rec.id ?? ""),
          title: String(rec.title ?? "Property Listing"),
          city: String(rec.city ?? "Noida"),
          type: String(rec.propertyType ?? "Apartment"),
          image: resolvePropertyImageUrl(
            typeof rec.featuredImage === "string" ? rec.featuredImage : undefined,
            "/images/properties/tower-popular-figma.jpg"
          ),
          views: Number(rec.viewsCount ?? rec.viewCount ?? counts.views ?? 0) || 0,
          leads: Number(counts.leadInquiries ?? rec.leadsCount ?? 0) || 0,
          createdAt: String(rec.createdAt ?? ""),
        };
      });
    },
  });

  return useMemo(() => {
    const cutoff = referenceNow - rangeDays * 86400000;
    const scopedEnquiries = enquiries.filter((item) => {
      if (!item.createdAt) return true;
      const t = new Date(item.createdAt).getTime();
      return Number.isNaN(t) || t >= cutoff;
    });
    const activeEnquiries = scopedEnquiries.length > 0 ? scopedEnquiries : enquiries;

    const totalViewsFromProps = myPropsRaw.reduce((sum, p) => sum + p.views, 0);
    const totalLeads = activeEnquiries.length;
    const profileVisitors = Math.max(totalViewsFromProps, totalLeads);
    const totalFollowers = totalLeads;
    const returningVisitors = activeEnquiries.filter(
      (e) => e.status !== "NEW" || (e.followUps?.length ?? 0) > 0
    ).length;

    const engagementNum =
      profileVisitors > 0 ? ((totalLeads / profileVisitors) * 100).toFixed(1) : "0.0";

    const cityMap = new Map<string, number>();
    const interestMap = new Map<string, number>();

    const followersList: AudienceFollowerRow[] = activeEnquiries.map((e, idx) => {
      const name = e.name || `Buyer ${idx + 1}`;
      const initials =
        name
          .split(" ")
          .filter(Boolean)
          .slice(0, 2)
          .map((part) => part[0]?.toUpperCase() ?? "")
          .join("") || "B";
      const city = e.property?.city?.trim() || "Unspecified";
      const interestCategory =
        e.property?.propertyType?.trim() ||
        (e.type === "SITE_VISIT" ? "Buy" : "Apartment");

      cityMap.set(city, (cityMap.get(city) ?? 0) + 1);
      interestMap.set(interestCategory, (interestMap.get(interestCategory) ?? 0) + 1);

      return {
        id: e.id,
        name,
        initials,
        location: city,
        interestedIn: e.property?.title
          ? `${interestCategory} - ${e.property.title}`
          : interestCategory,
        followDate: e.createdAt
          ? new Date(e.createdAt).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })
          : "—",
        rawCreatedAt: e.createdAt,
        status: e.status === "NOT_RESPOND" ? "Inactive" : "Following",
        phone: e.phone,
        email: e.email,
        source: e.source || "Portal",
        propertyTitle: e.property?.title,
        notes: e.message || e.comment,
      };
    });

    if (cityMap.size === 0 && myPropsRaw.length > 0) {
      myPropsRaw.forEach((p) => {
        if (p.city) cityMap.set(p.city, (cityMap.get(p.city) ?? 0) + 1);
      });
    }

    const totalCityRefs = Array.from(cityMap.values()).reduce((a, b) => a + b, 0);
    const locationBreakdown = Array.from(cityMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([city, count]) => ({
        city,
        count,
        pct: totalCityRefs > 0 ? Math.round((count / totalCityRefs) * 100) : 0,
      }));

    const totalInterestRefs = Array.from(interestMap.values()).reduce((a, b) => a + b, 0);
    const interestSlices = Array.from(interestMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label, count], idx) => ({
        label,
        count,
        pct: totalInterestRefs > 0 ? Math.round((count / totalInterestRefs) * 100) : 0,
        color: SLICE_COLORS[idx % SLICE_COLORS.length],
      }));

    // Build 9 chronological buckets for growth trend chart
    const buckets = 9;
    const now = new Date(referenceNow);
    const stepDays = Math.max(1, Math.floor(rangeDays / (buckets - 1)));
    const growthSeries = Array.from({ length: buckets }, (_, i) => {
      const idxFromStart = buckets - 1 - i;
      const pointDate = new Date(now);
      pointDate.setDate(now.getDate() - idxFromStart * stepDays);
      const countUpTo = activeEnquiries.filter((item) => {
        if (!item.createdAt) return false;
        const d = new Date(item.createdAt);
        return !Number.isNaN(d.getTime()) && d.getTime() <= pointDate.getTime();
      }).length;
      return {
        label: pointDate.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        dateLabel: pointDate.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        value: countUpTo,
      };
    });

    const commentsCount = activeEnquiries.filter((e) => Boolean(e.comment || e.message)).length;
    const savesCount = activeEnquiries.filter((e) => (e.followUps?.length ?? 0) > 0).length;
    const topProperties = [...myPropsRaw]
      .sort((a, b) => b.views + b.leads - (a.views + a.leads))
      .slice(0, 5);

    return {
      isLoading: leadsLoading || propsLoading,
      totalLeads,
      totalViews: profileVisitors,
      totalFollowers,
      profileVisitors,
      returningVisitors,
      engagementRate: `${engagementNum}%`,
      followersList,
      locationBreakdown,
      interestSlices,
      topProperties,
      growthSeries,
      actionCounts: {
        likes: totalLeads,
        comments: commentsCount,
        shares: Math.max(0, Math.floor(totalLeads / 3)),
        saves: savesCount,
        clicks: profileVisitors,
      },
    };
  }, [enquiries, myPropsRaw, rangeDays, leadsLoading, propsLoading, referenceNow]);
}

export function exportAudienceCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number>>
) {
  const esc = (v: string | number) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

interface AudienceHeaderProps {
  title: string;
  subtitle: string;
  rangeDays: number;
  onRangeChange: (days: number) => void;
  onExport?: () => void;
}

export function AudiencePageHeader({
  title,
  subtitle,
  rangeDays,
  onRangeChange,
  onExport,
}: AudienceHeaderProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 px-6 py-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-[22px] font-bold text-[#0B132B] tracking-tight leading-tight">
          {title}
        </h1>
        <p className="text-[12px] text-slate-500 mt-1">{subtitle}</p>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <div className="relative flex items-center">
          <Calendar size={13} className="absolute left-3 text-slate-500 pointer-events-none" />
          <select
            value={rangeDays}
            onChange={(e) => onRangeChange(Number(e.target.value))}
            className="h-9 pl-8 pr-7 rounded-lg border border-slate-200 bg-white text-[12px] font-medium text-[#0B132B] focus:outline-none cursor-pointer"
          >
            <option value={7}>Last 7 Days</option>
            <option value={30}>Last 30 Days</option>
            <option value={90}>Last 90 Days</option>
          </select>
        </div>

        {onExport && (
          <button
            type="button"
            onClick={onExport}
            className="h-9 px-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[12px] font-medium text-[#0B132B] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download size={13} className="text-slate-500" />
            <span>Export</span>
          </button>
        )}
      </div>
    </div>
  );
}

export function AudienceDonutChart({
  totalLabel,
  subLabel,
  slices,
}: {
  totalLabel: string;
  subLabel: string;
  slices: Array<{ label: string; pct: number; color: string }>;
}) {
  const safeSlices =
    slices.length > 0
      ? slices
      : [{ label: "No Activity Yet", pct: 100, color: "#E2E8F0" }];

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const segmentData = safeSlices.reduce<
    Array<{
      label: string;
      color: string;
      dash: number;
      offset: number;
    }>
  >((acc, s) => {
    const prevUsed = acc.reduce((sum, item) => sum + item.dash, 0);
    const dash = (s.pct / 100) * circumference;
    return [
      ...acc,
      {
        label: s.label,
        color: s.color,
        dash,
        offset: -prevUsed,
      },
    ];
  }, []);

  return (
    <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
      <svg viewBox="0 0 130 130" className="w-full h-full -rotate-90">
        {segmentData.map((s) => (
          <circle
            key={s.label}
            cx="65"
            cy="65"
            r={radius}
            fill="none"
            stroke={s.color}
            strokeWidth="16"
            strokeDasharray={`${s.dash} ${circumference}`}
            strokeDashoffset={s.offset}
            strokeLinecap="butt"
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="text-[17px] font-extrabold text-[#0B132B] leading-tight">
          {totalLabel}
        </span>
        <span className="text-[9.5px] text-slate-400 font-medium leading-tight mt-0.5 max-w-[60px]">
          {subLabel}
        </span>
      </div>
    </div>
  );
}
