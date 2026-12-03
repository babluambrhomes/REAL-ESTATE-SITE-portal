"use client";

import { Suspense } from "react";
import { useRouter } from "next/navigation";
import { PortalPostProperty } from "@/components/post-property/PortalPostProperty";
import { PageLoader } from "@/components/ui/PageLoader";

export default function SellerAddPropertyPage() {
  const router = useRouter();

  return (
    <Suspense fallback={<PageLoader label="Loading property form..." />}>
      <PortalPostProperty
        onCancel={() => router.push("/seller")}
        onComplete={() => router.push("/seller/property")}
      />
    </Suspense>
  );
}
