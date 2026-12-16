"use client";

import Image from "next/image";
import { Calendar, Camera, ChevronDown, FileText, Mail, MapPin, Phone, Trash2, Upload, User } from "lucide-react";
import { STATE_OPTIONS } from "../constants";
import {
  DEFAULT_AVATAR_URL,
  isUnoptimizedAccountImage,
  resolveSafeAccountImage,
} from "../helpers";
import type { AccountProfileForm } from "../types";

interface PersonalInfoTabProps {
  form: AccountProfileForm;
  canUpdateProfile: boolean;
  isSaving: boolean;
  onChange: <K extends keyof AccountProfileForm>(key: K, value: AccountProfileForm[K]) => void;
  onTriggerAvatarUpload: () => void;
  onRemoveAvatar: () => void;
  onSaveDraft: () => void;
  onBack: () => void;
  onSaveAndContinue: () => void;
}

export function PersonalInfoTab({
  form,
  canUpdateProfile,
  isSaving,
  onChange,
  onTriggerAvatarUpload,
  onRemoveAvatar,
  onSaveDraft,
  onBack,
  onSaveAndContinue,
}: PersonalInfoTabProps) {
  const avatarSrc = resolveSafeAccountImage(form.avatarUrl, DEFAULT_AVATAR_URL);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
        <div>
          <h2 className="text-[20px] sm:text-[22px] font-bold text-[#0B132B]">
            2. Personal Information
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Add your name, contact details, and profile photo.
          </p>
        </div>

        {/* Profile Photo */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pt-1">
          <div className="relative w-20 h-20 rounded-full shrink-0">
            <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-slate-100 shadow-xs relative bg-slate-100">
              <Image
                src={avatarSrc}
                alt={form.fullName || "Profile"}
                fill
                unoptimized={isUnoptimizedAccountImage(avatarSrc)}
                sizes="80px"
                className="object-cover"
              />
            </div>
            {canUpdateProfile && (
              <button
                type="button"
                onClick={onTriggerAvatarUpload}
                className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-[#1865F2] hover:bg-blue-700 text-white flex items-center justify-center border-2 border-white shadow-xs cursor-pointer"
                title="Upload profile photo"
              >
                <Camera size={11} />
              </button>
            )}
          </div>

          {canUpdateProfile && (
            <div className="flex flex-col gap-2 shrink-0">
              <button
                type="button"
                onClick={onTriggerAvatarUpload}
                className="px-4 py-1.5 rounded-lg border border-[#1865F2] hover:bg-blue-50 text-[#1865F2] text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Upload size={13} />
                <span>Upload New Photo</span>
              </button>

              <button
                type="button"
                onClick={onRemoveAvatar}
                className="px-4 py-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-500 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Trash2 size={13} />
                <span>Remove Photo</span>
              </button>
            </div>
          )}

          <div className="text-xs text-slate-600 font-medium sm:pl-2">
            <span>• Recommended: square image, at least 400×400px (JPG or PNG, up to 5 MB).</span>
          </div>
        </div>

        {/* Form Fields */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSaveAndContinue();
          }}
          className="space-y-4 pt-2 text-xs"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11.5px] font-bold text-slate-700 mb-1.5">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User
                  size={14}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none"
                />
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => onChange("fullName", e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11.5px] font-bold text-slate-700 mb-1.5">
                Mobile Number <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Phone
                  size={14}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none"
                />
                <input
                  type="text"
                  value={form.mobileNumber}
                  onChange={(e) => onChange("mobileNumber", e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white transition-colors"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11.5px] font-bold text-slate-700 mb-1.5">
                Email Address <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Mail
                  size={14}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none"
                />
                <input
                  type="email"
                  value={form.emailAddress}
                  onChange={(e) => onChange("emailAddress", e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11.5px] font-bold text-slate-700 mb-1.5">
                Alternative Contact
              </label>
              <div className="relative">
                <Phone
                  size={14}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none"
                />
                <input
                  type="text"
                  value={form.altContact}
                  onChange={(e) => onChange("altContact", e.target.value)}
                  placeholder="Optional backup number"
                  className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white transition-colors"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11.5px] font-bold text-slate-700 mb-1.5">
                Gender
              </label>
              <div className="relative">
                <select
                  value={form.gender}
                  onChange={(e) =>
                    onChange("gender", e.target.value as AccountProfileForm["gender"])
                  }
                  className="w-full h-11 px-3.5 pr-8 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white appearance-none cursor-pointer"
                >
                  <option value="">Select gender</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
                <ChevronDown
                  size={13}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11.5px] font-bold text-slate-700 mb-1.5">
                Date of Birth
              </label>
              <div className="relative">
                <Calendar
                  size={14}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none"
                />
                <input
                  type="date"
                  value={form.dateOfBirth}
                  onChange={(e) => onChange("dateOfBirth", e.target.value)}
                  className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white transition-colors"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 space-y-3">
            <h3 className="text-xs font-bold text-[#0B132B]">Current Address</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1.5">
                  Address Line 1
                </label>
                <div className="relative">
                  <MapPin
                    size={14}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={form.addressLine1}
                    onChange={(e) => onChange("addressLine1", e.target.value)}
                    placeholder="House / Flat no., building"
                    className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1.5">
                  Address Line 2
                </label>
                <div className="relative">
                  <MapPin
                    size={14}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={form.addressLine2}
                    onChange={(e) => onChange("addressLine2", e.target.value)}
                    placeholder="Sector, street, landmark"
                    className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white transition-colors"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1.5">
                  City
                </label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => onChange("city", e.target.value)}
                  placeholder="e.g. Noida"
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1.5">
                  State
                </label>
                <div className="relative">
                  <select
                    value={form.stateName}
                    onChange={(e) => onChange("stateName", e.target.value)}
                    className="w-full h-11 px-3.5 pr-8 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white appearance-none cursor-pointer"
                  >
                    <option value="">Select state</option>
                    {form.stateName &&
                      !STATE_OPTIONS.includes(form.stateName as (typeof STATE_OPTIONS)[number]) && (
                        <option value={form.stateName}>{form.stateName}</option>
                      )}
                    {STATE_OPTIONS.map((stateOpt) => (
                      <option key={stateOpt} value={stateOpt}>
                        {stateOpt}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={13}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1.5">
                  Pincode
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={form.pincode}
                  onChange={(e) => onChange("pincode", e.target.value.replace(/\D/g, ""))}
                  placeholder="6-digit pincode"
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white"
                />
              </div>
            </div>
          </div>

          <div className="pt-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              About Your Business
            </label>
            <textarea
              rows={4}
              maxLength={500}
              value={form.aboutBusiness}
              onChange={(e) => onChange("aboutBusiness", e.target.value)}
              placeholder="Write a brief introduction about your services and expertise..."
              className="w-full p-3.5 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white resize-none leading-relaxed"
            />
            <span className="block text-right text-[11px] text-slate-400 mt-1">
              {form.aboutBusiness.length}/500 characters
            </span>
          </div>
        </form>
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
              onClick={onSaveDraft}
              disabled={isSaving}
              className="px-5 py-2.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] hover:bg-blue-100 text-[#1865F2] font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer flex-1 sm:flex-none disabled:opacity-60"
            >
              <FileText size={13} />
              <span>Save Draft</span>
            </button>

            <button
              type="button"
              onClick={onSaveAndContinue}
              disabled={isSaving}
              className="px-6 py-2.5 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer flex-1 sm:flex-none disabled:opacity-60"
            >
              <span>{isSaving ? "Saving..." : "Save & Continue →"}</span>
            </button>
          </div>
        )}
      </div>

      <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden pt-0.5">
        <div className="w-[33%] h-full bg-[#1865F2] rounded-full" />
      </div>
    </div>
  );
}
