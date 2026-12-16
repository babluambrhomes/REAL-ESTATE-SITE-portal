"use client";

import { useState } from "react";
import {
  Briefcase,
  Building2,
  ChevronDown,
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
import { STATE_OPTIONS } from "../constants";
import type { AccountProfileForm } from "../types";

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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11.5px] font-bold text-slate-700 mb-1.5">
                  Business / Agency Name
                </label>
                <div className="relative">
                  <Building2
                    size={14}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={form.agencyName}
                    onChange={(e) => onChange("agencyName", e.target.value)}
                    placeholder="e.g. Apex Realty Partners"
                    className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11.5px] font-bold text-slate-700 mb-1.5">
                  Professional Type
                </label>
                <div className="relative">
                  <User
                    size={14}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={form.professionalType}
                    onChange={(e) => onChange("professionalType", e.target.value)}
                    placeholder="e.g. Independent Agent / Organization"
                    className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11.5px] font-bold text-slate-700 mb-1.5">
                  Years of Experience
                </label>
                <div className="relative">
                  <Briefcase
                    size={14}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={form.yearsExperience}
                    onChange={(e) => onChange("yearsExperience", e.target.value)}
                    placeholder="e.g. 5+ Years"
                    className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11.5px] font-bold text-slate-700 mb-1.5">
                  Agency / RERA Registration (Optional)
                </label>
                <div className="relative">
                  <FileCheck
                    size={14}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={form.reraNumber}
                    placeholder="e.g. UPRERAAGT12345"
                    onChange={(e) => onChange("reraNumber", e.target.value)}
                    className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[11.5px] font-bold text-slate-700 mb-1.5">
                Profile Headline / Tagline
              </label>
              <div className="relative">
                <Sparkles
                  size={14}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none"
                />
                <input
                  type="text"
                  maxLength={140}
                  value={form.headline}
                  onChange={(e) => onChange("headline", e.target.value)}
                  placeholder="e.g. Trusted property consultant in Noida & NCR"
                  className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11.5px] font-bold text-slate-700 mb-1.5">
                  Happy Clients Served
                </label>
                <div className="relative">
                  <Users
                    size={14}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none"
                  />
                  <input
                    type="number"
                    min={0}
                    value={form.happyClientsCount}
                    onChange={(e) => onChange("happyClientsCount", e.target.value)}
                    placeholder="e.g. 150"
                    className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11.5px] font-bold text-slate-700 mb-1.5">
                  Avg. Response Time (minutes)
                </label>
                <div className="relative">
                  <Clock
                    size={14}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none"
                  />
                  <input
                    type="number"
                    min={1}
                    value={form.responseTimeMinutes}
                    onChange={(e) => onChange("responseTimeMinutes", e.target.value)}
                    placeholder="e.g. 30"
                    className="w-full h-11 pl-9 pr-3 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white"
                  />
                </div>
              </div>
            </div>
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11.5px] font-bold text-slate-700 mb-1.5">
                  Address Line 1
                </label>
                <input
                  type="text"
                  value={form.officeAddressLine1}
                  onChange={(e) => onChange("officeAddressLine1", e.target.value)}
                  placeholder="Office number, tower / building"
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white"
                />
              </div>

              <div>
                <label className="block text-[11.5px] font-bold text-slate-700 mb-1.5">
                  Address Line 2
                </label>
                <input
                  type="text"
                  value={form.officeAddressLine2}
                  onChange={(e) => onChange("officeAddressLine2", e.target.value)}
                  placeholder="Sector / street / landmark"
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11.5px] font-bold text-slate-700 mb-1.5">
                  City
                </label>
                <input
                  type="text"
                  value={form.officeCity}
                  onChange={(e) => onChange("officeCity", e.target.value)}
                  placeholder="e.g. Noida"
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white"
                />
              </div>

              <div>
                <label className="block text-[11.5px] font-bold text-slate-700 mb-1.5">
                  State
                </label>
                <div className="relative">
                  <select
                    value={form.officeState}
                    onChange={(e) => onChange("officeState", e.target.value)}
                    className="w-full h-11 px-3.5 pr-8 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white appearance-none cursor-pointer"
                  >
                    {form.officeState &&
                      !STATE_OPTIONS.includes(form.officeState as (typeof STATE_OPTIONS)[number]) && (
                        <option value={form.officeState}>{form.officeState}</option>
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
                <label className="block text-[11.5px] font-bold text-slate-700 mb-1.5">
                  Pincode
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={form.officePincode}
                  onChange={(e) => onChange("officePincode", e.target.value.replace(/\D/g, ""))}
                  placeholder="6-digit pincode"
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white"
                />
              </div>
            </div>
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
