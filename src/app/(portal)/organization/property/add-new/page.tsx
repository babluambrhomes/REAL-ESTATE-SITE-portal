"use client";

import { Suspense } from "react";
import { useRouter } from "next/navigation";
import { PortalPostProperty } from "@/components/post-property/PortalPostProperty";
import { PageLoader } from "@/components/ui/PageLoader";

export default function OrganizationAddPropertyPage() {
  const router = useRouter();

  return (
    <Suspense fallback={<PageLoader label="Loading property form..." />}>
      <PortalPostProperty
        onCancel={() => router.push("/organization")}
        onComplete={() => router.push("/organization/property")}
      />
    </Suspense>
  );
}
