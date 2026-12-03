"use client";

import { useRouter } from "next/navigation";
import { PortalProperties } from "@/components/properties/PortalProperties";

export default function OrganizationPropertiesPage() {
  const router = useRouter();

  return (
    <PortalProperties
      onPostProperty={(editId) =>
        router.push(
          editId
            ? `/organization/property/add-new?edit=${encodeURIComponent(editId)}`
            : "/organization/property/add-new"
        )
      }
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
