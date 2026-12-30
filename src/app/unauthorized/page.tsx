"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Home,
  LogOut,
  Mail,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateUser } from "@/store/auth.slice";
import { hydrateWorkspaces } from "@/store/workspace.slice";
import { authApi } from "@/modules/auth/auth.api";
import {
  extractUserFromProfileResponse,
  userApi,
  userInvitationsApi,
  type PendingWorkspaceInvitation,
} from "@/modules/account/user.api";
import { logoutPortalSession } from "@/modules/auth/auth.mutations";
import { getApiErrorMessage } from "@/helpers";
import { usePermissions } from "@/helpers/usePermissions";
import {
  getLastAllowedPortalPath,
  getLastPortalHomePath,
  getScopeHomePath,
  resolveUserScope,
} from "@/helpers/accessControl";

const MAIN_SITE_URL =
  process.env.NEXT_PUBLIC_MAIN_SITE_URL?.replace(/\/$/, "") ||
  "http://localhost:3000";

export default function UnauthorizedPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const accessToken = useAppSelector((state) => state.auth.accessToken);
  const user = useAppSelector((state) => state.auth.user);
  const workspaces = useAppSelector((state) => state.workspace.workspaces);
  const { userScope, canPath, isReady } = usePermissions();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [orgInvitations, setOrgInvitations] = useState<PendingWorkspaceInvitation[]>([]);
  const [platformInvitations, setPlatformInvitations] = useState<PendingWorkspaceInvitation[]>([]);
  const [inviteToken, setInviteToken] = useState("");
  const [inviteScope, setInviteScope] = useState<"organization" | "platform">("organization");
  const [acceptingInvite, setAcceptingInvite] = useState(false);

  const accountLabel = user?.email || user?.phone || null;
  const noWorkspaceAssigned =
    isAuthenticated && isReady && !userScope && workspaces.length === 0;

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    Promise.allSettled([
      userInvitationsApi.listMyOrganizationInvitations(),
      userInvitationsApi.listMyPlatformInvitations(),
    ]).then(([orgRes, platRes]) => {
      if (!active) return;
      if (orgRes.status === "fulfilled" && Array.isArray(orgRes.value?.data)) {
        setOrgInvitations(orgRes.value.data);
      }
      if (platRes.status === "fulfilled" && Array.isArray(platRes.value?.data)) {
        setPlatformInvitations(platRes.value.data);
        if (platRes.value.data.length > 0 && !(orgRes.status === "fulfilled" && orgRes.value?.data?.length)) {
          setInviteScope("platform");
        }
      }
    });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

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

  const handleRefreshWorkspace = async (): Promise<boolean> => {
    if (!isAuthenticated || isRefreshing) return false;

    try {
      setIsRefreshing(true);
      const [profileRes, workspacesRes] = await Promise.all([
        userApi.getProfile(),
        authApi.getWorkspaces(),
      ]);

      const nextUser = extractUserFromProfileResponse(profileRes);
      if (nextUser) {
        dispatch(updateUser(nextUser));
      }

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
      const nextScope = resolveUserScope(targetWorkspace, nextUser ?? user);
      const nextHome = getScopeHomePath(nextScope);

      if (nextHome !== "/unauthorized") {
        toast.success("Workspace loaded successfully.");
        router.replace(nextHome);
        return true;
      }

      toast.error(
        "No workspace found yet. Please complete Seller onboarding or accept an invitation."
      );
      return false;
    } catch {
      toast.error("Failed to refresh workspace. Please try again.");
      return false;
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleAcceptInviteToken = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedToken = inviteToken.trim();
    if (cleanedToken.length < 16) {
      toast.error("Please paste a valid invitation token.");
      return;
    }
    setAcceptingInvite(true);
    try {
      if (inviteScope === "platform") {
        await userInvitationsApi.acceptPlatformInvitation(cleanedToken);
      } else {
        await userInvitationsApi.acceptOrganizationInvitation(cleanedToken);
      }
      toast.success("Invitation accepted! Loading your workspace...");
      setInviteToken("");
      await handleRefreshWorkspace();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not accept invitation."));
    } finally {
      setAcceptingInvite(false);
    }
  };

  const handleLogout = () => {
    logoutPortalSession(dispatch, accessToken);
    toast.success("Logged out successfully");
    router.replace("/login");
  };

  const pendingCount = orgInvitations.length + platformInvitations.length;

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F4F7FB] px-4 py-10 font-jakarta antialiased">
      <div className="compound-small-card w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#FFF3E6] text-[#D97706]">
          <ShieldAlert size={30} />
        </div>

        <span className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
          {noWorkspaceAssigned ? "Workspace Required" : "403 • Unauthorized"}
        </span>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#0B132B]">
          {noWorkspaceAssigned ? "No Portal Workspace Found" : "Access Denied"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          {noWorkspaceAssigned
            ? "Your account is signed in, but no Seller, Organization, or Operations workspace is assigned yet. Complete Seller onboarding or accept an invitation below."
            : "You don't have permission to view this page with your current workspace or account."}
        </p>

        {accountLabel && (
          <div className="mt-3 inline-flex max-w-full items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
            Signed in as:&nbsp;
            <span className="truncate font-semibold text-slate-900">
              {accountLabel}
            </span>
          </div>
        )}

        {isAuthenticated && (pendingCount > 0 || noWorkspaceAssigned) && (
          <div className="mt-5 rounded-xl border border-blue-100 bg-[#F4F8FF] p-4 text-left space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B132B]">
                <Mail size={14} className="text-[#1865F2]" />
                Workspace Invitations
              </span>
              {pendingCount > 0 && (
                <span className="rounded-full bg-[#1865F2] px-2 py-0.5 text-[10px] font-bold text-white">
                  {pendingCount} Pending
                </span>
              )}
            </div>

            {orgInvitations.map((inv) => (
              <div
                key={inv.id}
                className="rounded-lg border border-blue-200/70 bg-white px-3 py-2 text-[11px] text-slate-600"
              >
                <div className="font-semibold text-[#0B132B]">
                  {inv.organization?.name || "Organization Invite"}
                </div>
                <div>
                  Role: {inv.role?.roleName || inv.role?.name || "Member"}
                </div>
              </div>
            ))}

            {platformInvitations.map((inv) => (
              <div
                key={inv.id}
                className="rounded-lg border border-blue-200/70 bg-white px-3 py-2 text-[11px] text-slate-600"
              >
                <div className="font-semibold text-[#0B132B]">
                  Roofin Operations Invite
                </div>
                <div>Email: {inv.email}</div>
              </div>
            ))}

            <form onSubmit={handleAcceptInviteToken} className="space-y-2 pt-1">
              <div className="flex gap-1.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setInviteScope("organization")}
                  className={`flex-1 rounded-lg border py-1.5 cursor-pointer ${
                    inviteScope === "organization"
                      ? "border-[#1865F2] bg-white text-[#1865F2]"
                      : "border-transparent text-slate-500"
                  }`}
                >
                  Organization
                </button>
                <button
                  type="button"
                  onClick={() => setInviteScope("platform")}
                  className={`flex-1 rounded-lg border py-1.5 cursor-pointer ${
                    inviteScope === "platform"
                      ? "border-[#1865F2] bg-white text-[#1865F2]"
                      : "border-transparent text-slate-500"
                  }`}
                >
                  Operations
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={inviteToken}
                  onChange={(e) => setInviteToken(e.target.value)}
                  placeholder="Paste invite token..."
                  className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-[#0B132B] focus:border-[#1865F2] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={acceptingInvite}
                  className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#1865F2] px-3 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
                >
                  <CheckCircle2 size={13} />
                  {acceptingInvite ? "..." : "Accept"}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3">
          {noWorkspaceAssigned ? (
            <>
              <button
                type="button"
                onClick={handleRefreshWorkspace}
                disabled={isRefreshing}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1865F2] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw
                  size={16}
                  className={isRefreshing ? "animate-spin" : ""}
                />
                {isRefreshing ? "Checking Workspace..." : "Refresh Workspace"}
              </button>

              <a
                href={`${MAIN_SITE_URL}/become-a-seller`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#1865F2]/30 bg-blue-50/50 px-4 py-2.5 text-sm font-semibold text-[#1865F2] transition-colors hover:bg-blue-50"
              >
                <ExternalLink size={16} />
                Complete Seller Onboarding
              </a>
            </>
          ) : (
            <button
              type="button"
              onClick={handleGoHome}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1865F2] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-700"
            >
              <Home size={16} />
              Go to Home
            </button>
          )}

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
