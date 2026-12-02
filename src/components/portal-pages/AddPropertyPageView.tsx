"use client";

import { usePathname, useRouter } from "next/navigation";
import { PortalPostProperty } from "@/components/post-property/PortalPostProperty";
import { getPortalRoutePrefix } from "./portalRoutePrefix";

export default function AddPropertyPageView() {
  const router = useRouter();
  const pathname = usePathname();
  const prefix = getPortalRoutePrefix(pathname);

  return (
    <PortalPostProperty
      onCancel={() => router.push(prefix || "/")}
      onComplete={() => router.push(`${prefix}/property`)}
    />
  );
}
