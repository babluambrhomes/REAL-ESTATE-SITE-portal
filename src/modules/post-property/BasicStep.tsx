"use client";

import Image from "next/image";
import { Building, Building2, FileText, Home, Lock, MapPin, Store, User, Users } from "lucide-react";
import { Can } from "@/guards/Can";
import { getSubtypesForDomain } from "./postProperty.helpers";
import type {
  PostPropertyFormState,
  PropertyCategory,
  PropertyDomainType,
} from "./postProperty.constants";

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

const PROPERTY_DOMAINS: Array<{
  id: PropertyDomainType;
  label: string;
  icon: typeof Building2;
}> = [
  { id: "All", label: "All", icon: MapPin },
  { id: "Residential", label: "Residential", icon: Building2 },
  { id: "Commercial", label: "Commercial", icon: Store },
  { id: "Plot/Land", label: "Plot/Land", icon: MapPin },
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

  return (
    <div className="space-y-4">
      {/* Card 1: Property Basics — Domain & Category */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-5">
        <div className="pb-4 border-b border-slate-100">
          <h3 className="text-[17px] sm:text-[18px] font-bold text-[#0B132B]">
            1. Property Basics
          </h3>
          <p className="text-xs sm:text-[13px] text-slate-400 mt-0.5">
            Start with the basic property information.
          </p>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
          <div>
            <label className="block text-xs font-semibold text-[#0B132B] mb-2.5">
              Property Type <span className="text-rose-500">*</span>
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
                    className={`px-4 py-2 rounded-lg text-xs transition-all border flex items-center gap-2 cursor-pointer ${
                      isSelected
                        ? "border-[#1865F2] bg-[#EAF2FF] text-[#1865F2] font-semibold shadow-2xs"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 font-medium"
                    }`}
                  >
                    <Icon size={14} className={isSelected ? "text-[#1865F2]" : "text-slate-500"} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0B132B] mb-2.5">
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
                    className={`px-4 py-2 rounded-lg text-xs transition-all border flex items-center gap-2 cursor-pointer ${
                      isSelected
                        ? "border-[#1865F2] bg-[#EAF2FF] text-[#1865F2] font-semibold shadow-2xs"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 font-medium"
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
      </div>

      {/* Card 2: Society Name, Listed Type & Subtype Grid */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
          <div className="md:col-span-9">
            <label className="block text-xs font-semibold text-[#0B132B] mb-2">
              Society name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Project or Society name"
              value={form.societyName}
              onChange={(e) => onChange("societyName", e.target.value)}
              className="w-full h-11 px-4 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-[#0B132B] mb-2">
              Listed Type <span className="text-rose-500">*</span>
            </label>
            <div className="relative flex items-center w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC]">
              <User size={15} className="text-[#0B132B] mr-2 shrink-0" />
              <input
                type="text"
                readOnly
                value={listedUserName}
                className="w-full text-xs font-medium text-slate-700 bg-transparent focus:outline-none cursor-default truncate"
              />
              <Lock size={14} className="text-slate-600 ml-2 shrink-0" />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0B132B] mb-3">
            Property Type <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {subtypes.map((sub) => {
              const isSelected = form.selectedSubtype === sub.label;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onChange("selectedSubtype", sub.label)}
                  className={`rounded-xl border overflow-hidden transition-all cursor-pointer group bg-white text-center ${
                    isSelected
                      ? "border-[1.5px] border-[#1865F2] ring-2 ring-[#1865F2]/15"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="relative h-20 w-full overflow-hidden bg-slate-100">
                    <Image
                      src={sub.img}
                      alt={sub.label}
                      fill
                      sizes="(max-width: 640px) 50vw, 180px"
                      className="object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                  </div>
                  <div className={`px-1.5 py-2 ${isSelected ? "bg-[#F4F8FF]" : "bg-white"}`}>
                    <span
                      className={`block text-[11px] truncate leading-tight ${
                        isSelected ? "font-semibold text-[#1865F2]" : "font-medium text-slate-700"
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
      </div>

      {/* Card 3: Action Bar */}
      {!isReviewMode && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:px-6 shadow-2xs flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onPrev}
            className="px-7 py-2.5 rounded-xl bg-[#F4F6FA] hover:bg-slate-200/70 text-xs font-semibold text-[#0B132B] transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <span>← Cancel</span>
          </button>

          <div className="flex items-center gap-3">
            {!isEditMode && (
              <Can action="property.create">
                <button
                  type="button"
                  onClick={onSaveDraft}
                  className="px-6 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#EAF2FF] hover:bg-blue-100/80 text-xs font-semibold text-[#1865F2] transition-colors cursor-pointer flex items-center gap-2"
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
                className="px-8 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-semibold text-xs shadow-sm transition-all cursor-pointer flex items-center gap-2 active:scale-98"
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
