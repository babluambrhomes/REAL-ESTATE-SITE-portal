"use client";

import { useRouter } from "next/navigation";
import { PortalProperties } from "@/components/properties/PortalProperties";

export default function SellerProjectsPage() {
  const router = useRouter();

  return (
    <PortalProperties
      initialNavTab="my-projects"
      onPostProperty={() => router.push("/seller/property/add-new")}
      onViewHealthScore={(name) =>
        router.push(`/seller/property/health-score/${encodeURIComponent(name || "property")}`)
      }
      onViewDiagnosis={(name) =>
        router.push(
          `/seller/property/performance-diagnosis/${encodeURIComponent(name || "property")}`
        )
      }
      onSelectLead={(leadId) => router.push(`/seller/crm/${leadId}`)}
    />
  );
}
