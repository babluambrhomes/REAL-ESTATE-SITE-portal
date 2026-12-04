"use client";

import Image from "next/image";
import { Building, Building2, Compass, FileText, Home, Lock, Store, User, Users } from "lucide-react";
import { Can } from "@/components/auth/Can";
import { getSubtypesForDomain } from "../helpers";
import type {
  PostPropertyFormState,
  PropertyCategory,
  PropertyDomainType,
  SellerRole,
} from "../types";

interface BasicStepProps {
  form: PostPropertyFormState;
  listedUserName: string;
  isEditMode: boolean;
  isReviewMode?: boolean;
  onChange: <K extends keyof PostPropertyFormState>(key: K, value: PostPropertyFormState[K]) => void;
  onDomainChange: (domain: PropertyDomainType) => void;
  onPrev?: () => void;
  onSaveDraft?: () => void;
  onNext?: () => void;
}

const SELLER_ROLES: Array<{
  id: SellerRole;
  label: string;
  desc: string;
  icon: typeof User;
}> = [
  { id: "Owner", label: "Individual Owner", desc: "Property owned by me", icon: User },
  { id: "Agent/Broker", label: "Broker / Agent", desc: "Certified real estate agent", icon: Building2 },
  { id: "Builder/Developer", label: "Builder / Developer", desc: "Direct project developer", icon: Building },
];

const PROPERTY_DOMAINS: Array<{
  id: PropertyDomainType;
  label: string;
  icon: typeof Building2;
}> = [
  { id: "Residential", label: "Residential", icon: Building2 },
  { id: "Commercial", label: "Commercial", icon: Store },
  { id: "Plot/Land", label: "Plot/Land", icon: Compass },
];

const PROPERTY_CATEGORIES: Array<{
  id: PropertyCategory;
  label: string;
  icon: typeof Home;
}> = [
  { id: "Sell", label: "Sell", icon: Home },
  { id: "Rent", label: "Rent", icon: Building },
  { id: "PG/Co-Living", label: "PG/Co-Living", icon: Users },
];

export function BasicStep({
  form,
  listedUserName,
  isEditMode,
  isReviewMode = false,
  onChange,
  onDomainChange,
  onPrev,
  onSaveDraft,
  onNext,
}: BasicStepProps) {
  const subtypes = getSubtypesForDomain(form.propertyType);
  const showAgencyFields = form.sellerRole === "Agent/Broker" || form.sellerRole === "Builder/Developer";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
      <div>
        <h3 className="text-[17px] sm:text-[18px] font-bold text-[#0B132B]">
          1. Property Basics
        </h3>
        <p className="text-xs sm:text-[13px] text-slate-400 mt-0.5">
          Start with the basic property information.
        </p>
      </div>

      {/* Posting As */}
      {!isReviewMode && (
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-2">
            I am posting as <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {SELLER_ROLES.map((role) => {
              const Icon = role.icon;
              const isSelected = form.sellerRole === role.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => onChange("sellerRole", role.id)}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                    isSelected
                      ? "border-2 border-[#1865F2] bg-[#EAF2FF] shadow-2xs"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      isSelected ? "bg-[#1865F2] text-white" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    <Icon size={17} />
                  </div>
                  <div>
                    <span
                      className={`block text-xs font-bold ${
                        isSelected ? "text-[#1865F2]" : "text-slate-800"
                      }`}
                    >
                      {role.label}
                    </span>
                    <span className="block text-[11px] text-slate-400 font-normal">
                      {role.desc}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {showAgencyFields && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 pt-3 border-t border-slate-100 animate-in fade-in duration-200">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {form.sellerRole === "Agent/Broker" ? "Agency / Firm Name" : "Developer / Company Name"}
                </label>
                <input
                  type="text"
                  placeholder={form.sellerRole === "Agent/Broker" ? "e.g. Apex Realty" : "e.g. Max Estates"}
                  value={form.agencyName}
                  onChange={(e) => onChange("agencyName", e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  RERA Registration Number (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. UPRERAAGT12345"
                  value={form.reraNumber}
                  onChange={(e) => onChange("reraNumber", e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#1865F2]"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Property Domain & Category */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-1">
        <div className="lg:col-span-7">
          <label className="block text-xs font-bold text-slate-700 mb-2">
            Property Domain <span className="text-rose-500">*</span>
          </label>
          <div className="flex flex-wrap items-center gap-2.5">
            {PROPERTY_DOMAINS.map((item) => {
              const Icon = item.icon;
              const isSelected = form.propertyType === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onDomainChange(item.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all border flex items-center gap-2 cursor-pointer ${
                    isSelected
                      ? "border-2 border-[#1865F2] bg-[#EAF2FF] text-[#1865F2] shadow-2xs font-bold"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  <Icon size={14} className={isSelected ? "text-[#1865F2]" : "text-slate-500"} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5">
          <label className="block text-xs font-bold text-slate-700 mb-2">
            Property Category <span className="text-rose-500">*</span>
          </label>
          <div className="flex flex-wrap items-center gap-2.5">
            {PROPERTY_CATEGORIES.map((item) => {
              const Icon = item.icon;
              const isSelected = form.propertyCategory === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChange("propertyCategory", item.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all border flex items-center gap-2 cursor-pointer ${
                    isSelected
                      ? "border-2 border-[#1865F2] bg-[#EAF2FF] text-[#1865F2] shadow-2xs font-bold"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  <Icon size={14} className={isSelected ? "text-[#1865F2]" : "text-slate-500"} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Society Name & Listed Account */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-2">
            Project / Society Name <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            placeholder="e.g. Gaur City 2 / ATS Knightsbridge"
            value={form.societyName}
            onChange={(e) => onChange("societyName", e.target.value)}
            className="w-full h-11 px-4 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] shadow-2xs bg-white"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-2">
            Listed By <span className="text-rose-500">*</span>
          </label>
          <div className="relative flex items-center w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/60 shadow-2xs">
            <User size={15} className="text-slate-500 mr-2.5 shrink-0" />
            <input
              type="text"
              readOnly
              value={listedUserName}
              className="w-full text-xs font-semibold text-slate-800 bg-transparent focus:outline-none cursor-default"
            />
            <Lock size={14} className="text-slate-400 shrink-0" />
          </div>
        </div>
      </div>

      {/* Property Subtype Grid */}
      <div className="pt-2">
        <label className="block text-xs font-bold text-slate-700 mb-3">
          Property Type <span className="text-rose-500">*</span>
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 sm:gap-3.5">
          {subtypes.map((sub) => {
            const isSelected = form.selectedSubtype === sub.label;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => onChange("selectedSubtype", sub.label)}
                className={`rounded-xl border overflow-hidden transition-all cursor-pointer group bg-white shadow-2xs text-left ${
                  isSelected
                    ? "border-2 border-[#1865F2] ring-2 ring-blue-100/60"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="relative h-20 sm:h-22 w-full overflow-hidden bg-slate-100">
                  <Image
                    src={sub.img}
                    alt={sub.label}
                    fill
                    sizes="(max-width: 640px) 50vw, 180px"
                    className="object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                </div>
                <div className="p-2 text-center bg-white">
                  <span
                    className={`block text-[11px] truncate leading-tight ${
                      isSelected ? "font-bold text-[#1865F2]" : "font-medium text-slate-700"
                    }`}
                  >
                    {sub.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 1 Inline Action Bar */}
      {!isReviewMode && (
        <div className="pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onPrev}
            className="px-7 py-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <span>← Cancel</span>
          </button>

          <div className="flex items-center gap-3">
            {!isEditMode && (
              <Can action="property.create">
                <button
                  type="button"
                  onClick={onSaveDraft}
                  className="px-6 py-2.5 rounded-xl border border-blue-200 bg-[#EAF2FF] hover:bg-blue-100/80 text-xs font-bold text-[#1865F2] transition-colors cursor-pointer flex items-center gap-2 shadow-2xs"
                >
                  <FileText size={15} className="text-[#1865F2]" />
                  <span>Save as Draft</span>
                </button>
              </Can>
            )}

            <Can anyOf={isEditMode ? ["property.update"] : ["property.create"]}>
              <button
                type="button"
                onClick={onNext}
                className="px-8 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center gap-2 active:scale-98"
              >
                <span>Save &amp; Continue</span>
                <span>→</span>
              </button>
            </Can>
          </div>
        </div>
      )}
    </div>
  );
}
