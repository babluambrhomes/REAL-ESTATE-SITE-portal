"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { crmApi, type ApiEnquiry } from "@/lib/features/crm/crmApi";
import { usePermissions } from "@/lib/auth/usePermissions";
import { useAppSelector } from "@/store/hooks";

export default function PortalAudience() {
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const workspaceId = useAppSelector((s) => s.workspace.selectedWorkspaceId);
  const { can } = usePermissions();

  const { data: enquiries = [], isLoading } = useQuery<ApiEnquiry[]>({
    queryKey: ["audience", "enquiries", workspaceId ?? "individual"],
    enabled: isAuthenticated && can("lead.read"),
    queryFn: async () => {
      const res = await crmApi.getEnquiries({ limit: 100 });
      const raw = res?.data;
      if (Array.isArray(raw)) return raw;
      if (raw && Array.isArray(raw.data)) return raw.data;
      return [];
    },
  });

  const analytics = useMemo(() => {
    const total = enquiries.length;
    const cityCounts = new Map<string, number>();
    const typeCounts = new Map<string, number>();
    const statusCounts = {
      new: 0,
      siteVisit: 0,
      converted: 0,
      withPhone: 0,
    };

    const budgetBuckets = [
      { budget: "Under ₹ 50L", min: 0, max: 5_000_000, count: 0, tag: "Affordable" },
      { budget: "₹ 50L - 1.5 Cr", min: 5_000_000, max: 15_000_000, count: 0, tag: "Mid-Segment" },
      { budget: "₹ 1.5 Cr - 3.0 Cr", min: 15_000_000, max: 30_000_000, count: 0, tag: "Premium" },
      { budget: "Above ₹ 3.0 Cr", min: 30_000_000, max: Infinity, count: 0, tag: "Luxury" },
    ];

    for (const item of enquiries) {
      if (item.status === "NEW") statusCounts.new += 1;
      if (["SITE_VISIT", "CONFIRMED", "RESCHEDULED"].includes(item.status)) {
        statusCounts.siteVisit += 1;
      }
      if (["WON", "COMPLETED", "CONVERTED"].includes(item.status)) {
        statusCounts.converted += 1;
      }
      if (item.phone) statusCounts.withPhone += 1;

      const city = item.property?.city?.trim() || "Unspecified";
      cityCounts.set(city, (cityCounts.get(city) ?? 0) + 1);

      const propType = item.property?.propertyType?.trim() || "Other";
      typeCounts.set(propType, (typeCounts.get(propType) ?? 0) + 1);

      const price = item.property?.minPrice ? Number(item.property.minPrice) : NaN;
      if (!Number.isNaN(price) && price > 0) {
        const bucket = budgetBuckets.find((b) => price >= b.min && price < b.max);
        if (bucket) bucket.count += 1;
      }
    }

    const topMarkets = Array.from(cityCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({
        name,
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
      }));

    const budgetTotal = budgetBuckets.reduce((acc, b) => acc + b.count, 0);
    const budgetDist = budgetBuckets.map((b) => ({
      ...b,
      pct: budgetTotal > 0 ? Math.round((b.count / budgetTotal) * 100) : 0,
    }));

    return {
      total,
      cityCount: cityCounts.size,
      topMarkets,
      budgetDist,
      typeCount: typeCounts.size,
      statusCounts,
    };
  }, [enquiries]);

  return (
    <div className="space-y-6 font-jakarta">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-bold text-[#0B132B]">
            Audience &amp; Buyer Demographics
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Live breakdown of active buyers who have enquired about your properties
          </p>
        </div>
        <span className="self-start sm:self-auto px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#EAF2FF] text-[#1865F2] inline-flex items-center gap-2">
          {isLoading && <Loader2 size={13} className="animate-spin" />}
          Total Enquiries: {analytics.total} Buyers
        </span>
      </div>

      {/* Demographic Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Verified Phone Leads",
            val: analytics.total > 0 ? `${Math.round((analytics.statusCounts.withPhone / analytics.total) * 100)}%` : "0%",
            sub: `${analytics.statusCounts.withPhone} of ${analytics.total} with phone`,
            color: "text-[#1865F2]",
          },
          {
            label: "Active Micro-Markets",
            val: String(analytics.cityCount),
            sub: "Distinct cities in enquiries",
            color: "text-emerald-600",
          },
          {
            label: "Site Visit Demand",
            val: String(analytics.statusCounts.siteVisit),
            sub: "Buyers at site visit stage",
            color: "text-amber-600",
          },
          {
            label: "Converted Buyers",
            val: String(analytics.statusCounts.converted),
            sub: "Deals closed from leads",
            color: "text-purple-600",
          },
        ].map((item) => (
          <div key={item.label} className="p-4 rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
            <span className="text-xs text-slate-400 font-medium">{item.label}</span>
            <div className={`text-2xl font-black ${item.color} mt-1.5`}>{item.val}</div>
            <p className="text-[11px] text-slate-500 mt-1">{item.sub}</p>
          </div>
        ))}
      </div>

      {/* Buyer Preference Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="p-5 rounded-2xl border border-slate-200/80 bg-white shadow-2xs space-y-4">
          <h3 className="text-base font-bold text-[#0B132B]">Top Enquiry Cities</h3>
          {analytics.topMarkets.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              No enquiry location data available yet.
            </p>
          ) : (
            <div className="space-y-3">
              {analytics.topMarkets.map((loc) => (
                <div key={loc.name} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-700">{loc.name}</span>
                    <span className="text-slate-500">
                      {loc.count} {loc.count === 1 ? "enquiry" : "enquiries"} ({loc.pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-[#1865F2] rounded-full" style={{ width: `${loc.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 rounded-2xl border border-slate-200/80 bg-white shadow-2xs space-y-4">
          <h3 className="text-base font-bold text-[#0B132B]">Enquired Property Budget Mix</h3>
          <div className="space-y-3">
            {analytics.budgetDist.map((b) => (
              <div key={b.budget} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div>
                  <h4 className="text-xs font-bold text-[#0B132B]">{b.budget}</h4>
                  <span className="text-[11px] text-slate-400">
                    {b.tag} • {b.count} {b.count === 1 ? "lead" : "leads"}
                  </span>
                </div>
                <span className="text-xs font-black text-[#1865F2]">{b.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
