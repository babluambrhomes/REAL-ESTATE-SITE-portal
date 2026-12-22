"use client";

import { useRouter } from "next/navigation";
import {
  Eye,
  Users,
  Repeat,
  Clock,
  TrendingUp,
  MapPin,
  MoreHorizontal,
  ArrowRight,
  Target,
} from "lucide-react";
import { usePermissions } from "@/helpers/usePermissions";
import {
  AudiencePageHeader,
  exportAudienceCsv,
  type AudienceDataset,
} from "./audience.helpers";

interface AudienceVisitorsTabProps {
  dataset: AudienceDataset;
  rangeDays: number;
  onRangeChange: (days: number) => void;
  onSwitchTab: (tab: "overview" | "followers" | "visitors" | "activity") => void;
}

const SPARKLINE_POINTS = [
  "M 0 22 Q 25 18 45 14 T 90 10 T 135 6",
  "M 0 24 Q 25 22 50 18 T 95 14 T 135 7",
  "M 0 20 Q 30 16 60 15 T 100 10 T 135 5",
  "M 0 23 Q 25 14 55 18 T 95 12 T 135 8",
];

const INTEREST_BADGE_CLASS = [
  "bg-[#DBEAFE] text-[#1D4ED8]",
  "bg-[#EDE9FE] text-[#7C3AED]",
  "bg-[#DCFCE7] text-[#15803D]",
  "bg-[#FEF3C7] text-[#B45309]",
];

export function AudienceVisitorsTab({
  dataset,
  rangeDays,
  onRangeChange,
  onSwitchTab,
}: AudienceVisitorsTabProps) {
  const router = useRouter();
  const { userScope } = usePermissions();
  const scopePrefix = userScope === "ORGANIZATION" ? "/organization" : "/seller";

  const svgW = 540;
  const svgH = 175;
  const padX = 28;
  const padY = 20;
  const maxY = Math.max(5, ...dataset.growthSeries.map((p) => p.value));

  const coords = dataset.growthSeries.map((p, idx) => ({
    x: padX + (idx / Math.max(dataset.growthSeries.length - 1, 1)) * (svgW - padX * 2),
    y: svgH - padY - (p.value / maxY) * (svgH - padY * 2),
    ...p,
  }));

  const linePath = coords
    .map((pt, i) => {
      if (i === 0) return `M ${pt.x} ${pt.y}`;
      const prev = coords[i - 1];
      const cx = (prev.x + pt.x) / 2;
      return `C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
    })
    .join(" ");

  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x} ${svgH - padY} L ${coords[0].x} ${svgH - padY} Z`
      : "";

  const highlightIdx = Math.max(0, coords.length - 2);
  const highlightPoint = coords[highlightIdx];

  const firstTimeCount = Math.max(0, dataset.totalLeads - dataset.returningVisitors);
  const firstTimePct =
    dataset.totalLeads > 0 ? Math.round((firstTimeCount / dataset.totalLeads) * 100) : 0;
  const topInterest = dataset.interestSlices[0];

  const handleExport = () => {
    exportAudienceCsv(
      "profile-visitors.csv",
      ["Visitor", "Location", "Interest", "Visit Date"],
      dataset.followersList.map((f) => [f.name, f.location, f.interestedIn, f.followDate])
    );
  };

  const kpis = [
    {
      label: "Total Visitors",
      value: dataset.profileVisitors.toLocaleString("en-IN"),
      badge: "Views",
      iconBg: "bg-[#EAF1FF] text-[#1865F2]",
      stroke: "#1865F2",
      icon: <Eye size={17} />,
      path: SPARKLINE_POINTS[0],
    },
    {
      label: "Interested Visitors",
      value: dataset.totalLeads.toLocaleString("en-IN"),
      badge: "Leads",
      iconBg: "bg-[#F3E8FF] text-[#8B5CF6]",
      stroke: "#8B5CF6",
      icon: <Users size={17} />,
      path: SPARKLINE_POINTS[1],
    },
    {
      label: "Returning Visitors",
      value: dataset.returningVisitors.toLocaleString("en-IN"),
      badge: "Follow-ups",
      iconBg: "bg-[#E6F9F1] text-[#10B981]",
      stroke: "#10B981",
      icon: <Repeat size={17} />,
      path: SPARKLINE_POINTS[2],
    },
    {
      label: "Avg. Visit Engagement",
      value: dataset.engagementRate,
      badge: "Ratio",
      iconBg: "bg-[#EAF1FF] text-[#1865F2]",
      stroke: "#1865F2",
      icon: <Clock size={17} />,
      path: SPARKLINE_POINTS[3],
    },
  ];

  return (
    <div className="space-y-4 font-jakarta pb-8">
      <AudiencePageHeader
        title="Profile Visitors"
        subtitle="See Who's Visiting Your Profile, Where They're From, And How They're Discovering You."
        rangeDays={rangeDays}
        onRangeChange={onRangeChange}
        onExport={handleExport}
      />

      {/* 4 Sparkline KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="bg-white rounded-2xl border border-slate-100 px-4 pt-4 pb-2 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-2 overflow-hidden"
          >
            <div className="flex items-center gap-3">
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${k.iconBg}`}
              >
                {k.icon}
              </span>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-slate-500 truncate">
                  {k.label}
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[20px] font-extrabold text-[#0B132B]">
                    {k.value}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[9.5px] font-bold">
                    {k.badge}
                  </span>
                </div>
              </div>
            </div>
            <svg viewBox="0 0 135 28" className="w-full h-6">
              <path
                d={k.path}
                fill="none"
                stroke={k.stroke}
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </svg>
          </div>
        ))}
      </div>

      {/* Middle Row: Visitor Trend + Top Visitor Locations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center">
              <TrendingUp size={15} />
            </span>
            <div>
              <h2 className="text-[14px] font-bold text-[#0B132B]">Visitor Trend</h2>
              <p className="text-[11px] text-slate-400">
                Daily profile visits over the selected period.
              </p>
            </div>
          </div>

          <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-44 overflow-visible">
            <defs>
              <linearGradient id="visTrendFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1865F2" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#1865F2" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
              const y = padY + frac * (svgH - padY * 2);
              const val = Math.round(maxY * (1 - frac));
              return (
                <g key={idx}>
                  <line
                    x1={padX}
                    x2={svgW - padX}
                    y1={y}
                    y2={y}
                    stroke="#F1F5F9"
                    strokeWidth="1"
                  />
                  <text x="0" y={y + 3} fontSize="9.5" fill="#94A3B8">
                    {val}
                  </text>
                </g>
              );
            })}

            {areaPath && <path d={areaPath} fill="url(#visTrendFill)" />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="#1865F2"
                strokeWidth="2"
                strokeLinecap="round"
              />
            )}

            {highlightPoint && (
              <g>
                <circle
                  cx={highlightPoint.x}
                  cy={highlightPoint.y}
                  r="4"
                  fill="#FFFFFF"
                  stroke="#1865F2"
                  strokeWidth="2"
                />
                <g transform={`translate(${highlightPoint.x - 18}, ${Math.max(4, highlightPoint.y + 8)})`}>
                  <rect width="36" height="18" rx="5" fill="#1865F2" />
                  <text
                    x="18"
                    y="12"
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="700"
                    fill="#FFFFFF"
                  >
                    {highlightPoint.value}
                  </text>
                </g>
              </g>
            )}

            {coords.map((pt, idx) => (
              <text
                key={pt.label + idx}
                x={pt.x}
                y={svgH - 2}
                textAnchor="middle"
                fontSize="9"
                fill="#64748B"
              >
                {pt.label}
              </text>
            ))}
          </svg>
        </div>

        {/* Top Visitor Locations */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center">
              <MapPin size={15} />
            </span>
            <div>
              <h2 className="text-[14px] font-bold text-[#0B132B]">
                Top Visitor Locations
              </h2>
              <p className="text-[11px] text-slate-400">
                Cities from which visitors viewed your profile
              </p>
            </div>
          </div>

          {dataset.locationBreakdown.length === 0 ? (
            <p className="text-xs text-slate-400 py-10 text-center">
              No city visitor data recorded yet.
            </p>
          ) : (
            <div className="space-y-3.5 pt-1">
              {dataset.locationBreakdown.map((loc) => (
                <div key={loc.city} className="grid grid-cols-12 items-center gap-3 text-[12px]">
                  <span className="col-span-4 font-medium text-[#0B132B] truncate">
                    {loc.city}
                  </span>
                  <div className="col-span-6 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#1865F2]"
                      style={{ width: `${loc.pct}%` }}
                    />
                  </div>
                  <span className="col-span-2 text-right font-semibold text-slate-600 text-[11px]">
                    {loc.pct}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Recent Profile Visitors + Visitor Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center">
                <Users size={15} />
              </span>
              <div>
                <h2 className="text-[14px] font-bold text-[#0B132B]">
                  Recent Profile Visitors
                </h2>
                <p className="text-[11px] text-slate-400">
                  People who recently viewed your profile.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSwitchTab("followers")}
              className="text-[11.5px] font-semibold text-[#1865F2] hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <span>View All Visitors</span>
              <ArrowRight size={12} />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[11.5px]">
              <thead className="bg-[#F4F8FF] text-slate-600 font-semibold">
                <tr>
                  <th className="py-2 px-3 rounded-l-lg">Visitor</th>
                  <th className="py-2 px-3">Location</th>
                  <th className="py-2 px-3">Interest</th>
                  <th className="py-2 px-3">Visit Time</th>
                  <th className="py-2 px-2 rounded-r-lg text-center" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dataset.followersList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No profile visitors found yet.
                    </td>
                  </tr>
                ) : (
                  dataset.followersList.slice(0, 5).map((v, idx) => (
                    <tr
                      key={v.id}
                      onClick={() => router.push(`${scopePrefix}/crm/${v.id}`)}
                      className="hover:bg-slate-50/70 cursor-pointer"
                    >
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-full bg-[#B48A78] text-white font-bold text-[10.5px] flex items-center justify-center shrink-0">
                            {v.initials}
                          </span>
                          <div>
                            <div className="font-semibold text-[#0B132B]">{v.name}</div>
                            <div className="text-[10px] text-slate-400">
                              {v.status === "Following" ? "Active visitor" : "First-time visitor"}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={11} className="text-slate-400" />
                          <span>{v.location}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-md text-[10px] font-semibold inline-block max-w-[110px] truncate ${
                            INTEREST_BADGE_CLASS[idx % INTEREST_BADGE_CLASS.length]
                          }`}
                        >
                          {v.interestedIn}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                        {v.followDate}
                      </td>
                      <td className="py-2.5 px-2 text-center text-slate-400">
                        <MoreHorizontal size={14} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Visitor Insights */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center">
              <TrendingUp size={15} />
            </span>
            <div>
              <h2 className="text-[14px] font-bold text-[#0B132B]">Visitor Insights</h2>
              <p className="text-[11px] text-slate-400">
                Key insights from your profile visitors.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-[#E6EEFF] flex items-center gap-3">
              <span className="w-9 h-9 rounded-lg bg-[#DCEAFE] text-[#1865F2] flex items-center justify-center shrink-0">
                <TrendingUp size={16} />
              </span>
              <div>
                <div className="text-[12.5px] font-bold text-[#0B132B]">
                  {dataset.profileVisitors} total profile visits
                </div>
                <p className="text-[10.5px] text-slate-500">
                  Measured over the last {rangeDays} days across listings.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-[#E6EEFF] flex items-center gap-3">
              <span className="w-9 h-9 rounded-lg bg-[#DCEAFE] text-[#1865F2] flex items-center justify-center shrink-0">
                <Users size={16} />
              </span>
              <div>
                <div className="text-[12.5px] font-bold text-[#0B132B]">
                  {firstTimePct}% are first-time visitors
                </div>
                <p className="text-[10.5px] text-slate-500">
                  New buyers discovering your Roofin public seller profile.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-[#E6EEFF] flex items-center gap-3">
              <span className="w-9 h-9 rounded-lg bg-[#DCEAFE] text-[#1865F2] flex items-center justify-center shrink-0">
                <Target size={16} />
              </span>
              <div>
                <div className="text-[12.5px] font-bold text-[#0B132B]">
                  {topInterest
                    ? `Most interest in ${topInterest.label}`
                    : "Most interest in Buying"}
                </div>
                <p className="text-[10.5px] text-slate-500">
                  {topInterest
                    ? `${topInterest.pct}% of audience enquiries focused on this segment.`
                    : "Awaiting buyer interest breakdown."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
