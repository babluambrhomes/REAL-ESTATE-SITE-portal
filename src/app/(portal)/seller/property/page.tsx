"use client";

import { useRouter } from "next/navigation";
import { PortalProperties } from "@/components/properties/PortalProperties";

export default function SellerPropertiesPage() {
  const router = useRouter();

  return (
    <PortalProperties
      onPostProperty={(editId) =>
        router.push(
          editId
            ? `/seller/property/add-new?edit=${encodeURIComponent(editId)}`
            : "/seller/property/add-new"
        )
      }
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
