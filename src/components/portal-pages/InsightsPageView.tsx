"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Award, Sparkles, TrendingUp, Loader2 } from "lucide-react";
import { useMyProperties } from "@/lib/features/property/useProperties";
import { formatPriceInr, isPropertyLive } from "@/lib/features/property/propertyAdapter";
import { crmApi } from "@/lib/features/crm/crmApi";
import { usePermissions } from "@/lib/auth/usePermissions";
import { useAppSelector } from "@/store/hooks";

export default function PortalInsightsView() {
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const workspaceId = useAppSelector((s) => s.workspace.selectedWorkspaceId);
  const { can } = usePermissions();

  const { data: properties = [], isLoading: propsLoading } = useMyProperties();
  const { data: enqStats } = useQuery({
    queryKey: ["insights", "enquiry-stats", workspaceId ?? "individual"],
    enabled: isAuthenticated && can("lead.read"),
    queryFn: async () => {
      const res = await crmApi.getEnquiryStats();
      return res?.data ?? {};
    },
  });

  const insights = useMemo(() => {
    const total = properties.length;
    const active = properties.filter((p) => isPropertyLive(p)).length;

    const priced = properties
      .map((p) => (p.minPrice !== undefined && p.minPrice !== null ? Number(p.minPrice) : NaN))
      .filter((n) => !Number.isNaN(n) && n > 0);
    const avgPrice = priced.length
      ? Math.round(priced.reduce((sum, n) => sum + n, 0) / priced.length)
      : 0;

    let totalScore = 0;
    let missingMediaProperty: string | null = null;
    for (const p of properties) {
      let score = 40;
      const hasMedia = Boolean(
        p.featuredImage ||
          (p.variant?.images?.length ?? 0) > 0 ||
          p.variants?.some((v) => (v.images?.length ?? 0) > 0)
      );
      if (p.title) score += 15;
      if (p.description && p.description.length >= 30) score += 15;
      if (hasMedia) score += 20;
      else if (!missingMediaProperty) missingMediaProperty = p.title;
      if (p.minPrice) score += 10;
      totalScore += score;
    }

    const avgQuality = total > 0 ? Math.round(totalScore / total) : 0;
    const totalEnquiries = enqStats?.total ?? 0;

    return {
      total,
      active,
      avgPriceLabel: avgPrice > 0 ? formatPriceInr(avgPrice) : "Not priced",
      avgQuality,
      totalEnquiries,
      missingMediaProperty,
    };
  }, [properties, enqStats]);

  return (
    <div className="space-y-6 font-jakarta">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[22px] font-bold text-[#0B132B]">
            Portfolio Intelligence & Insights
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Live quality benchmarks and pricing overview calculated from your active listings
          </p>
        </div>
        {propsLoading && <Loader2 size={18} className="animate-spin text-[#1865F2]" />}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="p-5 rounded-2xl border border-slate-200/80 bg-white shadow-2xs space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#1865F2] flex items-center justify-center">
            <TrendingUp size={20} />
          </div>
          <h4 className="text-base font-bold text-[#0B132B]">Portfolio Pricing Average</h4>
          <p className="text-xs text-slate-500 leading-relaxed">
            {insights.total > 0 ? (
              <>
                Across your <strong>{insights.total}</strong> listings (
                <strong>{insights.active}</strong> active), the average starting ticket size is{" "}
                <strong>{insights.avgPriceLabel}</strong> generating{" "}
                <strong>{insights.totalEnquiries}</strong> total enquiries.
              </>
            ) : (
              "Post your first property to benchmark pricing and buyer demand across your inventory."
            )}
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200/80 bg-white shadow-2xs space-y-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Award size={20} />
          </div>
          <h4 className="text-base font-bold text-[#0B132B]">Listing Completeness Score</h4>
          <p className="text-xs text-slate-500 leading-relaxed">
            {insights.total > 0 ? (
              <>
                Your average listing completeness score is{" "}
                <strong>{insights.avgQuality}/100</strong> based on title, description, price, and verified photos.
              </>
            ) : (
              "No listings yet to evaluate completeness."
            )}
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200/80 bg-white shadow-2xs space-y-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Sparkles size={20} />
          </div>
          <h4 className="text-base font-bold text-[#0B132B]">Recommended Action</h4>
          <p className="text-xs text-slate-500 leading-relaxed">
            {insights.missingMediaProperty ? (
              <>
                Add photos to <strong>{insights.missingMediaProperty}</strong> to improve search click-through and buyer enquiry conversions.
              </>
            ) : insights.total > 0 ? (
              "All your current listings include media assets. Keep responding quickly to NEW enquiries in CRM."
            ) : (
              "Complete KYC & profile verification and publish your first listing to start attracting verified buyers."
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
