"use client";

import { usePathname, useRouter } from "next/navigation";
import { PortalProperties } from "@/components/properties/PortalProperties";
import { getPortalRoutePrefix } from "./portalRoutePrefix";

export function PropertiesPageViewContent({
  initialNavTab,
}: {
  initialNavTab?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const prefix = getPortalRoutePrefix(pathname);

  return (
    <PortalProperties
      initialNavTab={initialNavTab}
      onPostProperty={() => router.push(`${prefix}/property/add-new`)}
      onViewHealthScore={(name) =>
        router.push(`${prefix}/property/health-score/${encodeURIComponent(name || "property")}`)
      }
      onViewDiagnosis={(name) =>
        router.push(
          `${prefix}/property/performance-diagnosis/${encodeURIComponent(name || "property")}`
        )
      }
      onSelectLead={(leadId) => router.push(`${prefix}/crm/${leadId}`)}
    />
  );
}

export default function PropertiesPageView() {
  return <PropertiesPageViewContent />;
}
