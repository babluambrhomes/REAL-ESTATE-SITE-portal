"use client";

import Image from "next/image";
import { Calendar, Camera, FileText, Mail, MapPin, Phone, Trash2, Upload, User } from "lucide-react";
import { DynamicFieldGrid, type DynamicFieldConfig } from "@/components/ui/DynamicFieldGrid";
import {
  DEFAULT_AVATAR_URL,
  STATE_OPTIONS,
  isUnoptimizedAccountImage,
  resolveSafeAccountImage,
  type AccountProfileForm,
} from "./account.helpers";

type PersonalFieldKey = keyof Pick<
  AccountProfileForm,
  | "fullName"
  | "mobileNumber"
  | "emailAddress"
  | "altContact"
  | "gender"
  | "dateOfBirth"
  | "addressLine1"
  | "addressLine2"
  | "city"
  | "stateName"
  | "pincode"
>;

const PERSONAL_BASIC_FIELDS: readonly DynamicFieldConfig<PersonalFieldKey>[] = [
  { key: "fullName", label: "Full Name", type: "text", required: true, placeholder: "Enter your full name", icon: User },
  { key: "mobileNumber", label: "Mobile Number", type: "text", required: true, placeholder: "+91 98XXXXXXXX", icon: Phone },
  { key: "emailAddress", label: "Email Address", type: "email", required: true, placeholder: "you@example.com", icon: Mail },
  { key: "altContact", label: "Alternative Contact", type: "text", placeholder: "Optional backup number", icon: Phone },
  {
    key: "gender",
    label: "Gender",
    type: "select",
    emptyOption: "Select gender",
    options: [
      { label: "Male", value: "MALE" },
      { label: "Female", value: "FEMALE" },
      { label: "Other", value: "OTHER" },
    ],
  },
  { key: "dateOfBirth", label: "Date of Birth", type: "date", icon: Calendar },
];

const PERSONAL_ADDRESS_FIELDS: readonly DynamicFieldConfig<PersonalFieldKey>[] = [
  { key: "addressLine1", label: "Address Line 1", type: "text", placeholder: "House / Flat no., building", icon: MapPin, colSpanClass: "sm:col-span-3" },
  { key: "addressLine2", label: "Address Line 2", type: "text", placeholder: "Sector, street, landmark", icon: MapPin, colSpanClass: "sm:col-span-3" },
  { key: "city", label: "City", type: "text", placeholder: "e.g. Noida", colSpanClass: "sm:col-span-2" },
  { key: "stateName", label: "State", type: "select", emptyOption: "Select state", options: STATE_OPTIONS, colSpanClass: "sm:col-span-2" },
  { key: "pincode", label: "Pincode", type: "text", placeholder: "6-digit pincode", maxLength: 6, digitsOnly: true, colSpanClass: "sm:col-span-2" },
];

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
          <div className="pt-3 border-t border-slate-100 space-y-4">
            <div>
              <h3 className="text-xs font-bold text-[#0B132B]">Basic & Contact Details</h3>
              <p className="text-[11px] text-slate-400">Your personal identity and primary contact info.</p>
            </div>

            <DynamicFieldGrid
              fields={PERSONAL_BASIC_FIELDS}
              values={form}
              onChange={(key, value) =>
                onChange(key, value as AccountProfileForm[typeof key])
              }
            />
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div>
              <h3 className="text-xs font-bold text-[#0B132B]">Current Residential Address</h3>
              <p className="text-[11px] text-slate-400">Used for your personal account verification records.</p>
            </div>

            <DynamicFieldGrid
              fields={PERSONAL_ADDRESS_FIELDS}
              values={form}
              onChange={(key, value) =>
                onChange(key, value as AccountProfileForm[typeof key])
              }
              gridClassName="grid grid-cols-1 sm:grid-cols-6 gap-4"
              labelClassName="block text-[11px] font-medium text-slate-600 mb-1.5"
            />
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
