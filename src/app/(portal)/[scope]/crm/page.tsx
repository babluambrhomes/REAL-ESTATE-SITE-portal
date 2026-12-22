"use client";

import { Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PortalCrmLeadHistory } from "@/modules/crm/CrmLeadHistoryView";
import { PortalCrmLeads } from "@/modules/crm/CrmLeadsView";
import { PortalCrmPipeline } from "@/modules/crm/CrmPipelineView";
import { PortalCrmResponseTime } from "@/modules/crm/CrmResponseTimeView";
import { PortalCrmSiteVisits } from "@/modules/crm/CrmSiteVisitsView";
import { PortalCrmTasks } from "@/modules/crm/CrmTasksView";
import { PageLoader } from "@/components/ui/PageLoader";
import { getScopedPortalPath } from "@/helpers/accessControl";
import { usePermissions } from "@/helpers/usePermissions";

const TAB_SLUGS: Record<string, string> = {
  all: "All Leads",
  new: "New",
  contacted: "Contacted",
  "site-visit": "Site Visit",
  negotiation: "Negotiation",
  converted: "Converted",
  "not-respond": "Not Respond",
};

const LABEL_SLUGS: Record<string, string> = Object.fromEntries(
  Object.entries(TAB_SLUGS).map(([slug, label]) => [label, slug])
);

function CrmContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { userScope } = usePermissions();

  const crmBaseHref = getScopedPortalPath(pathname, userScope, "/crm");
  const tabSlug = searchParams.get("tab") ?? "all";
  const initialTab = TAB_SLUGS[tabSlug] ?? "All Leads";
  const handleSelectLead = (leadId: string) => router.push(`${crmBaseHref}/${leadId}`);

  if (tabSlug === "site-visits") return <PortalCrmSiteVisits onSelectLead={handleSelectLead} />;
  if (tabSlug === "pipeline") return <PortalCrmPipeline onSelectLead={handleSelectLead} />;
  if (tabSlug === "tasks") return <PortalCrmTasks onSelectLead={handleSelectLead} />;
  if (tabSlug === "lead-history") return <PortalCrmLeadHistory onSelectLead={handleSelectLead} />;
  if (tabSlug === "response-time") return <PortalCrmResponseTime />;

  return (
    <PortalCrmLeads
      initialTab={initialTab}
      onTabChange={(label) => {
        const slug = LABEL_SLUGS[label] ?? "all";
        router.replace(`${crmBaseHref}?tab=${slug}`, { scroll: false });
      }}
      onSelectLead={handleSelectLead}
    />
  );
}

export default function CrmPageView() {
  return (
    <Suspense fallback={<PageLoader label="Loading CRM..." />}>
      <CrmContent />
    </Suspense>
  );
}
