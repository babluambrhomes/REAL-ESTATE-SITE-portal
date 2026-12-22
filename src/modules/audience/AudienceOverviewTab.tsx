"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Users,
  Eye,
  Target,
  Repeat,
  MapPin,
  Bookmark,
  Video,
  ArrowRight,
  BarChart3,
} from "lucide-react";
import { usePermissions } from "@/helpers/usePermissions";
import {
  AudienceDonutChart,
  AudiencePageHeader,
  exportAudienceCsv,
  type AudienceDataset,
} from "./audience.helpers";

interface AudienceOverviewTabProps {
  dataset: AudienceDataset;
  rangeDays: number;
  onRangeChange: (days: number) => void;
  onSwitchTab: (tab: "overview" | "followers" | "visitors" | "activity") => void;
}

export function AudienceOverviewTab({
  dataset,
  rangeDays,
  onRangeChange,
  onSwitchTab,
}: AudienceOverviewTabProps) {
  const router = useRouter();
  const { userScope } = usePermissions();
  const scopePrefix = userScope === "ORGANIZATION" ? "/organization" : "/seller";

  const svgW = 580;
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

  const recentActivity = dataset.followersList.slice(0, 4).map((f, idx) => {
    const modes = [
      {
        title: `${f.name} enquired on your profile.`,
        sub: f.propertyTitle || "General Profile Enquiry",
        iconBg: "bg-[#EAF1FF] text-[#1865F2]",
        icon: <Users size={13} />,
      },
      {
        title: `${f.name} saved your listing.`,
        sub: f.interestedIn,
        iconBg: "bg-[#E6F9F1] text-[#10B981]",
        icon: <Bookmark size={13} />,
      },
      {
        title: `${f.name} viewed your public profile.`,
        sub: f.location !== "Unspecified" ? f.location : "Portal Discovery",
        iconBg: "bg-[#EFF6FF] text-[#2563EB]",
        icon: <Eye size={13} />,
      },
      {
        title: `${f.name} explored property details.`,
        sub: f.propertyTitle || "Featured Project",
        iconBg: "bg-[#F3E8FF] text-[#8B5CF6]",
        icon: <Video size={13} />,
      },
    ];
    return { id: f.id, time: f.followDate, ...modes[idx % modes.length] };
  });

  const handleExport = () => {
    exportAudienceCsv(
      "audience-overview.csv",
      ["Follower", "Location", "Interested In", "Status", "Date"],
      dataset.followersList.map((f) => [
        f.name,
        f.location,
        f.interestedIn,
        f.status,
        f.followDate,
      ])
    );
  };

  return (
    <div className="space-y-4 font-jakarta pb-8">
      <AudiencePageHeader
        title="Audience"
        subtitle="Understand Your Followers, Profile Visitors And Audience Growth."
        rangeDays={rangeDays}
        onRangeChange={onRangeChange}
        onExport={handleExport}
      />

      {/* 4 KPI Cards (Alternating Pastel Blue & Mint) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-[#F4F8FF] border border-[#E4EDFF] p-4 flex items-center gap-3.5">
          <span className="w-11 h-11 rounded-xl bg-[#1865F2] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Users size={19} />
          </span>
          <div>
            <div className="text-[11px] font-medium text-slate-600">Total Followers</div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[20px] font-extrabold text-[#0B132B]">
                {dataset.totalFollowers.toLocaleString("en-IN")}
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-bold">
                Live
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F0FDF4] border border-[#DCFCE7] p-4 flex items-center gap-3.5">
          <span className="w-11 h-11 rounded-xl bg-[#16A34A] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Eye size={19} />
          </span>
          <div>
            <div className="text-[11px] font-medium text-slate-600">Profile Visitors</div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[20px] font-extrabold text-[#0B132B]">
                {dataset.profileVisitors.toLocaleString("en-IN")}
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-bold">
                Views
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F4F8FF] border border-[#E4EDFF] p-4 flex items-center gap-3.5">
          <span className="w-11 h-11 rounded-xl bg-[#1865F2] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Target size={19} />
          </span>
          <div>
            <div className="text-[11px] font-medium text-slate-600">Engagement Rate</div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[20px] font-extrabold text-[#0B132B]">
                {dataset.engagementRate}
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-bold">
                Ratio
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F0FDF4] border border-[#DCFCE7] p-4 flex items-center gap-3.5">
          <span className="w-11 h-11 rounded-xl bg-[#16A34A] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Repeat size={19} />
          </span>
          <div>
            <div className="text-[11px] font-medium text-slate-600">Returning Visitors</div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[20px] font-extrabold text-[#0B132B]">
                {dataset.returningVisitors.toLocaleString("en-IN")}
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-bold">
                Active
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Middle Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Audience Growth Chart */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[14px] font-bold text-[#0B132B]">Audience Growth</h2>
              <p className="text-[11px] text-slate-400">
                Track your total followers and audience trend over time.
              </p>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-white border border-slate-100 shadow-xs text-right">
              <div className="text-[11.5px] font-bold text-[#0B132B]">
                {dataset.totalFollowers} Followers
              </div>
              <div className="text-[9.5px] text-emerald-600 font-semibold">
                Last {rangeDays} days
              </div>
            </div>
          </div>

          <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-48 overflow-visible">
            <defs>
              <linearGradient id="audGrowthFill" x1="0" y1="0" x2="0" y2="1">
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

            {areaPath && <path d={areaPath} fill="url(#audGrowthFill)" />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="#1865F2"
                strokeWidth="2"
                strokeLinecap="round"
              />
            )}

            {coords.length > 0 && (
              <circle
                cx={coords[coords.length - 1].x}
                cy={coords[coords.length - 1].y}
                r="4"
                fill="#FFFFFF"
                stroke="#1865F2"
                strokeWidth="2"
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

        {/* Audience Interests Donut */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-[14px] font-bold text-[#0B132B]">Audience Interests</h2>
            <p className="text-[11px] text-slate-400">
              What your audience is most interested in.
            </p>
          </div>

          <div className="flex items-center justify-between gap-4 my-auto">
            <AudienceDonutChart
              totalLabel={dataset.totalLeads.toLocaleString("en-IN")}
              subLabel="Total Audience"
              slices={dataset.interestSlices}
            />

            <div className="flex-1 space-y-2.5">
              {dataset.interestSlices.length === 0 ? (
                <p className="text-[11px] text-slate-400">No enquiries yet</p>
              ) : (
                dataset.interestSlices.map((s) => (
                  <div
                    key={s.label}
                    className="flex items-center justify-between gap-2 text-[11px]"
                  >
                    <span className="flex items-center gap-2 text-slate-700 font-medium truncate">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: s.color }}
                      />
                      <span className="truncate">{s.label}</span>
                    </span>
                    <span className="font-bold text-[#0B132B] shrink-0">{s.pct}%</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom 3-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Top Locations */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3.5">
          <div>
            <h3 className="text-[13.5px] font-bold text-[#0B132B]">Top Locations</h3>
            <p className="text-[10.5px] text-slate-400">Where your audience is from.</p>
          </div>

          {dataset.locationBreakdown.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No location data yet.</p>
          ) : (
            <div className="space-y-3">
              {dataset.locationBreakdown.slice(0, 5).map((loc) => (
                <div key={loc.city} className="grid grid-cols-12 items-center gap-2 text-[11px]">
                  <span className="col-span-5 flex items-center gap-1.5 text-[#0B132B] font-medium truncate">
                    <MapPin size={12} className="text-[#1865F2] shrink-0" />
                    <span className="truncate">{loc.city}</span>
                  </span>
                  <span className="col-span-2 text-right font-semibold text-slate-600">
                    {loc.pct}%
                  </span>
                  <div className="col-span-5 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#1865F2]"
                      style={{ width: `${loc.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Audience Activity */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
          <div>
            <h3 className="text-[13.5px] font-bold text-[#0B132B]">Audience Activity</h3>
            <p className="text-[10.5px] text-slate-400">Recent actions from your audience.</p>
          </div>

          {recentActivity.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">
              Recent buyer interactions will appear here.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentActivity.map((act) => (
                <div
                  key={act.id}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${act.iconBg}`}
                    >
                      {act.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-semibold text-[#0B132B] truncate">
                        {act.title}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">{act.sub}</div>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">
                    {act.time}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* New Followers Mini Table */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-[13.5px] font-bold text-[#0B132B]">New Followers</h3>
              <p className="text-[10.5px] text-slate-400">
                People who recently started following you.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSwitchTab("followers")}
              className="text-[11px] font-semibold text-[#1865F2] hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <span>View All</span>
              <ArrowRight size={11} />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[10.5px]">
              <thead className="bg-[#F4F8FF] text-slate-500 font-semibold">
                <tr>
                  <th className="py-1.5 px-2 rounded-l-md">Follower</th>
                  <th className="py-1.5 px-2">Location</th>
                  <th className="py-1.5 px-2">Interested In</th>
                  <th className="py-1.5 px-2 rounded-r-md">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dataset.followersList.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-400">
                      No followers yet.
                    </td>
                  </tr>
                ) : (
                  dataset.followersList.slice(0, 5).map((f) => (
                    <tr key={f.id}>
                      <td className="py-2 px-2">
                        <div className="flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 font-bold text-[9px] flex items-center justify-center shrink-0">
                            {f.initials}
                          </span>
                          <span className="font-semibold text-[#0B132B] truncate max-w-[75px]">
                            {f.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-2 text-slate-500 truncate max-w-[70px]">
                        {f.location}
                      </td>
                      <td className="py-2 px-2 text-slate-600 truncate max-w-[85px]">
                        {f.interestedIn}
                      </td>
                      <td className="py-2 px-2">
                        <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] font-semibold text-[9.5px]">
                          {f.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom Grow Your Reach Banner */}
      <div className="relative rounded-2xl bg-gradient-to-r from-[#EEF4FF] via-[#F4F8FF] to-[#E6F0FF] border border-[#DCE7FF] p-5 sm:px-7 flex flex-col sm:flex-row items-center justify-between gap-4 overflow-hidden">
        <div className="space-y-2.5 z-10">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-white text-[#1865F2] flex items-center justify-center shadow-2xs">
              <BarChart3 size={16} />
            </span>
            <div>
              <h3 className="text-[18px] font-bold text-[#0B132B] leading-tight">
                Grow <span className="text-[#1865F2]">Your Reach</span>
              </h3>
              <p className="text-[11px] text-slate-500">
                Get more followers, profile visits and qualified property leads.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => router.push(`${scopePrefix}/upgrade-plane`)}
            className="h-9 px-4 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <span>Boost Your Profile</span>
            <ArrowRight size={13} />
          </button>
        </div>

        <div className="relative w-full sm:w-80 h-24 rounded-xl overflow-hidden border border-white shadow-sm shrink-0">
          <Image
            src="/images/properties/ambr-aspire-figma.jpg"
            alt="Boost Reach Showcase"
            fill
            className="object-cover"
          />
        </div>
      </div>
    </div>
  );
}
