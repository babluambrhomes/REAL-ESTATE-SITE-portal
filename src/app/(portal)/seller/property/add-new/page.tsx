"use client";

import { useRouter } from "next/navigation";
import { PortalPostProperty } from "@/components/post-property/PortalPostProperty";

export default function SellerAddPropertyPage() {
  const router = useRouter();

  return (
    <PortalPostProperty
      onCancel={() => router.push("/seller")}
      onComplete={() => router.push("/seller/property")}
    />
  );
}
