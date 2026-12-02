"use client";

import { Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PortalCrmLeads } from "@/components/crm/PortalCrmLeads";
import { PageLoader } from "@/components/ui/PageLoader";
import { getPortalRoutePrefix } from "./portalRoutePrefix";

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
  const prefix = getPortalRoutePrefix(pathname);
  const tabSlug = searchParams.get("tab") ?? "all";
  const initialTab = TAB_SLUGS[tabSlug] ?? "All Leads";

  return (
    <PortalCrmLeads
      initialTab={initialTab}
      onTabChange={(label) => {
        const slug = LABEL_SLUGS[label] ?? "all";
        router.replace(`${prefix}/crm?tab=${slug}`, { scroll: false });
      }}
      onSelectLead={(leadId) => router.push(`${prefix}/crm/${leadId}`)}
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
