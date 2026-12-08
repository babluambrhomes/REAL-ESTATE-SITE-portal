"use client";

import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { PortalStats } from "@/components/dashboard/PortalStats";
import { PortalCharts } from "@/components/dashboard/PortalCharts";
import { PortalWidgets } from "@/components/dashboard/PortalWidgets";
import { DashboardVerificationCard } from "@/components/dashboard/DashboardVerificationCard";
import { useDashboardSummary } from "@/lib/features/dashboard/useDashboardSummary";
import { usePermissions } from "@/lib/auth/usePermissions";
import { crmApi } from "@/lib/features/crm/crmApi";
import { useAppSelector } from "@/store/hooks";

export default function OrganizationDashboardPage() {
  const router = useRouter();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const { can } = usePermissions();
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useDashboardSummary();

  const { data: visitStats } = useQuery({
    queryKey: ["dashboard", "site-visit-stats", "org"],
    enabled: isAuthenticated && can("siteVisit.read"),
    queryFn: async () => {
      const res = await crmApi.getSellerSiteVisitStats();
      return res?.data ?? {};
    },
  });

  const totalSiteVisits =
    visitStats?.total ??
    visitStats?.TOTAL ??
    ((visitStats?.requested ?? 0) +
      (visitStats?.confirmed ?? 0) +
      (visitStats?.completed ?? 0));

  return (
    <>
      <PortalStats
        activeProperties={data?.properties.active}
        totalProperties={data?.properties.total}
        followers={data?.followers.total}
        newLeads={data?.leads.newCount}
        siteVisits={totalSiteVisits}
        isLoading={isLoading}
      />
      <PortalCharts
        totalLeads={data?.leads.total}
        newLeads={data?.leads.newCount}
      />
      <DashboardVerificationCard
        data={data}
        isLoading={isLoading}
        isError={isError}
        errorMessage={error?.message}
        onRetry={() => refetch()}
      />
      <PortalWidgets
        onPostProperty={() => router.push("/organization/property/add-new")}
        onSelectView={(view) => {
          const routes: Record<string, string> = {
            "my-projects": "/organization/projects",
            "crm-leads": "/organization/crm",
            "boost-property": "/organization/upgrade-plane",
            analytics: "/organization/analytics",
          };
          router.push(routes[view] || "/organization");
        }}
      />
    </>
  );
}
