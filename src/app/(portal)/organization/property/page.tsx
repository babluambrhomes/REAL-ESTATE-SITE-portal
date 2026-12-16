"use client";

import { Suspense } from "react";
import { useRouter } from "next/navigation";
import { PortalProperties } from "@/components/properties/PortalProperties";
import { PageLoader } from "@/components/ui/PageLoader";

function OrganizationPropertiesContent() {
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

export default function OrganizationPropertiesPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading properties..." />}>
      <OrganizationPropertiesContent />
    </Suspense>
  );
}
