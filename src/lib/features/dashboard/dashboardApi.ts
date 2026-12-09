import type { UserScope } from "@/lib/auth/access-control";
import { apiClient } from "@/lib/axios";
import type { DashboardResponse } from "@/types";

export const dashboardApi = {
  getSummary: (scope?: UserScope | null, organizationId?: string | null) => {
    const path =
      scope === "ORGANIZATION" && organizationId
        ? `/organizations/${encodeURIComponent(organizationId)}/dashboard/summary`
        : scope === "OPERATIONS"
          ? "/platform/dashboard/summary"
          : "/individual/dashboard/summary";

    return apiClient.get<DashboardResponse>(path).then((res) => res.data);
  },
};
