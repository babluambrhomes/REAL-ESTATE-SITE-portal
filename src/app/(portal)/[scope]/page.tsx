"use client";

import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { PortalCharts } from "@/modules/dashboard/PortalCharts";
import {
  DashboardVerificationCard,
  PortalStats,
  PortalWidgets,
} from "@/modules/dashboard/PortalWidgets";
import { getScopedPortalPath } from "@/helpers/accessControl";
import { usePermissions } from "@/helpers/usePermissions";
import { crmApi } from "@/modules/crm/crm.api";
import { useDashboardSummary } from "@/modules/dashboard/dashboard.hooks";
import { useAppSelector } from "@/store/hooks";

export default function PortalDashboardPageView() {
  const router = useRouter();
  const pathname = usePathname();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const { can, userScope } = usePermissions();
  const { data, isLoading, isError, error, refetch } = useDashboardSummary();

  const { data: visitStats } = useQuery({
    queryKey: ["dashboard", "site-visit-stats", userScope ?? "seller"],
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

  const listingCounts = data?.listings ?? data?.properties;

  return (
    <>
      <PortalStats
        activeProperties={listingCounts?.active}
        totalProperties={listingCounts?.total}
        followers={data?.followers?.total}
        newLeads={data?.leads?.newCount}
        siteVisits={totalSiteVisits}
        isLoading={isLoading}
      />
      <PortalCharts
        totalLeads={data?.leads?.total}
        newLeads={data?.leads?.newCount}
      />
      <DashboardVerificationCard
        data={data}
        isLoading={isLoading}
        isError={isError}
        errorMessage={error?.message}
        onRetry={() => refetch()}
      />
      <PortalWidgets
        onPostProperty={() =>
          router.push(getScopedPortalPath(pathname, userScope, "/property/add-new"))
        }
        onSelectView={(view) => {
          const targetMap: Record<string, string> = {
            "my-projects": "/projects",
            "crm-leads": "/crm",
            "boost-property": "/upgrade-plane",
            analytics: "/analytics",
          };
          const suffix = targetMap[view] || "";
          router.push(getScopedPortalPath(pathname, userScope, suffix));
        }}
      />
    </>
  );
}
