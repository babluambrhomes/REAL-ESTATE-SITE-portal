"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { PageLoader } from "@/components/ui/PageLoader";
import { usePermissions } from "@/helpers/usePermissions";
import { getScopeHomePath } from "@/helpers/accessControl";

export default function PortalHomeRedirectPage() {
  const router = useRouter();
  const { userScope, isReady } = usePermissions();

  useEffect(() => {
    if (!isReady) return;
    router.replace(getScopeHomePath(userScope));
  }, [isReady, userScope, router]);

  return <PageLoader label="Redirecting to your workspace..." />;
}
