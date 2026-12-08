"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, FileQuestion, Home } from "lucide-react";
import { usePermissions } from "@/lib/auth/usePermissions";
import { useAppSelector } from "@/store/hooks";

export default function NotFound() {
  const router = useRouter();
  const pathname = usePathname();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const { canPath, isReady } = usePermissions();

  const shouldRedirectUnauthorized =
    mounted && isAuthenticated && isReady && Boolean(pathname) && !canPath(pathname);

  useEffect(() => {
    if (shouldRedirectUnauthorized) {
      router.replace("/unauthorized");
    }
  }, [shouldRedirectUnauthorized, router]);

  if (shouldRedirectUnauthorized) {
    return null;
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F4F7FB] px-4 py-10 font-jakarta antialiased">
      <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#EAF2FF] text-[#1865F2]">
          <FileQuestion size={30} />
        </div>

        <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
          404 • Not Found
        </span>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#0B132B]">
          Page Not Found
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          The page you are looking for does not exist or may have been moved.
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#1865F2] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-700"
          >
            <Home size={16} />
            Go to Home
          </Link>
          <Link
            href="/login"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <ArrowLeft size={16} />
            Login
          </Link>
        </div>
      </div>
    </div>
  );
}
