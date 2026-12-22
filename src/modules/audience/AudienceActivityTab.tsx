"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Heart,
  MessageSquare,
  Share2,
  Bookmark,
  MousePointerClick,
  BarChart3,
  Award,
  Activity,
  ArrowRight,
  Target,
  Eye,
} from "lucide-react";
import { usePermissions } from "@/helpers/usePermissions";
import {
  AudienceDonutChart,
  AudiencePageHeader,
  exportAudienceCsv,
  type AudienceDataset,
} from "./audience.helpers";

interface AudienceActivityTabProps {
  dataset: AudienceDataset;
  rangeDays: number;
  onRangeChange: (days: number) => void;
  onSwitchTab: (tab: "overview" | "followers" | "visitors" | "activity") => void;
}

export function AudienceActivityTab({
  dataset,
  rangeDays,
  onRangeChange,
  onSwitchTab,
}: AudienceActivityTabProps) {
  const router = useRouter();
  const { userScope } = usePermissions();
  const scopePrefix = userScope === "ORGANIZATION" ? "/organization" : "/seller";
  const [selectedPropertyFilter, setSelectedPropertyFilter] = useState("ALL");

  const svgW = 540;
  const svgH = 185;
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

  const totalActions =
    dataset.actionCounts.likes +
    dataset.actionCounts.comments +
    dataset.actionCounts.shares +
    dataset.actionCounts.saves +
    dataset.actionCounts.clicks;

  const actionSlices =
    totalActions > 0
      ? [
          {
            label: "Likes",
            pct: Math.round((dataset.actionCounts.likes / totalActions) * 100),
            color: "#1865F2",
          },
          {
            label: "Click",
            pct: Math.round((dataset.actionCounts.clicks / totalActions) * 100),
            color: "#22C55E",
          },
          {
            label: "Saves",
            pct: Math.round((dataset.actionCounts.saves / totalActions) * 100),
            color: "#A7F3D0",
          },
          {
            label: "Comments",
            pct: Math.round((dataset.actionCounts.comments / totalActions) * 100),
            color: "#BFDBFE",
          },
          {
            label: "Shares",
            pct: Math.max(
              0,
              100 -
                (Math.round((dataset.actionCounts.likes / totalActions) * 100) +
                  Math.round((dataset.actionCounts.clicks / totalActions) * 100) +
                  Math.round((dataset.actionCounts.saves / totalActions) * 100) +
                  Math.round((dataset.actionCounts.comments / totalActions) * 100))
            ),
            color: "#DDD6FE",
          },
        ]
      : [];

  const handleExport = () => {
    exportAudienceCsv(
      "audience-activity.csv",
      ["Property", "Views", "Leads"],
      dataset.topProperties.map((p) => [p.title, p.views, p.leads])
    );
  };

  const kpiCards = [
    {
      label: "Likes / Enquiries",
      val: dataset.actionCounts.likes,
      bg: "bg-[#FFE4E6] text-[#E11D48]",
      icon: <Heart size={18} className="fill-current" />,
    },
    {
      label: "Comments",
      val: dataset.actionCounts.comments,
      bg: "bg-[#DCEAFE] text-[#1865F2]",
      icon: <MessageSquare size={18} />,
    },
    {
      label: "Shares",
      val: dataset.actionCounts.shares,
      bg: "bg-[#F3E8FF] text-[#8B5CF6]",
      icon: <Share2 size={18} />,
    },
    {
      label: "Saves",
      val: dataset.actionCounts.saves,
      bg: "bg-[#FFEDD5] text-[#EA580C]",
      icon: <Bookmark size={18} />,
    },
    {
      label: "Clicks",
      val: dataset.actionCounts.clicks,
      bg: "bg-[#DCFCE7] text-[#16A34A]",
      icon: <MousePointerClick size={18} />,
    },
  ];

  const feedStyles = [
    {
      bg: "bg-[#FFE4E6] text-[#E11D48]",
      icon: <Heart size={13} className="fill-current" />,
      verb: "liked & enquired on",
    },
    {
      bg: "bg-[#DCEAFE] text-[#1865F2]",
      icon: <MessageSquare size={13} />,
      verb: "commented on",
    },
    {
      bg: "bg-[#FFEDD5] text-[#EA580C]",
      icon: <Bookmark size={13} />,
      verb: "saved your listing",
    },
    {
      bg: "bg-[#F3E8FF] text-[#8B5CF6]",
      icon: <Share2 size={13} />,
      verb: "shared your property",
    },
  ];

  return (
    <div className="space-y-4 font-jakarta pb-8">
      <AudiencePageHeader
        title="Audience Activity"
        subtitle="Track How Your Audience Interacts With Your Profile, Properties And Content."
        rangeDays={rangeDays}
        onRangeChange={onRangeChange}
        onExport={handleExport}
      />

      {/* 5 Compact Engagement KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {kpiCards.map((c) => (
          <div
            key={c.label}
            className="bg-white rounded-2xl border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center gap-3"
          >
            <span
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${c.bg}`}
            >
              {c.icon}
            </span>
            <div>
              <div className="text-[11px] font-medium text-slate-500">{c.label}</div>
              <div className="text-[20px] font-extrabold text-[#0B132B] leading-tight">
                {c.val.toLocaleString("en-IN")}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Middle Row: Engagement Trend + Engagement by Action */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center">
                <BarChart3 size={15} />
              </span>
              <div>
                <h2 className="text-[14px] font-bold text-[#0B132B]">Engagement Trend</h2>
                <p className="text-[11px] text-slate-400">
                  Total audience interactions over time.
                </p>
              </div>
            </div>

            <select
              value={selectedPropertyFilter}
              onChange={(e) => setSelectedPropertyFilter(e.target.value)}
              className="h-8 px-3 rounded-lg border border-slate-200 text-[11px] font-medium text-[#0B132B] bg-white focus:outline-none max-w-[180px]"
            >
              <option value="ALL">All Active Listings</option>
              {dataset.topProperties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-44 overflow-visible">
            <defs>
              <linearGradient id="engTrendFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1865F2" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#1865F2" stopOpacity="0.01" />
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

            {areaPath && <path d={areaPath} fill="url(#engTrendFill)" />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="#1865F2"
                strokeWidth="2"
                strokeLinecap="round"
              />
            )}

            {coords.map((pt, idx) => (
              <text
                key={pt.label + idx}
                x={pt.x}
                y={svgH - 2}
                textAnchor="middle"
                fontSize="9.5"
                fill="#64748B"
              >
                {pt.label}
              </text>
            ))}
          </svg>
        </div>

        {/* Engagement by Action Donut */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col justify-between space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center">
              <Target size={15} />
            </span>
            <div>
              <h2 className="text-[14px] font-bold text-[#0B132B]">
                Engagement by Action
              </h2>
              <p className="text-[11px] text-slate-400">How your audience is interacting.</p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 my-auto">
            <AudienceDonutChart
              totalLabel={totalActions.toLocaleString("en-IN")}
              subLabel="Total Actions"
              slices={actionSlices}
            />

            <div className="flex-1 space-y-2.5">
              {actionSlices.length === 0 ? (
                <p className="text-[11px] text-slate-400">No interactions yet.</p>
              ) : (
                actionSlices.map((s) => (
                  <div
                    key={s.label}
                    className="flex items-center justify-between gap-2 text-[11px]"
                  >
                    <span className="flex items-center gap-2 text-slate-700 font-medium">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: s.color }}
                      />
                      <span>{s.label}</span>
                    </span>
                    <span className="font-bold text-[#0B132B]">{s.pct}%</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Top Performing Actions + Recent Audience Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center">
              <Award size={15} />
            </span>
            <div>
              <h2 className="text-[14px] font-bold text-[#0B132B]">
                Top Performing Audience Actions
              </h2>
              <p className="text-[11px] text-slate-400">
                Content, Properties and actions that got the most engagement.
              </p>
            </div>
          </div>

          {dataset.topProperties.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">
              Publish properties to see top performing engagement rankings.
            </p>
          ) : (
            <div className="space-y-3">
              {dataset.topProperties.slice(0, 3).map((prop, idx) => (
                <div
                  key={prop.id}
                  onClick={() => router.push(`${scopePrefix}/property/${prop.id}/preview`)}
                  className="p-2.5 rounded-xl border border-slate-100 hover:border-blue-200 flex items-center justify-between gap-3 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-[#EAF1FF] text-[#1865F2] text-[11px] font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="relative w-16 h-11 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                      <Image
                        src={prop.image}
                        alt={prop.title}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12px] font-bold text-[#0B132B] truncate">
                        {prop.title}
                      </div>
                      <div className="text-[10.5px] text-slate-400 mt-0.5">
                        {prop.type} • {prop.city}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 space-y-1">
                    <span className="px-2 py-0.5 rounded-md bg-[#EAF1FF] text-[#1865F2] text-[11px] font-bold inline-block">
                      {prop.views + prop.leads}
                    </span>
                    <div className="flex items-center justify-end gap-2 text-[10px] text-slate-500">
                      <span className="inline-flex items-center gap-0.5 text-rose-500">
                        <Heart size={10} className="fill-current" /> {prop.leads}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[#1865F2]">
                        <Eye size={10} /> {prop.views}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Audience Activity */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center">
                <Activity size={15} />
              </span>
              <div>
                <h2 className="text-[14px] font-bold text-[#0B132B]">
                  Recent Audience Activity
                </h2>
                <p className="text-[11px] text-slate-400">
                  Latest interactions from your audience.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSwitchTab("followers")}
              className="text-[11.5px] font-semibold text-[#1865F2] hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <span>View all</span>
              <ArrowRight size={12} />
            </button>
          </div>

          {dataset.followersList.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">
              No recent buyer activity recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {dataset.followersList.slice(0, 4).map((f, idx) => {
                const st = feedStyles[idx % feedStyles.length];
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => router.push(`${scopePrefix}/crm/${f.id}`)}
                    className="w-full py-3 flex items-center gap-3 text-left hover:bg-slate-50/70 rounded-lg px-1 cursor-pointer transition-colors"
                  >
                    <span className="w-9 h-9 rounded-full bg-[#B48A78] text-white font-bold text-xs flex items-center justify-center shrink-0">
                      {f.initials}
                    </span>
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${st.bg}`}
                    >
                      {st.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] text-[#0B132B] truncate">
                        <span className="font-bold">{f.name}</span> {st.verb}{" "}
                        <span className="font-semibold">
                          &ldquo;{f.propertyTitle || f.interestedIn}&rdquo;
                        </span>
                      </p>
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        {f.followDate}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
