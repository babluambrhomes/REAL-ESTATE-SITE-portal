"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Headphones,
  Hourglass,
  Layers,
  Ticket,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import toast from "react-hot-toast";
import {
  extractOperationsList,
  formatShortDate,
  operationsApi,
  type PlatformAdminProperty,
  type PlatformSupportTicketItem,
  type PlatformUserRecord,
} from "@/modules/operations/operations.api";
import { monetizationApi, extractMonetizationList, type SubscriptionPlanItem } from "@/modules/monetization/monetization.api";

const SALES_SERIES_BY_RANGE = {
  "Last 30 Days": [
    { month: "Jan", value: 120 },
    { month: "Feb", value: 270 },
    { month: "Mar", value: 110 },
    { month: "Apr", value: 210 },
    { month: "May", value: 95 },
    { month: "Jun", value: 195 },
    { month: "Jul", value: 55 },
  ],
  "Last 90 Days": [
    { month: "Jan", value: 165 },
    { month: "Feb", value: 245 },
    { month: "Mar", value: 190 },
    { month: "Apr", value: 280 },
    { month: "May", value: 230 },
    { month: "Jun", value: 310 },
    { month: "Jul", value: 265 },
  ],
};

const GROWTH_SERIES_MONTHLY = [
  { month: "Jan", count: 9500 },
  { month: "Feb", count: 14500 },
  { month: "Mar", count: 38000 },
  { month: "Apr", count: 55000 },
  { month: "May", count: 11500 },
  { month: "Jun", count: 49000 },
  { month: "Jul", count: 82000 },
];

export default function OperationsDashboardPage() {
  const router = useRouter();
  const [salesRange, setSalesRange] = useState<"Last 30 Days" | "Last 90 Days">("Last 30 Days");
  const [regFilter, setRegFilter] = useState<"All" | "Agents" | "Builders" | "Users">("All");

  const summaryQuery = useQuery({
    queryKey: ["platform", "dashboard", "summary"],
    queryFn: async () => {
      try {
        const res = await operationsApi.getPlatformDashboard();
        return res?.data ?? null;
      } catch {
        return null;
      }
    },
  });

  const usersQuery = useQuery<PlatformUserRecord[]>({
    queryKey: ["platform", "users", "dashboard"],
    queryFn: async () => {
      try {
        const res = await operationsApi.listUsers({ page: 1, limit: 25 });
        return extractOperationsList<PlatformUserRecord>(res);
      } catch {
        return [];
      }
    },
  });

  const propsQuery = useQuery<PlatformAdminProperty[]>({
    queryKey: ["platform", "properties", "dashboard"],
    queryFn: async () => {
      try {
        const res = await operationsApi.listPropertiesAdmin({ page: 1, limit: 50 });
        return extractOperationsList<PlatformAdminProperty>(res);
      } catch {
        return [];
      }
    },
  });

  const plansQuery = useQuery<SubscriptionPlanItem[]>({
    queryKey: ["platform", "plans", "dashboard"],
    queryFn: async () => {
      try {
        const res = await monetizationApi.adminListPlans({ page: 1, limit: 20 });
        return extractMonetizationList<SubscriptionPlanItem>(res);
      } catch {
        return [];
      }
    },
  });

  const ticketsQuery = useQuery<PlatformSupportTicketItem[]>({
    queryKey: ["platform", "tickets", "dashboard"],
    queryFn: async () => {
      try {
        const res = await operationsApi.listPlatformTickets({ page: 1, limit: 10 });
        return extractOperationsList<PlatformSupportTicketItem>(res);
      } catch {
        return [];
      }
    },
  });

  const summary = summaryQuery.data;
  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);
  const properties = useMemo(() => propsQuery.data ?? [], [propsQuery.data]);
  const plans = plansQuery.data ?? [];
  const tickets = ticketsQuery.data ?? [];

  const totalUsers = summary?.metrics.users.total ?? users.length;
  const totalBuilders = summary?.metrics.organizations.total ?? 0;
  const totalAgents = summary?.metrics.sellers.individual ?? 0;
  const listingStats = summary?.metrics.listings ?? summary?.metrics.properties;
  const totalProperties = listingStats?.total ?? properties.length;
  const pendingApprovals =
    (summary?.verification.pendingIndividuals ?? 0) +
    (summary?.verification.pendingOrganizations ?? 0);

  const listingStatusCounts = useMemo(() => {
    const published =
      listingStats?.published ??
      properties.filter((p) => p.listingStatus === "PUBLISHED").length;
    const pending = properties.filter((p) => p.verificationStatus === "PENDING").length;
    const drafts = properties.filter((p) => p.listingStatus === "DRAFT").length;
    const rejected = properties.filter(
      (p) => p.listingStatus === "REJECTED" || p.verificationStatus === "REJECTED"
    ).length;
    const denom = Math.max(totalProperties, 1);
    return [
      {
        label: "Published",
        count: published,
        pct: Math.round((published / denom) * 1000) / 10,
        bar: "bg-[#16A34A]",
        iconBg: "bg-emerald-50 text-emerald-600",
        icon: CheckCircle2,
      },
      {
        label: "Pending Review",
        count: pending,
        pct: Math.round((pending / denom) * 1000) / 10,
        bar: "bg-[#F59E0B]",
        iconBg: "bg-amber-50 text-amber-600",
        icon: Hourglass,
      },
      {
        label: "Drafts",
        count: drafts,
        pct: Math.round((drafts / denom) * 1000) / 10,
        bar: "bg-[#6366F1]",
        iconBg: "bg-indigo-50 text-indigo-600",
        icon: FileText,
      },
      {
        label: "Rejected",
        count: rejected,
        pct: Math.round((rejected / denom) * 1000) / 10,
        bar: "bg-[#EF4444]",
        iconBg: "bg-rose-50 text-rose-600",
        icon: XCircle,
      },
    ];
  }, [listingStats?.published, properties, totalProperties]);

  const listingTypeData = useMemo(() => {
    if (properties.length === 0) {
      return [
        { name: "Residential", value: 60, color: "#EAB308" },
        { name: "Commercial", value: 20, color: "#F97316" },
        { name: "Plot/Land", value: 10, color: "#FDA4AF" },
        { name: "Other", value: 10, color: "#2563EB" },
      ];
    }
    let res = 0;
    let com = 0;
    let plot = 0;
    let other = 0;
    for (const p of properties) {
      const t = (p.listingType || p.propertyType || "").toUpperCase();
      if (t.includes("COMMERCIAL") || t.includes("SHOWROOM") || t.includes("WAREHOUSE")) {
        com += 1;
      } else if (t.includes("PLOT") || t.includes("LAND") || t.includes("FARM")) {
        plot += 1;
      } else if (t) {
        res += 1;
      } else {
        other += 1;
      }
    }
    return [
      { name: "Residential", value: res || 1, color: "#EAB308" },
      { name: "Commercial", value: com, color: "#F97316" },
      { name: "Plot/Land", value: plot, color: "#FDA4AF" },
      { name: "Other", value: other, color: "#2563EB" },
    ].filter((d) => d.value > 0);
  }, [properties]);

  const typeTotal = listingTypeData.reduce((s, d) => s + d.value, 0) || 1;

  const filteredRegistrations = useMemo(() => {
    return users
      .filter((u) => {
        if (regFilter === "Agents") return u.sellerProfile?.sellerType === "INDIVIDUAL";
        if (regFilter === "Builders") return (u.memberships?.some((m) => m.scope === "ORGANIZATION") ?? false);
        if (regFilter === "Users") return !u.sellerProfile && !u.memberships?.some((m) => m.scope === "ORGANIZATION");
        return true;
      })
      .slice(0, 5);
  }, [users, regFilter]);

  const recentApprovals = properties.slice(0, 5);

  const handleExportReport = () => {
    const rows = [
      `Total Users,${totalUsers}`,
      `Total Builders / Organizations,${totalBuilders}`,
      `Total Individual Agents,${totalAgents}`,
      `Total Properties,${totalProperties}`,
      `Pending Approvals,${pendingApprovals}`,
    ];
    const blob = new Blob([["Metric,Value", ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "roofin-platform-overview.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Platform report exported.");
  };

  return (
    <div className="space-y-5 font-jakarta pb-10">
      {/* 1. Top 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          {
            label: "Total users",
            value: totalUsers.toLocaleString("en-IN"),
            iconBg: "bg-[#E6F9F0] text-[#10B981]",
            icon: UserCheck,
          },
          {
            label: "Total Builder",
            value: totalBuilders.toLocaleString("en-IN"),
            iconBg: "bg-[#EAF1FF] text-[#1865F2]",
            icon: Building2,
          },
          {
            label: "Total Agent",
            value: totalAgents.toLocaleString("en-IN"),
            iconBg: "bg-[#FCE7F3] text-[#EC4899]",
            icon: Users,
          },
          {
            label: "Total Properties",
            value: totalProperties.toLocaleString("en-IN"),
            iconBg: "bg-[#FFEDD5] text-[#F97316]",
            icon: Layers,
          },
          {
            label: "Pending Approvals",
            value: pendingApprovals.toLocaleString("en-IN"),
            iconBg: "bg-[#EAF1FF] text-[#1865F2]",
            icon: Clock,
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl bg-white border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center gap-3.5"
            >
              <span className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${kpi.iconBg}`}>
                <Icon size={19} />
              </span>
              <div className="min-w-0">
                <div className="text-[20px] font-extrabold text-[#0B132B] leading-tight truncate">
                  {kpi.value}
                </div>
                <div className="text-[11.5px] font-medium text-slate-500 mt-0.5 truncate">
                  {kpi.label}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 2. Sales Performance + Growth Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-bold text-[#0B132B]">Sales Performance</h2>
            <div className="relative flex items-center">
              <select
                value={salesRange}
                onChange={(e) => setSalesRange(e.target.value as "Last 30 Days" | "Last 90 Days")}
                className="h-8 pl-3 pr-7 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-600 cursor-pointer"
              >
                <option value="Last 30 Days">Last 30 Days</option>
                <option value="Last 90 Days">Last 90 Days</option>
              </select>
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={SALES_SERIES_BY_RANGE[salesRange]}
                margin={{ top: 10, right: 12, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="opsSalesBlue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1865F2" stopOpacity={0.16} />
                    <stop offset="95%" stopColor="#1865F2" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#94A3B8" }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#94A3B8" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "10px",
                    borderColor: "#E2E8F0",
                    fontSize: "11px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  fill="url(#opsSalesBlue)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-bold text-[#0B132B]">Growth</h2>
            <span className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-600 inline-flex items-center">
              Monthly
            </span>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={GROWTH_SERIES_MONTHLY}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="opsGrowthGreen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22C55E" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#22C55E" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#94A3B8" }} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
                  tick={{ fontSize: 10, fill: "#94A3B8" }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "10px",
                    borderColor: "#E2E8F0",
                    fontSize: "11px",
                  }}
                />
                <Area
                  type="linear"
                  dataKey="count"
                  stroke="#22C55E"
                  strokeWidth={2}
                  strokeDasharray="3 3"
                  fill="url(#opsGrowthGreen)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 3. Listing by type + Listing Status + Recent Approvals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <h2 className="text-[15px] font-bold text-[#0B132B]">Listing by type</h2>
          <div className="flex items-center gap-4">
            <div className="relative w-36 h-36 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={listingTypeData}
                    dataKey="value"
                    innerRadius={44}
                    outerRadius={64}
                    paddingAngle={3}
                    stroke="none"
                  >
                    {listingTypeData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[16px] font-extrabold text-[#0B132B] leading-none">
                  {totalProperties.toLocaleString("en-IN")}
                </span>
                <span className="text-[10px] text-slate-400 mt-1">Total Listing</span>
              </div>
            </div>

            <div className="flex-1 space-y-2.5 text-xs">
              {listingTypeData.map((item) => (
                <div key={item.name} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-medium text-slate-700">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span>{item.name}</span>
                  </span>
                  <span className="font-bold text-[#0B132B]">
                    {Math.round((item.value / typeTotal) * 100)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <h2 className="text-[15px] font-bold text-[#0B132B]">Listing Status</h2>
          <div className="space-y-3.5">
            {listingStatusCounts.map((row) => {
              const Icon = row.icon;
              return (
                <div key={row.label} className="flex items-center gap-3">
                  <span className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${row.iconBg}`}>
                    <Icon size={14} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between text-[11.5px] mb-1">
                      <span className="font-semibold text-[#0B132B]">{row.label}</span>
                      <span className="font-bold text-[#0B132B]">
                        {row.count.toLocaleString("en-IN")} ({row.pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${row.bar}`}
                        style={{ width: `${Math.max(4, Math.min(100, row.pct))}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-[#0B132B]">Recent Approvals</h2>
            <Link
              href="/operations/properties/approvals"
              className="text-[11px] font-semibold text-[#1865F2] hover:underline inline-flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight size={12} />
            </Link>
          </div>

          {recentApprovals.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No property approvals yet.</p>
          ) : (
            <div className="space-y-2.5">
              {recentApprovals.map((prop) => {
                const sellerName =
                  prop.organization?.name ||
                  [prop.user?.person?.firstName, prop.user?.person?.lastName]
                    .filter(Boolean)
                    .join(" ") ||
                  "Seller";
                const isVerified = prop.verificationStatus === "VERIFIED";
                return (
                  <div
                    key={prop.id}
                    className="flex items-center justify-between gap-2.5 py-1"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 text-slate-400">
                        <Building2 size={14} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11.5px] font-bold text-[#0B132B] truncate">
                          {prop.title}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {prop.city || "Listing"} • {sellerName}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold ${
                          isVerified
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-amber-50 text-amber-600"
                        }`}
                      >
                        {isVerified ? "Approved" : prop.verificationStatus || "Pending"}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {formatShortDate(prop.createdAt)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 4. Recent Registrations + Recent Activity + Quick Actions & Platform Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-[#0B132B]">Recent Registrations</h2>
            <Link
              href="/operations/users/buyers"
              className="text-[11px] font-semibold text-[#1865F2] hover:underline inline-flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight size={12} />
            </Link>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {(["All", "Agents", "Builders", "Users"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRegFilter(tab)}
                className={`px-3 py-1 rounded-full text-[10.5px] font-semibold cursor-pointer ${
                  regFilter === tab
                    ? "bg-[#EAF1FF] text-[#1865F2]"
                    : "bg-slate-50 text-slate-500 hover:text-slate-800"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {filteredRegistrations.length === 0 ? (
            <p className="text-xs text-slate-400 py-5 text-center">No recent registrations.</p>
          ) : (
            <div className="space-y-2.5 pt-1">
              {filteredRegistrations.map((u) => {
                const name =
                  [u.person?.firstName, u.person?.lastName].filter(Boolean).join(" ") ||
                  u.email ||
                  "User";
                const initials = name
                  .split(" ")
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((p) => p[0]?.toUpperCase() ?? "")
                  .join("");
                const roleLabel = u.memberships?.some((m) => m.scope === "ORGANIZATION")
                  ? "Builder"
                  : u.sellerProfile
                    ? "Agent"
                    : "Buyer";
                return (
                  <div key={u.id} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] flex items-center justify-center shrink-0">
                        {initials || "U"}
                      </span>
                      <span className="font-bold text-[#0B132B] truncate">{name}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-[10.5px]">
                      <span className="text-slate-500">{roleLabel}</span>
                      <span className="text-slate-400">{formatShortDate(u.createdAt)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-[#0B132B]">Recent Activity</h2>
            <Link
              href="/operations/properties"
              className="text-[11px] font-semibold text-[#1865F2] hover:underline inline-flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight size={12} />
            </Link>
          </div>

          <div className="space-y-3">
            {[
              {
                title: "New property listed",
                sub: properties[0]?.title || "Recent platform listing",
                time: formatShortDate(properties[0]?.createdAt),
                badge: "bg-emerald-50 text-emerald-600",
                icon: Building2,
              },
              {
                title: "New user registered",
                sub: users[0]?.email || "New platform member",
                time: formatShortDate(users[0]?.createdAt),
                badge: "bg-blue-50 text-[#1865F2]",
                icon: Users,
              },
              {
                title: "Subscription plans active",
                sub: `${plans.length} catalog plan(s) configured`,
                time: "Active",
                badge: "bg-purple-50 text-purple-600",
                icon: Layers,
              },
              {
                title: "Support tickets queue",
                sub: `${tickets.length} ticket(s) synced`,
                time: tickets[0] ? formatShortDate(tickets[0].createdAt) : "Live",
                badge: "bg-amber-50 text-amber-600",
                icon: Ticket,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${item.badge}`}>
                      <Icon size={13} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-bold text-[#0B132B]">{item.title}</div>
                      <div className="text-[10px] text-slate-400 truncate">{item.sub}</div>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0">{item.time}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <h2 className="text-[15px] font-bold text-[#0B132B]">Quick Actions</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-2">
            {[
              { label: "Add User", icon: UserPlus, href: "/operations/users/buyers" },
              { label: "Approve Listings", icon: Building2, href: "/operations/properties/approvals" },
              { label: "Manage Plans", icon: Layers, href: "/operations/revenue/plans" },
              { label: "View Tickets", icon: Headphones, href: "/operations/help-support" },
            ].map((act) => {
              const Icon = act.icon;
              return (
                <button
                  key={act.label}
                  type="button"
                  onClick={() => router.push(act.href)}
                  className="p-2.5 rounded-xl border border-slate-200 hover:border-[#1865F2] hover:bg-blue-50/40 flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer"
                >
                  <Icon size={16} className="text-[#1865F2]" />
                  <span className="text-[10px] font-semibold text-[#0B132B] leading-tight">
                    {act.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[13.5px] font-bold text-[#0B132B]">Platform Overview</h3>
              <button
                type="button"
                onClick={handleExportReport}
                className="text-[10.5px] font-semibold text-[#1865F2] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Download size={11} />
                <span>Export Report</span>
              </button>
            </div>

            <div className="space-y-2 text-[11.5px]">
              {[
                { label: "Total Users Registered", value: totalUsers.toLocaleString("en-IN"), badge: "text-emerald-600", icon: Users },
                { label: "Published Properties", value: (listingStats?.published ?? 0).toLocaleString("en-IN"), badge: "text-emerald-600", icon: Calendar },
                { label: "Active Plans", value: String(plans.filter((p) => p.isActive !== false).length), badge: "text-emerald-600", icon: Layers },
                { label: "Open Tickets", value: String(tickets.length), badge: "text-amber-600", icon: Ticket },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-slate-600">
                      <Icon size={13} className="text-slate-400" />
                      <span>{stat.label}</span>
                    </span>
                    <span className="font-bold text-[#0B132B]">{stat.value}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
