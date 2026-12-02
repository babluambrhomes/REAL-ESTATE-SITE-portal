"use client";

import { usePathname, useRouter } from "next/navigation";
import { PortalLeadDetail } from "@/components/crm/PortalLeadDetail";
import { getPortalRoutePrefix } from "./portalRoutePrefix";

export default function LeadDetailPageView() {
  const router = useRouter();
  const pathname = usePathname();
  const prefix = getPortalRoutePrefix(pathname);

  return <PortalLeadDetail onBack={() => router.push(`${prefix}/crm`)} />;
}
