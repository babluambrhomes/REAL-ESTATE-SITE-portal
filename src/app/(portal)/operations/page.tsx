"use client";

import { useRouter } from "next/navigation";
import { PortalCharts } from "@/modules/dashboard/PortalCharts";
import {
  DashboardVerificationCard,
  PortalStats,
  PortalWidgets,
} from "@/modules/dashboard/PortalWidgets";
import { useDashboardSummary } from "@/modules/dashboard/dashboard.hooks";

export default function OperationsDashboardPage() {
  const router = useRouter();
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useDashboardSummary();

  return (
    <>
      <PortalStats
        activeProperties={data?.properties.active}
        totalProperties={data?.properties.total}
        followers={data?.followers.total}
        newLeads={data?.leads.newCount}
        siteVisits={0}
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
        onPostProperty={() => router.push("/operations")}
        onSelectView={() => router.push("/operations")}
      />
    </>
  );
}
