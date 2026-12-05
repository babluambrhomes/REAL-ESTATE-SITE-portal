"use client";

import { useState } from "react";
import {
  BarChart3,
  Bell,
  Check,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Mail,
  Megaphone,
  Monitor,
  ShieldCheck,
  Tag,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import { Can } from "@/components/auth/Can";
import { authApi } from "@/lib/features/auth/authApi";
import {
  extractAccountApiError,
  loadAccountPreferences,
  saveAccountPreferences,
} from "../helpers";
import type { NotificationPreferences } from "../types";

interface SecurityTabProps {
  canUpdateProfile: boolean;
  onBack: () => void;
  onFinish: () => void;
}

function getCurrentDeviceLabel(): string {
  if (typeof window === "undefined") return "Current Browser Session";
  const ua = window.navigator.userAgent;
  const os = ua.includes("Windows")
    ? "Windows"
    : ua.includes("Mac")
      ? "macOS"
      : ua.includes("Linux")
        ? "Linux"
        : "Browser";
  const browser = ua.includes("Edg")
    ? "Edge"
    : ua.includes("Chrome")
      ? "Chrome"
      : ua.includes("Firefox")
        ? "Firefox"
        : ua.includes("Safari")
          ? "Safari"
          : "Web";
  return `${os} • ${browser}`;
}

export function SecurityTab({
  canUpdateProfile,
  onBack,
  onFinish,
}: SecurityTabProps) {
  const [initialPrefs] = useState(() => loadAccountPreferences());
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(initialPrefs.twoFactorEnabled);
  const [notifications, setNotifications] = useState<NotificationPreferences>(
    initialPrefs.notifications
  );

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const deviceLabel = getCurrentDeviceLabel();

  const passwordRules = [
    { label: "At least 8 characters", met: newPassword.length >= 8 },
    { label: "One uppercase letter (A-Z)", met: /[A-Z]/.test(newPassword) },
    { label: "One lowercase letter (a-z)", met: /[a-z]/.test(newPassword) },
    { label: "One number (0-9)", met: /\d/.test(newPassword) },
    { label: "One special character (!@#$%)", met: /[^A-Za-z0-9]/.test(newPassword) },
  ];

  const handleUpdatePassword = async () => {
    if (!currentPassword) {
      toast.error("Please enter your current password.");
      return;
    }
    if (passwordRules.some((r) => !r.met)) {
      toast.error("New password does not meet all security requirements.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New password and confirmation do not match.");
      return;
    }

    setUpdatingPassword(true);
    try {
      const res = await authApi.updatePassword({
        currentPassword,
        newPassword,
      });
      toast.success(res?.message || "Password updated successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast.error(extractAccountApiError(err, "Could not update password."));
    } finally {
      setUpdatingPassword(false);
    }
  };

  const toggleTwoFactor = () => {
    const next = !twoFactorEnabled;
    setTwoFactorEnabled(next);
    saveAccountPreferences(next, notifications);
    toast.success(next ? "2FA preference enabled" : "2FA preference disabled");
  };

  const toggleNotification = (key: keyof NotificationPreferences) => {
    const next = { ...notifications, [key]: !notifications[key] };
    setNotifications(next);
    saveAccountPreferences(twoFactorEnabled, next);
  };

  const handleSavePreferences = () => {
    saveAccountPreferences(twoFactorEnabled, notifications);
    toast.success("Security and notification preferences saved!");
    onFinish();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
        <div>
          <h2 className="text-[20px] sm:text-[22px] font-bold text-[#0B132B]">
            6. Account &amp; Security
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your login password, security settings, and communication preferences.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          {/* Change Password */}
          <div className="p-5 rounded-xl border border-slate-200/80 bg-white space-y-4 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <Lock size={15} />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-xs">Change Password</h3>
                <p className="text-[11px] text-slate-500">
                  Keep your account secure with a strong password.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Current Password <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock
                      size={13}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <input
                      type={showCurrent ? "text" : "password"}
                      placeholder="Enter current password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full h-10 pl-8 pr-8 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrent((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showCurrent ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    New Password <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock
                      size={13}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <input
                      type={showNew ? "text" : "password"}
                      placeholder="Enter new password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full h-10 pl-8 pr-8 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showNew ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Confirm New Password <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock
                      size={13}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <input
                      type={showConfirm ? "text" : "password"}
                      placeholder="Confirm new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full h-10 pl-8 pr-8 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showConfirm ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-3">
                <div className="rounded-lg bg-[#0B132B] text-white p-3.5 space-y-2 shadow-xs">
                  <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-slate-100">
                    <ShieldCheck size={13} className="text-[#10B981]" />
                    <span>Password Requirements</span>
                  </div>
                  <div className="space-y-1 text-[10.5px]">
                    {passwordRules.map((rule) => (
                      <div key={rule.label} className="flex items-center gap-1.5">
                        <Check
                          size={11}
                          className={rule.met ? "text-[#10B981]" : "text-slate-500"}
                        />
                        <span className={rule.met ? "text-emerald-300" : "text-slate-300"}>
                          {rule.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <Can anyOf={["account.update", "sellerProfile.update"]}>
                  <button
                    type="button"
                    disabled={updatingPassword}
                    onClick={handleUpdatePassword}
                    className="w-full py-2.5 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {updatingPassword ? "Updating..." : "Update Password"}
                  </button>
                </Can>
              </div>
            </div>
          </div>

          {/* Two-Factor Authentication */}
          <div className="p-5 rounded-xl border border-slate-200/80 bg-white space-y-4 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1865F2] flex items-center justify-center shrink-0">
                <ShieldCheck size={16} />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-xs">Two-Factor Authentication</h3>
                <p className="text-[11px] text-slate-500">
                  Add an extra layer of security to your account.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <div>
                <span className="font-bold text-slate-900 text-xs block">Enable 2FA</span>
                <span className="text-[11px] text-slate-500">
                  Receive a verification code on your mobile number during login.
                </span>
              </div>
              <button
                type="button"
                onClick={toggleTwoFactor}
                aria-label="Toggle 2FA"
                className={`w-11 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors shrink-0 ${
                  twoFactorEnabled ? "bg-[#1865F2]" : "bg-slate-200"
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    twoFactorEnabled ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <div className="rounded-lg bg-[#EFF6FF] border border-[#DBEAFE] p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1865F2]">
                <div className="w-4 h-4 rounded-full bg-[#1865F2] text-white flex items-center justify-center text-[10px] font-black">
                  i
                </div>
                <span>Why enable 2FA?</span>
              </div>
              <ul className="text-xs text-slate-600 pl-6 space-y-1">
                <li>• Protect your account from unauthorized access</li>
                <li>• Keep your property and client data safe</li>
                <li>• Recommended for all property professionals</li>
              </ul>
            </div>
          </div>

          {/* Notification Preferences */}
          <div className="p-5 rounded-xl border border-slate-200/80 bg-white space-y-4 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1865F2] flex items-center justify-center shrink-0">
                <Bell size={16} />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-xs">Notification Preferences</h3>
                <p className="text-[11px] text-slate-500">
                  Choose what updates and alerts you want to receive.
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-1">
              {[
                {
                  key: "leads" as const,
                  label: "Property leads and enquiries",
                  icon: <Mail size={14} className="text-slate-500" />,
                },
                {
                  key: "listings" as const,
                  label: "Updates about your listings",
                  icon: <FileText size={14} className="text-slate-500" />,
                },
                {
                  key: "productUpdates" as const,
                  label: "Product updates and new features",
                  icon: <Megaphone size={14} className="text-slate-500" />,
                },
                {
                  key: "marketing" as const,
                  label: "Marketing tips and industry insights",
                  icon: <BarChart3 size={14} className="text-slate-500" />,
                },
                {
                  key: "promos" as const,
                  label: "Promotional offers and events",
                  icon: <Tag size={14} className="text-slate-500" />,
                },
              ].map((item) => {
                const enabled = notifications[item.key];
                return (
                  <div key={item.key} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      {item.icon}
                      <span className="text-xs font-medium text-slate-800">{item.label}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleNotification(item.key)}
                      aria-label={item.label}
                      className={`w-9 h-5 flex items-center rounded-full p-0.5 cursor-pointer transition-colors shrink-0 ${
                        enabled ? "bg-[#1865F2]" : "bg-slate-200"
                      }`}
                    >
                      <div
                        className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                          enabled ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Session & Delete Account */}
          <div className="p-5 rounded-xl border border-slate-200/80 bg-white space-y-4 shadow-2xs flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1865F2] flex items-center justify-center shrink-0">
                  <Monitor size={16} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-xs">Active Session</h3>
                  <p className="text-[11px] text-slate-500">
                    Your current authenticated device session.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 shrink-0">
                    <Monitor size={15} />
                  </div>
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900 text-xs block truncate">
                      {deviceLabel}
                    </span>
                    <div className="flex items-center gap-1.5 text-[10.5px] text-slate-500">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                      <span className="text-emerald-600 font-semibold">Active Now</span>
                    </div>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-lg bg-[#EFF6FF] text-[#1865F2] text-[11px] font-bold shrink-0">
                  This Device
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                    <Trash2 size={15} />
                  </div>
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900 text-xs block">Delete Account</span>
                    <span className="text-[11px] text-slate-500 block truncate">
                      Contact support to permanently remove your account and listings.
                    </span>
                  </div>
                </div>

                <Can anyOf={["account.delete", "sellerProfile.update"]}>
                  <button
                    type="button"
                    onClick={() =>
                      toast("Please contact Roofin support to confirm permanent account deletion.", {
                        icon: "ℹ️",
                      })
                    }
                    className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    Request Deletion
                  </button>
                </Can>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-1">
        <button
          type="button"
          onClick={onBack}
          className="px-6 py-2.5 rounded-lg bg-[#F1F5F9] hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer w-full sm:w-auto"
        >
          ← Back
        </button>

        {canUpdateProfile && (
          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={handleSavePreferences}
              className="px-6 py-2.5 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer flex-1 sm:flex-none"
            >
              <span>Save &amp; Finish →</span>
            </button>
          </div>
        )}
      </div>

      <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden pt-0.5">
        <div className="w-[100%] h-full bg-[#1865F2] rounded-full" />
      </div>
    </div>
  );
}
