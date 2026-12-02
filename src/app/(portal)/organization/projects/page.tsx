"use client";

import { useRouter } from "next/navigation";
import { PortalProperties } from "@/components/properties/PortalProperties";

export default function OrganizationProjectsPage() {
  const router = useRouter();

  return (
    <PortalProperties
      initialNavTab="my-projects"
      onPostProperty={() => router.push("/organization/property/add-new")}
      onViewHealthScore={(name) =>
        router.push(`/organization/property/health-score/${encodeURIComponent(name || "property")}`)
      }
      onViewDiagnosis={(name) =>
        router.push(
          `/organization/property/performance-diagnosis/${encodeURIComponent(name || "property")}`
        )
      }
      onSelectLead={(leadId) => router.push(`/organization/crm/${leadId}`)}
    />
  );
}
