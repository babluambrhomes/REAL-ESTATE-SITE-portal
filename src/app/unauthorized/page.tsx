"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, Home, LogOut, ShieldAlert } from "lucide-react";
import toast from "react-hot-toast";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { clearAuth } from "@/store/slice/authSlice";
import { resetWorkspace } from "@/store/slice/workspaceSlice";
import { usePermissions } from "@/lib/auth/usePermissions";
import {
  clearPortalNavigationHistory,
  getLastAllowedPortalPath,
  getLastPortalHomePath,
  getScopeHomePath,
} from "@/lib/auth/access-control";

export default function UnauthorizedPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const { userScope, canPath, isReady } = usePermissions();

  const resolveHomePath = (): string | null => {
    const scopeHome = getScopeHomePath(userScope);
    if (scopeHome !== "/unauthorized") {
      return scopeHome;
    }

    const lastHome = getLastPortalHomePath();
    if (lastHome && lastHome !== "/" && lastHome !== "/unauthorized") {
      if (!isReady || canPath(lastHome)) {
        return lastHome;
      }
    }

    return null;
  };

  const handleGoHome = () => {
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    const homePath = resolveHomePath();
    if (homePath) {
      router.push(homePath);
      return;
    }

    if (!isReady) {
      router.push("/");
      return;
    }

    toast.error("No active workspace assigned to your account.");
  };

  const handleGoBack = () => {
    const lastAllowed = getLastAllowedPortalPath();
    if (lastAllowed) {
      const lastPathname = lastAllowed.split("?")[0] || "/";
      if (
        lastPathname !== "/unauthorized" &&
        lastPathname !== "/" &&
        (!isReady || canPath(lastPathname))
      ) {
        router.replace(lastAllowed);
        return;
      }
    }

    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }

    handleGoHome();
  };

  const handleLogout = () => {
    clearPortalNavigationHistory();
    dispatch(clearAuth());
    dispatch(resetWorkspace());
    toast.success("Logged out successfully");
    router.replace("/login");
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F4F7FB] px-4 py-10 font-jakarta antialiased">
      <div className="compound-small-card w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#FFF3E6] text-[#D97706]">
          <ShieldAlert size={30} />
        </div>

        <span className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
          403 • Unauthorized
        </span>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#0B132B]">
          Access Denied
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          You don&apos;t have permission to view this page with your current
          workspace or account.
        </p>

        <div className="mt-7 flex flex-col gap-3">
          <button
            type="button"
            onClick={handleGoHome}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1865F2] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-700"
          >
            <Home size={16} />
            Go to Home
          </button>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleGoBack}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <ArrowLeft size={16} />
              Go Back
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50/50 px-4 py-2.5 text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-50"
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
