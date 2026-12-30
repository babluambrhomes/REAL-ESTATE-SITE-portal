"use client";

import { useState } from "react";
import {
  Briefcase,
  Building2,
  Clock,
  FileCheck,
  FileText,
  MapPin,
  Plus,
  Sparkles,
  User,
  Users,
  X,
} from "lucide-react";
import { DynamicFieldGrid, type DynamicFieldConfig } from "@/components/ui/DynamicFieldGrid";
import { STATE_OPTIONS, type AccountProfileForm } from "./account.helpers";

type BusinessFieldKey = keyof Pick<
  AccountProfileForm,
  | "agencyName"
  | "professionalType"
  | "yearsExperience"
  | "reraNumber"
  | "headline"
  | "happyClientsCount"
  | "responseTimeMinutes"
  | "officeAddressLine1"
  | "officeAddressLine2"
  | "officeCity"
  | "officeState"
  | "officePincode"
>;

const AGENCY_DETAIL_FIELDS: readonly DynamicFieldConfig<BusinessFieldKey>[] = [
  { key: "agencyName", label: "Business / Agency Name", type: "text", placeholder: "e.g. Apex Realty Partners", icon: Building2 },
  { key: "professionalType", label: "Professional Type", type: "text", placeholder: "e.g. Independent Agent / Organization", icon: User },
  { key: "yearsExperience", label: "Years of Experience", type: "text", placeholder: "e.g. 5+ Years", icon: Briefcase },
  { key: "reraNumber", label: "Agency / RERA Registration (Optional)", type: "text", placeholder: "e.g. UPRERAAGT12345", icon: FileCheck },
  { key: "headline", label: "Profile Headline / Tagline", type: "text", placeholder: "e.g. Trusted property consultant in Noida & NCR", icon: Sparkles, maxLength: 140, colSpanClass: "md:col-span-2" },
  { key: "happyClientsCount", label: "Happy Clients Served", type: "number", min: 0, placeholder: "e.g. 150", icon: Users },
  { key: "responseTimeMinutes", label: "Avg. Response Time (minutes)", type: "number", min: 1, placeholder: "e.g. 30", icon: Clock },
];

const OFFICE_ADDRESS_FIELDS: readonly DynamicFieldConfig<BusinessFieldKey>[] = [
  { key: "officeAddressLine1", label: "Address Line 1", type: "text", placeholder: "Office number, tower / building", colSpanClass: "sm:col-span-3" },
  { key: "officeAddressLine2", label: "Address Line 2", type: "text", placeholder: "Sector / street / landmark", colSpanClass: "sm:col-span-3" },
  { key: "officeCity", label: "City", type: "text", placeholder: "e.g. Noida", colSpanClass: "sm:col-span-2" },
  { key: "officeState", label: "State", type: "select", emptyOption: "Select state", options: STATE_OPTIONS, colSpanClass: "sm:col-span-2" },
  { key: "officePincode", label: "Pincode", type: "text", placeholder: "6-digit pincode", maxLength: 6, digitsOnly: true, colSpanClass: "sm:col-span-2" },
];

interface BusinessInfoTabProps {
  form: AccountProfileForm;
  canUpdateProfile: boolean;
  isSaving: boolean;
  onChange: <K extends keyof AccountProfileForm>(key: K, value: AccountProfileForm[K]) => void;
  onSaveDraft: () => void;
  onBack: () => void;
  onSaveAndContinue: () => void;
}

export function BusinessInfoTab({
  form,
  canUpdateProfile,
  isSaving,
  onChange,
  onSaveDraft,
  onBack,
  onSaveAndContinue,
}: BusinessInfoTabProps) {
  const [newLocation, setNewLocation] = useState("");

  const handleAddLocation = () => {
    const trimmed = newLocation.trim();
    if (!trimmed) return;
    if (!form.otherLocations.includes(trimmed)) {
      onChange("otherLocations", [...form.otherLocations, trimmed]);
    }
    setNewLocation("");
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
        <div>
          <h2 className="text-[20px] sm:text-[22px] font-bold text-[#0B132B]">
            3. Business Information
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Add your agency details, professional type, experience, and operating locations.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSaveAndContinue();
          }}
          className="space-y-5 text-xs"
        >
          <div className="space-y-3.5">
            <h3 className="text-xs font-bold text-[#0B132B]">Agency Details</h3>
            <DynamicFieldGrid
              fields={AGENCY_DETAIL_FIELDS}
              values={form}
              onChange={(key, value) =>
                onChange(key, value as AccountProfileForm[typeof key])
              }
            />
          </div>

          <div className="space-y-3.5 pt-1">
            <h3 className="text-xs font-bold text-[#0B132B]">Operating Locations</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11.5px] font-bold text-slate-700 mb-1.5">
                  Primary Operating Location
                </label>
                <div className="relative">
                  <MapPin
                    size={14}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={form.primaryLocation}
                    onChange={(e) => onChange("primaryLocation", e.target.value)}
                    placeholder="e.g. Noida"
                    className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11.5px] font-bold text-slate-700 mb-1.5">
                  Other Operating Locations
                </label>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newLocation}
                      onChange={(e) => setNewLocation(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddLocation();
                        }
                      }}
                      placeholder="Add city / sector (e.g. Greater Noida)"
                      className="flex-1 h-11 px-3 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleAddLocation}
                      className="h-11 px-3.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[#1865F2] font-bold text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Plus size={14} />
                      Add
                    </button>
                  </div>

                  {form.otherLocations.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      {form.otherLocations.map((loc) => (
                        <span
                          key={loc}
                          className="px-2.5 py-1 rounded-md bg-[#EAF2FF] border border-[#BFDBFE] text-[#1865F2] text-[11.5px] font-semibold flex items-center gap-1.5"
                        >
                          <span>{loc}</span>
                          <button
                            type="button"
                            onClick={() =>
                              onChange(
                                "otherLocations",
                                form.otherLocations.filter((item) => item !== loc)
                              )
                            }
                            className="text-[#1865F2] hover:text-blue-800 cursor-pointer"
                          >
                            <X size={11} strokeWidth={2.5} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3.5 pt-1">
            <h3 className="text-xs font-bold text-[#0B132B]">Office Address</h3>
            <DynamicFieldGrid
              fields={OFFICE_ADDRESS_FIELDS}
              values={form}
              onChange={(key, value) =>
                onChange(key, value as AccountProfileForm[typeof key])
              }
              gridClassName="grid grid-cols-1 sm:grid-cols-6 gap-4"
            />
          </div>

          <div className="pt-1">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              About Your Business
            </label>
            <textarea
              rows={4}
              maxLength={500}
              value={form.aboutBusiness}
              onChange={(e) => onChange("aboutBusiness", e.target.value)}
              placeholder="Share your agency background, focus areas, and client support..."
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
        <div className="w-[50%] h-full bg-[#1865F2] rounded-full" />
      </div>
    </div>
  );
}
