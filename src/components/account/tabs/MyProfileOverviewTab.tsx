"use client";

import Image from "next/image";
import { Briefcase, Camera, ChevronRight, Edit3, MapPin, Users } from "lucide-react";
import {
  DEFAULT_AVATAR_URL,
  isUnoptimizedAccountImage,
  resolveSafeAccountImage,
} from "../helpers";
import type { AccountProfileForm, AccountTabId } from "../types";

interface MyProfileOverviewTabProps {
  form: AccountProfileForm;
  roleLabel: string;
  profilePercentage: number;
  missingItems?: string[];
  recommendedTab?: AccountTabId;
  isSummaryLoading: boolean;
  canUpdateProfile: boolean;
  onSelectTab: (tab: AccountTabId) => void;
  onTriggerAvatarUpload: () => void;
}

const OVERVIEW_SECTIONS: Array<{
  id: AccountTabId;
  title: string;
  desc: string;
  bg: string;
  iconSrc: string;
}> = [
  {
    id: "personal-info",
    title: "Personal Information",
    desc: "Manage your name, contact details, and profile photo.",
    bg: "bg-[#EFF6FF]",
    iconSrc: "/icon/hero/personal-info.png",
  },
  {
    id: "business-info",
    title: "Business Information",
    desc: "Add your agency name, professional type, experience, and operating locations.",
    bg: "bg-[#FFF7ED]",
    iconSrc: "/icon/hero/business-info.png",
  },
  {
    id: "verification",
    title: "Verification",
    desc: "Verify your mobile number, email address, and business KYC documents.",
    bg: "bg-[#ECFDF5]",
    iconSrc: "/icon/hero/verification.png",
  },
  {
    id: "public-profile",
    title: "Public Profile",
    desc: "Preview and manage how your professional profile appears to buyers on Roofin.",
    bg: "bg-[#F3E8FF]",
    iconSrc: "/icon/hero/public-profile.png",
  },
  {
    id: "security",
    title: "Account & Security",
    desc: "Manage your password, login security, and notification preferences.",
    bg: "bg-[#FEE2E2]",
    iconSrc: "/icon/hero/account-security.png",
  },
];

export function MyProfileOverviewTab({
  form,
  roleLabel,
  profilePercentage,
  missingItems = [],
  recommendedTab = "personal-info",
  isSummaryLoading,
  canUpdateProfile,
  onSelectTab,
  onTriggerAvatarUpload,
}: MyProfileOverviewTabProps) {
  const locationText = [form.city, form.stateName].filter(Boolean).join(", ") || "Location not set";
  const avatarSrc = resolveSafeAccountImage(form.avatarUrl, DEFAULT_AVATAR_URL);

  return (
    <div className="space-y-6">
      {/* Profile Summary Card */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-2xs flex flex-col lg:flex-row items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 flex-1 min-w-0 w-full sm:w-auto">
          <div className="relative w-24 h-24 rounded-full shrink-0">
            <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-slate-100 shadow-xs relative bg-slate-100">
              <Image
                src={avatarSrc}
                alt={form.fullName || "User Avatar"}
                fill
                unoptimized={isUnoptimizedAccountImage(avatarSrc)}
                sizes="96px"
                className="object-cover"
              />
            </div>
            {canUpdateProfile && (
              <button
                type="button"
                onClick={onTriggerAvatarUpload}
                className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-[#1865F2] hover:bg-blue-700 text-white flex items-center justify-center border-2 border-white shadow-xs cursor-pointer transition-colors"
                title="Change profile picture"
              >
                <Camera size={13} />
              </button>
            )}
          </div>

          <div className="space-y-1 text-center sm:text-left min-w-0">
            <h2 className="text-[22px] font-bold text-[#0B132B] truncate leading-tight">
              {form.fullName || "Complete your name"}
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              {form.headline ? `${roleLabel} · ${form.headline}` : roleLabel}
            </p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-2 text-[11.5px] text-slate-600 font-medium">
              <div className="flex items-center gap-1.5">
                <MapPin size={13} className="text-[#1865F2]" />
                <span>{locationText}</span>
              </div>
              <span className="text-slate-300">|</span>
              <div className="flex items-center gap-1.5">
                <Users size={13} className="text-slate-600" />
                <span>{form.professionalType || "Property Professional"}</span>
              </div>
              {form.yearsExperience && (
                <>
                  <span className="text-slate-300">|</span>
                  <div className="flex items-center gap-1.5">
                    <Briefcase size={13} className="text-slate-600" />
                    <span>{form.yearsExperience}</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Profile Completion */}
        <div className="flex items-start gap-6 border-t lg:border-t-0 lg:border-l border-slate-200/80 pt-5 lg:pt-0 lg:pl-8 w-full lg:w-auto">
          <div className="space-y-1.5 max-w-xs">
            <span className="text-xs font-bold text-[#0B132B] block">Profile Completion</span>
            <div className="flex items-center gap-3">
              <div className="w-40 sm:w-48 h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-[#1865F2] rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(0, Math.min(100, profilePercentage))}%` }}
                />
              </div>
              <span className="text-xs font-bold text-slate-700">
                {isSummaryLoading ? "—" : `${profilePercentage}%`}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-snug mt-1">
              {missingItems.length > 0
                ? `${missingItems.length} items pending: ${missingItems.slice(0, 3).join(", ")}${missingItems.length > 3 ? ", ..." : ""}`
                : "Complete your profile to build buyer trust and get more leads on Roofin."}
            </p>
            <button
              type="button"
              onClick={() => onSelectTab(recommendedTab)}
              className="text-xs font-bold text-[#1865F2] hover:underline inline-block pt-0.5 cursor-pointer"
            >
              {profilePercentage >= 100 ? "Review Profile →" : "Complete now →"}
            </button>
          </div>
        </div>

        <div className="shrink-0 w-full sm:w-auto flex justify-end">
          <button
            type="button"
            onClick={() => onSelectTab(recommendedTab)}
            className="px-5 py-2.5 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer w-full sm:w-auto"
          >
            <Edit3 size={14} />
            <span>Edit Profile</span>
          </button>
        </div>
      </div>

      {missingItems.length > 0 && (
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="text-xs font-bold text-amber-900 block">
              Pending items for 100% Profile Completion
            </span>
            <div className="flex flex-wrap gap-1.5">
              {missingItems.map((item) => (
                <span
                  key={item}
                  className="px-2 py-0.5 rounded-md bg-white border border-amber-200 text-[10.5px] font-semibold text-amber-800"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab(recommendedTab)}
            className="px-4 py-2 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-bold shrink-0 cursor-pointer transition-colors"
          >
            Complete Next Step →
          </button>
        </div>
      )}

      {/* Profile Sections List */}
      <div className="space-y-4">
        <div>
          <h3 className="text-base font-bold text-[#0B132B]">Profile Sections</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Keep your profile up to date to build trust with buyers and get more leads.
          </p>
        </div>

        <div className="space-y-3">
          {OVERVIEW_SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => onSelectTab(sec.id)}
              className="w-full p-4 sm:p-4.5 rounded-xl border border-slate-200/80 bg-white hover:border-slate-300 hover:shadow-xs transition-all flex items-center justify-between gap-4 cursor-pointer group text-left"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 p-2 ${sec.bg}`}>
                  <Image
                    src={sec.iconSrc}
                    alt={sec.title}
                    width={24}
                    height={24}
                    className="object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <h4 className="text-[13.5px] font-bold text-[#0B132B] group-hover:text-[#1865F2] transition-colors truncate">
                    {sec.title}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">{sec.desc}</p>
                </div>
              </div>

              <ChevronRight
                size={16}
                className="text-slate-400 group-hover:text-[#1865F2] transition-colors shrink-0"
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
