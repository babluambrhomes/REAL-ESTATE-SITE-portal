"use client";

import { useRouter } from "next/navigation";
import { PortalPostProperty } from "@/components/post-property/PortalPostProperty";

export default function OrganizationAddPropertyPage() {
  const router = useRouter();

  return (
    <PortalPostProperty
      onCancel={() => router.push("/organization")}
      onComplete={() => router.push("/organization/property")}
    />
  );
}
