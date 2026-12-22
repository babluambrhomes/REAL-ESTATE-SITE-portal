"use client";

import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { PortalSidebar } from "@/components/layout/PortalSidebar";
import { PortalHeader } from "@/components/layout/PortalHeader";
import { useAppSelector } from "@/store/hooks";
import { PageLoader } from "@/components/ui/PageLoader";
import { usePermissions } from "@/helpers/usePermissions";
import {
  getScopeHomePath,
  getSectionHomeFromPath,
  saveLastAllowedPortalPath,
} from "@/helpers/accessControl";

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(true);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const router = useRouter();
  const pathname = usePathname();
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const { canPath, isReady, userScope } = usePermissions();

  useEffect(() => {
    if (!mounted) return;
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }
    if (!isReady) return;
    if (!canPath(pathname)) {
      router.replace("/unauthorized");
      return;
    }
    if (pathname !== "/" && pathname !== "/unauthorized") {
      const search = typeof window !== "undefined" ? window.location.search : "";
      const scopeHome = getScopeHomePath(userScope);
      const sectionHome = getSectionHomeFromPath(pathname);
      const homePath =
        scopeHome !== "/unauthorized"
          ? scopeHome
          : sectionHome ?? "/";
      saveLastAllowedPortalPath(`${pathname}${search}`, homePath);
    }
  }, [mounted, isAuthenticated, isReady, canPath, pathname, router, userScope]);

  if (!mounted || !isReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F7FB] text-sm text-slate-500 font-jakarta">
        <PageLoader label="Loading portal..." />
      </div>
    );
  }

  if (!isAuthenticated || !canPath(pathname)) return null;

  return (
    <div className="min-h-screen bg-[#F4F7FB] font-jakarta antialiased flex">
      <Suspense fallback={null}>
        <PortalSidebar
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
        />
      </Suspense>

      <div
        className={`flex-1 min-w-0 overflow-x-clip transition-all duration-300 ease-in-out min-h-screen flex flex-col ${
          collapsed ? "ml-[76px]" : "ml-[240px]"
        }`}
      >
        <div className="sticky top-0 z-30 bg-[#F4F7FB]/90 backdrop-blur-md border-b border-slate-200/70">
          <div className="max-w-[1600px] w-full mx-auto px-4 sm:px-6 lg:px-7 py-3">
            <PortalHeader />
          </div>
        </div>
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-7 max-w-[1600px] w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
