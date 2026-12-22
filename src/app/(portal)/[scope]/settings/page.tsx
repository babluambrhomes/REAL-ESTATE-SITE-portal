"use client";

import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Bell,
  Calendar,
  Camera,
  ChevronRight,
  Download,
  Edit3,
  History,
  Layers,
  LogOut,
  Mail,
  Megaphone,
  Trash2,
  UserCheck,
  FileText,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateUser } from "@/store/auth.slice";
import { usePermissions } from "@/helpers/usePermissions";
import { logoutPortalSession } from "@/modules/auth/auth.mutations";
import { extractUserFromProfileResponse, userApi } from "@/modules/account/user.api";
import {
  DEFAULT_AVATAR_URL,
  isUnoptimizedAccountImage,
  loadAccountPreferences,
  resolveSafeAccountImage,
  saveAccountPreferences,
  type NotificationPreferences,
} from "@/modules/account/account.helpers";
import toast from "react-hot-toast";

export default function SettingsPageView() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const { user, accessToken } = useAppSelector((s) => s.auth);
  const { can, userScope, workspace } = usePermissions();
  const scopePrefix = userScope === "ORGANIZATION" ? "/organization" : "/seller";

  const [prefsState, setPrefsState] = useState(() => loadAccountPreferences());
  const [rangeDays, setRangeDays] = useState(30);
  const [loginHistoryOpen, setLoginHistoryOpen] = useState(false);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !can("sellerProfile.update")) return;
    const formData = new FormData();
    formData.append("avatar", file);
    try {
      const res = await userApi.updateAvatar(formData);
      const updatedUser = extractUserFromProfileResponse(res);
      if (updatedUser) dispatch(updateUser(updatedUser));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["user", "profile"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
      ]);
      toast.success("Profile photo updated!");
    } catch {
      toast.error("Could not update profile photo.");
    }
  };

  const displayName =
    [user?.person?.firstName, user?.person?.lastName].filter(Boolean).join(" ") ||
    user?.email ||
    "User";
  const avatarSrc = resolveSafeAccountImage(user?.person?.avatarUrl, DEFAULT_AVATAR_URL);
  const roleLabel =
    workspace?.roles?.[0]?.name ||
    (userScope === "ORGANIZATION" ? "Organization Member" : "Property Seller");
  const phoneLabel = (user as { phone?: string } | null)?.phone || user?.email || "—";

  const togglePref = (key: keyof NotificationPreferences) => {
    const nextNotif = {
      ...prefsState.notifications,
      [key]: !prefsState.notifications[key],
    };
    setPrefsState((prev) => ({ ...prev, notifications: nextNotif }));
    saveAccountPreferences(prefsState.twoFactorEnabled, nextNotif);
    toast.success("Notification preference updated.");
  };

  const handleExportSettings = () => {
    const blob = new Blob([JSON.stringify(prefsState, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "roofin-settings-preferences.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 font-jakarta pb-10">
      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-slate-100 px-6 py-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-[#0B132B]">
            Settings &amp; Security
          </h1>
          <p className="text-[12px] text-slate-500 mt-0.5">
            Manage Your Profile, Account Security, Team Access And Preferences.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="relative flex items-center">
            <Calendar size={13} className="absolute left-3 text-slate-500 pointer-events-none" />
            <select
              value={rangeDays}
              onChange={(e) => setRangeDays(Number(e.target.value))}
              className="h-9 pl-8 pr-6 rounded-lg border border-slate-200 bg-white text-[12px] font-medium text-[#0B132B] focus:outline-none cursor-pointer"
            >
              <option value={7}>Last 7 Days</option>
              <option value={30}>Last 30 Days</option>
              <option value={90}>Last 90 Days</option>
            </select>
          </div>
          <button
            type="button"
            onClick={handleExportSettings}
            className="h-9 px-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[12px] font-medium text-[#0B132B] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={13} className="text-slate-500" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* User Summary Bar */}
      <div className="bg-white rounded-2xl border border-slate-100 px-6 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative w-12 h-12 rounded-full overflow-hidden border border-slate-200 shrink-0 bg-slate-100">
            <Image
              src={avatarSrc}
              alt={displayName}
              fill
              unoptimized={isUnoptimizedAccountImage(avatarSrc)}
              className="object-cover"
            />
            {can("sellerProfile.update") && (
              <>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  title="Update avatar"
                  className="absolute bottom-0 right-0 w-4.5 h-4.5 rounded-full bg-[#0B132B] hover:bg-[#1865F2] text-white flex items-center justify-center cursor-pointer"
                >
                  <Camera size={9} />
                </button>
              </>
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[16px] font-bold text-[#0B132B]">{displayName}</h2>
              <span className="px-2.5 py-0.5 rounded-full bg-[#EAF1FF] text-[#1865F2] text-[10.5px] font-semibold">
                {roleLabel}
              </span>
            </div>
            <p className="text-[12px] text-slate-600 mt-0.5">{phoneLabel}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => router.push(`${scopePrefix}/account?tab=personal-info`)}
          className="h-9 px-4 rounded-lg border border-slate-200 hover:bg-slate-50 text-[12px] font-semibold text-[#0B132B] inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <Edit3 size={13} />
          <span>Edit Profile</span>
        </button>
      </div>

      {/* Account & Profile Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-2">
        <div className="flex items-center gap-3.5 pb-3 border-b border-slate-100">
          <span className="w-10 h-10 rounded-full bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
            <UserCheck size={18} />
          </span>
          <div>
            <h3 className="text-[15px] font-bold text-[#0B132B]">
              Account &amp; Profile
            </h3>
            <p className="text-[11px] text-slate-400">
              Manage Your Personal And Professional Information
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {/* Login History */}
          <div className="py-3">
            <button
              type="button"
              onClick={() => setLoginHistoryOpen((prev) => !prev)}
              className="w-full flex items-center justify-between gap-3 cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
                  <History size={16} />
                </span>
                <span className="text-[13px] font-semibold text-[#0B132B]">
                  Login History
                </span>
              </div>
              <span className="text-[11.5px] font-medium text-slate-500 group-hover:text-[#1865F2] inline-flex items-center gap-1.5">
                <span>view recent login</span>
                <ChevronRight
                  size={14}
                  className={`transition-transform ${loginHistoryOpen ? "rotate-90" : ""}`}
                />
              </span>
            </button>
            {loginHistoryOpen && (
              <div className="mt-3 ml-12 p-3 rounded-xl bg-[#F4F8FF] border border-[#E4EDFF] text-[11.5px] text-slate-700 flex items-center justify-between">
                <span>Current Session • Web Browser ({displayName})</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-[10px]">
                  Active Now
                </span>
              </div>
            )}
          </div>

          {/* Plan */}
          <div className="py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
                <Layers size={16} />
              </span>
              <div>
                <div className="text-[13px] font-semibold text-[#0B132B]">Plan</div>
                <div className="text-[11px] text-slate-400">
                  The plan for your current workspace
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => router.push(`${scopePrefix}/upgrade-plane`)}
              className="px-4 h-8 rounded-lg bg-[#EAF1FF] hover:bg-blue-100 text-[#1865F2] text-[11.5px] font-semibold cursor-pointer"
            >
              Manage Plan
            </button>
          </div>

          {/* Sign Out */}
          <div className="py-3">
            <button
              type="button"
              onClick={() => {
                logoutPortalSession(dispatch, accessToken);
                router.push("/login");
              }}
              className="w-full flex items-center justify-between gap-3 cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
                  <LogOut size={16} />
                </span>
                <span className="text-[13px] font-semibold text-[#0B132B] group-hover:text-[#1865F2]">
                  Sign Out
                </span>
              </div>
              <ChevronRight size={14} className="text-slate-500" />
            </button>
          </div>
        </div>
      </div>

      {/* Notification Preferences Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-2">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
          <span className="w-9 h-9 rounded-full bg-slate-50 border border-slate-200 text-slate-600 flex items-center justify-center shrink-0">
            <Bell size={16} />
          </span>
          <div>
            <h3 className="text-[14px] font-bold text-[#0B132B]">
              Notification Preferences
            </h3>
            <p className="text-[11px] text-slate-400">
              Choose what updates and alerts you want to receive.
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {(
            [
              {
                key: "leads" as const,
                label: "Lead & enquiry Alert",
                icon: <Mail size={14} className="text-slate-500" />,
              },
              {
                key: "listings" as const,
                label: "Task & Reminder Alert",
                icon: <FileText size={14} className="text-slate-500" />,
              },
              {
                key: "productUpdates" as const,
                label: "Property & Campaign Updates",
                icon: <Megaphone size={14} className="text-slate-500" />,
              },
            ] as const
          ).map((row) => {
            const enabled = prefsState.notifications[row.key];
            return (
              <div
                key={row.key}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 text-[12px] font-medium text-[#0B132B]">
                  {row.icon}
                  <span>{row.label}</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => togglePref(row.key)}
                  className={`w-10 h-5.5 rounded-full transition-colors p-0.5 cursor-pointer flex items-center ${
                    enabled ? "bg-[#1865F2] justify-end" : "bg-slate-200 justify-start"
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Delete Account Card */}
      <div className="bg-white rounded-2xl border border-slate-100 px-5 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#FFE4E6] text-[#E11D48] flex items-center justify-center shrink-0">
            <Trash2 size={17} />
          </span>
          <div>
            <h3 className="text-[13.5px] font-bold text-[#0B132B]">Delete Account</h3>
            <p className="text-[11px] text-slate-400">
              Permanently delete own Account and all associated data.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            router.push(`${scopePrefix}/account?tab=security`)
          }
          className="h-9 px-4 rounded-lg border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-[#E11D48] text-[11.5px] font-semibold cursor-pointer self-start sm:self-auto"
        >
          Delete My Account
        </button>
      </div>
    </div>
  );
}
