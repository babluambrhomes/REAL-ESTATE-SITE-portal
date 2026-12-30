"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, ShieldAlert } from "lucide-react";
import toast from "react-hot-toast";
import { PageLoader } from "@/components/ui/PageLoader";
import { getApiErrorMessage } from "@/helpers";
import { getScopeHomePath, resolveUserScope } from "@/helpers/accessControl";
import { authApi } from "@/modules/auth/auth.api";
import {
  extractUserFromProfileResponse,
  userApi,
  userInvitationsApi,
} from "@/modules/account/user.api";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateUser } from "@/store/auth.slice";
import { hydrateWorkspaces } from "@/store/workspace.slice";

function AcceptInvitationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const currentUser = useAppSelector((s) => s.auth.user);

  const token = (searchParams.get("token") || "").trim();
  const inviteType =
    searchParams.get("type")?.toLowerCase() === "platform"
      ? "platform"
      : "organization";

  const [status, setStatus] = useState<"idle" | "processing" | "done" | "error">(
    "idle"
  );
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!token || !isAuthenticated) return;
    let active = true;

    const runAccept = async () => {
      setStatus("processing");
      try {
        if (inviteType === "platform") {
          await userInvitationsApi.acceptPlatformInvitation(token);
        } else {
          await userInvitationsApi.acceptOrganizationInvitation(token);
        }

        const [profileRes, workspacesRes] = await Promise.all([
          userApi.getProfile(),
          authApi.getWorkspaces(),
        ]);

        const nextUser = extractUserFromProfileResponse(profileRes);
        if (nextUser) dispatch(updateUser(nextUser));

        const nextWorkspaces = workspacesRes.data.workspaces ?? [];
        const nextActiveId = workspacesRes.data.activeWorkspaceId ?? null;
        dispatch(
          hydrateWorkspaces({
            workspaces: nextWorkspaces,
            activeWorkspaceId: nextActiveId,
          })
        );

        const targetWorkspace =
          nextWorkspaces.find((w) => w.id === nextActiveId) ??
          nextWorkspaces[0] ??
          null;
        const scope = resolveUserScope(targetWorkspace, nextUser ?? currentUser);
        const homePath = getScopeHomePath(scope);

        if (!active) return;
        setStatus("done");
        toast.success("Invitation accepted!");
        router.replace(homePath === "/unauthorized" ? "/" : homePath);
      } catch (err) {
        if (!active) return;
        setStatus("error");
        setErrorMessage(
          getApiErrorMessage(err, "Could not accept invitation. Please verify the token.")
        );
      }
    };

    void runAccept();
    return () => {
      active = false;
    };
  }, [token, inviteType, isAuthenticated, currentUser, dispatch, router]);

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F4F7FB] px-4 py-10 font-jakarta antialiased">
      <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-xs space-y-4">
        {!token ? (
          <>
            <ShieldAlert size={36} className="mx-auto text-amber-600" />
            <h1 className="text-xl font-bold text-[#0B132B]">Missing Invitation Token</h1>
            <p className="text-sm text-slate-500">
              Open the complete invitation link or paste your token on the workspace screen.
            </p>
            <Link
              href="/unauthorized"
              className="inline-flex items-center justify-center rounded-xl bg-[#1865F2] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Go to Workspace Setup
            </Link>
          </>
        ) : !isAuthenticated ? (
          <>
            <CheckCircle2 size={36} className="mx-auto text-[#1865F2]" />
            <h1 className="text-xl font-bold text-[#0B132B]">Sign in to Accept Invitation</h1>
            <p className="text-sm text-slate-500">
              Please login with the invited email account first, then return to accept.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-xl bg-[#1865F2] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Login to Continue
            </Link>
          </>
        ) : status === "error" ? (
          <>
            <ShieldAlert size={36} className="mx-auto text-rose-600" />
            <h1 className="text-xl font-bold text-[#0B132B]">Could Not Accept Invitation</h1>
            <p className="text-sm text-rose-600">{errorMessage}</p>
            <Link
              href="/unauthorized"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-[#0B132B] hover:bg-slate-50"
            >
              Back to Workspace Check
            </Link>
          </>
        ) : (
          <>
            <Loader2 size={36} className="mx-auto animate-spin text-[#1865F2]" />
            <h1 className="text-xl font-bold text-[#0B132B]">Accepting Invitation...</h1>
            <p className="text-sm text-slate-500">
              Activating your workspace access and loading dashboard.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export default function AcceptInvitationPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading invitation..." />}>
      <AcceptInvitationContent />
    </Suspense>
  );
}
