"use client";

import { useQuery } from "@tanstack/react-query";
import { usePermissions } from "@/helpers/usePermissions";
import { useAppSelector } from "@/store/hooks";
import type { DashboardData } from "@/types";
import { dashboardApi } from "./dashboard.api";

export const dashboardSummaryKey = (workspaceId?: string | null) =>
  ["dashboard", "summary", workspaceId ?? "individual"] as const;

export function useDashboardSummary() {
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const selectedWorkspaceId = useAppSelector((state) => state.workspace.selectedWorkspaceId);
  const { isReady, userScope, organizationId } = usePermissions();

  return useQuery<DashboardData, Error>({
    queryKey: dashboardSummaryKey(selectedWorkspaceId),
    enabled:
      isAuthenticated &&
      isReady &&
      Boolean(userScope) &&
      (userScope !== "ORGANIZATION" || Boolean(organizationId)),
    queryFn: async () => {
      const response = await dashboardApi.getSummary(userScope, organizationId);
      if (!response?.success || !response.data) {
        throw new Error(response?.message || "Failed to load dashboard summary");
      }
      return response.data;
    },
  });
}
