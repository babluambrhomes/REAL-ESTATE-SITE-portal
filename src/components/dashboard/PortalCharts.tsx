"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Calendar, TrendingUp } from "lucide-react";
import { crmApi, type ApiEnquiry } from "@/lib/features/crm/crmApi";
import { usePermissions } from "@/lib/auth/usePermissions";
import { useAppSelector } from "@/store/hooks";

interface PortalChartsProps {
  totalLeads?: number;
  newLeads?: number;
}

const TIME_RANGE_DAYS: Record<string, number> = {
  "Last 7 Days": 7,
  "Last 30 Days": 30,
  "This Quarter": 90,
  "This Year": 365,
};

export const PortalCharts = ({ totalLeads, newLeads }: PortalChartsProps) => {
  const [timeRange, setTimeRange] = useState("Last 30 Days");
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const workspaceId = useAppSelector((s) => s.workspace.selectedWorkspaceId);
  const { can, isOperations } = usePermissions();

  const { data: leadsData } = useQuery({
    queryKey: ["dashboard", "leads-chart", workspaceId ?? "individual"],
    enabled: isAuthenticated && !isOperations && can("lead.read"),
    queryFn: async () => {
      const [enqRes, statsRes] = await Promise.allSettled([
        crmApi.getEnquiries({ limit: 100 }),
        crmApi.getEnquiryStats(),
      ]);

      const raw = enqRes.status === "fulfilled" ? enqRes.value?.data : null;
      const enquiries: ApiEnquiry[] = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
        ? raw.data
        : [];
      const stats =
        statsRes.status === "fulfilled" && statsRes.value?.data
          ? statsRes.value.data
          : null;

      return { enquiries, stats };
    },
  });

  const enquiries = useMemo(() => leadsData?.enquiries ?? [], [leadsData?.enquiries]);
  const stats = leadsData?.stats ?? null;

  const chartData = useMemo(() => {
    const days = TIME_RANGE_DAYS[timeRange] ?? 30;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);

    const filtered = enquiries.filter((item) => {
      const created = new Date(item.createdAt);
      return !Number.isNaN(created.getTime()) && created >= cutoff;
    });

    if (filtered.length === 0) return [];

    const buckets = new Map<string, { date: string; total: number; newCount: number; sortKey: number }>();
    for (const item of filtered) {
      const created = new Date(item.createdAt);
      const dayStart = new Date(created.getFullYear(), created.getMonth(), created.getDate());
      const label = dayStart.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      });
      const existing = buckets.get(label) ?? {
        date: label,
        total: 0,
        newCount: 0,
        sortKey: dayStart.getTime(),
      };
      existing.total += 1;
      if (item.status === "NEW") existing.newCount += 1;
      buckets.set(label, existing);
    }

    return Array.from(buckets.values()).sort((a, b) => a.sortKey - b.sortKey);
  }, [enquiries, timeRange]);

  const pipelineStages = useMemo(() => {
    const countStatus = (codes: string[]) =>
      enquiries.filter((e) => codes.includes(e.status)).length;

    const rawStages = [
      {
        stage: "New",
        count: newLeads ?? stats?.new ?? stats?.NEW ?? countStatus(["NEW"]),
        pillBg: "bg-[#EAF2FF]",
        pillText: "text-[#1865F2]",
        barColor: "bg-[#1865F2]",
      },
      {
        stage: "Contacted",
        count: stats?.contacted ?? stats?.CONTACTED ?? countStatus(["CONTACTED"]),
        pillBg: "bg-[#F3EAFF]",
        pillText: "text-[#8B5CF6]",
        barColor: "bg-[#8B5CF6]",
      },
      {
        stage: "Site Visit",
        count: stats?.siteVisit ?? stats?.SITE_VISIT ?? countStatus(["SITE_VISIT"]),
        pillBg: "bg-[#FFF3E6]",
        pillText: "text-[#F97316]",
        barColor: "bg-[#F97316]",
      },
      {
        stage: "Converted",
        count:
          stats?.won ??
          stats?.WON ??
          stats?.converted ??
          stats?.CONVERTED ??
          countStatus(["WON", "COMPLETED", "CONVERTED"]),
        pillBg: "bg-[#E3FAF2]",
        pillText: "text-[#00B86B]",
        barColor: "bg-[#00B86B]",
      },
      {
        stage: "Not Respond",
        count:
          stats?.lost ??
          stats?.LOST ??
          stats?.noShow ??
          stats?.NO_SHOW ??
          stats?.notRespond ??
          stats?.NOT_RESPOND ??
          stats?.cancelled ??
          stats?.CANCELLED ??
          countStatus(["LOST", "NO_SHOW", "NOT_RESPOND", "CANCELLED"]),
        pillBg: "bg-[#FFE4E6]",
        pillText: "text-[#E11D48]",
        barColor: "bg-[#E11D48]",
      },
    ];

    const maxCount = Math.max(...rawStages.map((s) => s.count), 1);
    return rawStages.map((s) => ({
      ...s,
      width: s.count > 0 ? `${Math.max(8, Math.round((s.count / maxCount) * 100))}%` : "0%",
    }));
  }, [enquiries, newLeads, stats]);

  const effectiveTotalLeads = totalLeads ?? stats?.total ?? enquiries.length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 font-jakarta">
      {/* 1. Leads Performance Card (Span 8) */}
      <div className="lg:col-span-8 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center justify-between pb-3">
          <h3 className="text-[17px] font-bold text-[#0B132B]">
            Leads Performance
          </h3>

          <div className="relative">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="h-8 pl-3 pr-7 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white appearance-none cursor-pointer focus:outline-none shadow-2xs font-medium"
            >
              <option value="Last 7 Days">Last 7 Days</option>
              <option value="Last 30 Days">Last 30 Days</option>
              <option value="This Quarter">This Quarter</option>
              <option value="This Year">This Year</option>
            </select>
            <Calendar size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>

        {/* Total leads stat & Legends Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#EAF2FF] text-[#1865F2] flex items-center justify-center">
              <TrendingUp size={16} strokeWidth={2.5} />
            </div>
            <div>
              <span className="text-[18px] font-bold text-[#0B132B] block leading-none">
                {effectiveTotalLeads}
              </span>
              <span className="text-[11px] text-slate-400 font-medium">
                Total leads
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-[11.5px] text-slate-500 font-medium">
            <span className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#1865F2]" />
              <span>All Enquiries</span>
            </span>
            <span className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#94A3B8]" />
              <span>New</span>
            </span>
          </div>
        </div>

        {/* Area Chart Container */}
        <div className="relative w-full h-[250px] pt-4">
          {chartData.length === 0 ? (
            <div className="h-full rounded-xl border border-dashed border-slate-200 bg-slate-50/50 flex items-center justify-center text-xs text-slate-400 font-medium">
              No enquiries recorded in {timeRange.toLowerCase()}.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="portalLeadsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1865F2" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#1865F2" stopOpacity={0.03} />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="4 4"
                  vertical={false}
                  stroke="#F1F5F9"
                />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#94A3B8", fontSize: 11 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                  tick={{ fill: "#94A3B8", fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E2E8F0",
                    borderRadius: "12px",
                    fontSize: "12px",
                    boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="newCount"
                  name="New Leads"
                  stroke="#94A3B8"
                  strokeWidth={2}
                  fillOpacity={0}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  name="Total Enquiries"
                  stroke="#1865F2"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#portalLeadsGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* 2. Leads Pipeline Card (Span 4) */}
      <div className="lg:col-span-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex flex-col justify-between">
        <h3 className="text-[17px] font-bold text-[#0B132B] pb-3">
          Leads Pipeline
        </h3>

        <div className="py-2 space-y-4 my-auto">
          {pipelineStages.map((item) => (
            <div key={item.stage} className="flex items-center gap-3">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center text-[12.5px] font-bold ${item.pillBg} ${item.pillText} shrink-0`}
              >
                {item.count}
              </div>

              <span className="w-24 text-[13px] font-medium text-slate-700 shrink-0">
                {item.stage}
              </span>

              <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full ${item.barColor} transition-all duration-500`}
                  style={{ width: item.width }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2" />
      </div>
    </div>
  );
};
