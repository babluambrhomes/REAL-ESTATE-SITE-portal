"use client";

import { useQuery } from "@tanstack/react-query";
import { Building2, Calendar, CheckCircle2, Loader2, Phone } from "lucide-react";
import { usePermissions } from "@/helpers/usePermissions";
import { crmApi } from "@/modules/crm/crm.api";
import { useDashboardSummary } from "@/modules/dashboard/dashboard.hooks";
import { isPropertyLive } from "@/modules/property/property.helpers";
import { useMyProperties } from "@/modules/property/property.hooks";
import { useAppSelector } from "@/store/hooks";

export default function AnalyticsPage() {
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const workspaceId = useAppSelector((s) => s.workspace.selectedWorkspaceId);
  const { can } = usePermissions();

  const { data: summary, isLoading: summaryLoading } = useDashboardSummary();
  const { data: myProperties = [], isLoading: propsLoading } = useMyProperties();

  const canReadLeads = can("lead.read");
  const canReadVisits = can("siteVisit.read");

  const { data: crmStats, isLoading: statsLoading } = useQuery({
    queryKey: ["analytics", "crm-stats", workspaceId ?? "individual", canReadLeads, canReadVisits],
    enabled: isAuthenticated && (canReadLeads || canReadVisits),
    queryFn: async () => {
      const [enqRes, visitRes] = await Promise.allSettled([
        canReadLeads ? crmApi.getEnquiryStats() : Promise.resolve(null),
        canReadVisits ? crmApi.getSellerSiteVisitStats() : Promise.resolve(null),
      ]);
      const enq = enqRes.status === "fulfilled" && enqRes.value?.data ? enqRes.value.data : {};
      const visits = visitRes.status === "fulfilled" && visitRes.value?.data ? visitRes.value.data : {};
      return { enq, visits };
    },
  });

  const isLoading = summaryLoading || propsLoading || statsLoading;

  const listingCounts = summary?.listings ?? summary?.properties;
  const totalProperties = listingCounts?.total ?? myProperties.length;
  const activeProperties =
    listingCounts?.active ?? myProperties.filter((p) => isPropertyLive(p)).length;

  const enq = crmStats?.enq ?? {};
  const visits = crmStats?.visits ?? {};

  const totalEnquiries = summary?.leads?.total ?? enq.total ?? 0;
  const siteVisitsCount =
    visits.total ??
    visits.TOTAL ??
    ((visits.requested ?? 0) + (visits.confirmed ?? 0) + (visits.completed ?? 0));
  const convertedLeads = enq.won ?? enq.WON ?? enq.converted ?? enq.CONVERTED ?? 0;
  const contactedLeads = enq.contacted ?? enq.CONTACTED ?? 0;

  const pctOf = (part: number, whole: number) =>
    whole > 0 ? Math.min(100, Math.round((part / whole) * 1000) / 10) : 0;

  const statCards = [
    {
      label: "Total Properties Listed",
      val: totalProperties,
      sub: `${activeProperties} currently active`,
      icon: Building2,
      color: "text-[#1865F2]",
    },
    {
      label: "Total Buyer Enquiries",
      val: totalEnquiries,
      sub: `${summary?.leads?.newCount ?? enq.new ?? enq.NEW ?? 0} awaiting response`,
      icon: Phone,
      color: "text-emerald-600",
    },
    {
      label: "Scheduled Site Visits",
      val: siteVisitsCount,
      sub: `${visits.completed ?? visits.COMPLETED ?? 0} completed`,
      icon: Calendar,
      color: "text-purple-600",
    },
    {
      label: "Converted Deals",
      val: convertedLeads,
      sub: `${pctOf(convertedLeads, totalEnquiries)}% lead conversion`,
      icon: CheckCircle2,
      color: "text-amber-600",
    },
  ];

  const funnelSteps = [
    {
      step: "Published Active Listings",
      count: activeProperties,
      pct: pctOf(activeProperties, totalProperties),
    },
    {
      step: "Buyer Enquiries Received",
      count: totalEnquiries,
      pct: totalEnquiries > 0 ? 100 : 0,
    },
    {
      step: "Leads Contacted / Followed Up",
      count: contactedLeads,
      pct: pctOf(contactedLeads, totalEnquiries),
    },
    {
      step: "Site Visits Scheduled",
      count: siteVisitsCount,
      pct: pctOf(siteVisitsCount, totalEnquiries),
    },
    {
      step: "Deals Converted",
      count: convertedLeads,
      pct: pctOf(convertedLeads, totalEnquiries),
    },
  ];

  return (
    <div className="space-y-6 font-jakarta">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[22px] font-bold text-[#0B132B]">
            Performance &amp; Conversion Analytics
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Live breakdown of your listings, buyer enquiries, site visits, and deal conversions
          </p>
        </div>
        {isLoading && <Loader2 size={18} className="animate-spin text-[#1865F2]" />}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="p-4 rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">{stat.label}</span>
                <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-600">
                  <Icon size={16} />
                </div>
              </div>
              <div className={`text-2xl font-black ${stat.color} mt-2`}>
                {stat.val}
              </div>
              <span className="inline-block text-xs font-semibold text-slate-500 mt-1">
                {stat.sub}
              </span>
            </div>
          );
        })}
      </div>

      <div className="p-5 rounded-2xl border border-slate-200/80 bg-white shadow-2xs space-y-3">
        <h3 className="text-base font-bold text-[#0B132B]">Lead Conversion Funnel</h3>
        <div className="space-y-2.5">
          {funnelSteps.map((fn, idx) => (
            <div
              key={fn.step}
              className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-[#1865F2] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <span className="text-xs font-semibold text-slate-800">{fn.step}</span>
              </div>
              <div className="text-right">
                <strong className="text-xs font-bold text-[#0B132B]">{fn.count}</strong>
                <span className="text-[11px] text-slate-400 block">{fn.pct}% rate</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
