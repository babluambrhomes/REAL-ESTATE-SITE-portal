"use client";

import Image from "next/image";
import {
  AlertCircle,
  Building,
  Building2,
  FileText,
  Home,
  KeyRound,
  Loader2,
  Lock,
  MapPin,
  RefreshCw,
  Store,
  User,
} from "lucide-react";
import { Can } from "@/guards/Can";
import type { ListingFormSchema } from "@/modules/property/property.api";
import { useListingFormSchemaContext } from "@/modules/property/property.hooks";
import {
  DEFAULT_LISTING_TYPE_OPTIONS,
  DEFAULT_TRANSACTION_TYPE_OPTIONS,
  type PostPropertyFormState,
  type PropertyDomainType,
} from "./postProperty.constants";
import {
  filterListingTypesByDomain,
  getListingTypeUi,
  getTransactionTypeLabel,
  transactionTypeToCategory,
} from "./postProperty.helpers";

interface BasicStepProps {
  form: PostPropertyFormState;
  listedUserName: string;
  isEditMode: boolean;
  isReviewMode?: boolean;
  formSchema?: ListingFormSchema | null;
  isSchemaLoading?: boolean;
  isSchemaFetching?: boolean;
  schemaError?: string | null;
  onRetrySchema?: () => void;
  onChange: <K extends keyof PostPropertyFormState>(key: K, value: PostPropertyFormState[K]) => void;
  onDomainChange: (domain: PropertyDomainType) => void;
  onListingTypeChange?: (listingType: string) => void;
  onTransactionTypeChange?: (transactionType: string) => void;
  onPrev?: () => void;
  onSaveDraft?: () => void;
  onNext?: () => void;
}

const PROPERTY_DOMAINS: Array<{
  id: PropertyDomainType;
  label: string;
  icon: typeof Building2;
}> = [
  // { id: "All", label: "All", icon: MapPin }, // Removed per requirement
  { id: "Residential", label: "Residential", icon: Building2 },
  { id: "Commercial", label: "Commercial", icon: Store },
  { id: "Plot/Land", label: "Plot/Land", icon: MapPin },
];

function getTransactionIcon(tx: string): typeof Home {
  const normalized = tx.trim().toUpperCase();
  if (normalized === "RENT") return Building;
  if (normalized === "LEASE") return KeyRound;
  return Home;
}

export function BasicStep({
  form,
  listedUserName,
  isEditMode,
  isReviewMode = false,
  formSchema,
  isSchemaLoading = false,
  isSchemaFetching = false,
  schemaError = null,
  onRetrySchema,
  onChange,
  onDomainChange,
  onListingTypeChange,
  onTransactionTypeChange,
  onPrev,
  onSaveDraft,
  onNext,
}: BasicStepProps) {
  const contextSchema = useListingFormSchemaContext();
  const activeSchema = formSchema ?? contextSchema;

  // Temporarily hide LEASE and put RENT first as default
  const rawTransactions =
    activeSchema?.options?.transactionType?.length
      ? activeSchema.options.transactionType
      : [...DEFAULT_TRANSACTION_TYPE_OPTIONS];
  const transactionOptions = rawTransactions
    .map((tx) => tx.trim().toUpperCase())
    .filter((tx) => tx !== "LEASE")
    .sort((a, b) => (a === "RENT" ? -1 : b === "RENT" ? 1 : 0));

  const availableListingTypes =
    activeSchema?.options?.listingType?.length
      ? activeSchema.options.listingType
      : [...DEFAULT_LISTING_TYPE_OPTIONS];

  const filteredListingTypes = filterListingTypesByDomain(
    availableListingTypes,
    form.propertyType,
    form.transactionType
  );

  const showInitialSkeleton = isSchemaLoading && !activeSchema;

  return (
    <div className="space-y-4">
      {/* Card 1: Property Basics — Static Domain Tabs & Dynamic Transaction Category */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-5">
        <div className="pb-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-[17px] sm:text-[18px] font-bold text-[#0B132B]">
              1. Property Basics
            </h3>
            <p className="text-xs sm:text-[13px] text-slate-400 mt-0.5">
              Start with the basic property information.
            </p>
          </div>
          {isSchemaFetching && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF2FF] px-3 py-1 text-[11px] font-semibold text-[#1865F2]">
              <Loader2 size={12} className="animate-spin" />
              <span>Updating options...</span>
            </span>
          )}
        </div>

        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
          {/* Top Row Left — Property Type Group Filter (STATIC) */}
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

          {/* Top Row Right — Property Category (DYNAMIC from API options.transactionType) */}
          <div>
            <label className="block text-xs font-semibold text-[#0B132B] mb-2.5">
              Property Category <span className="text-rose-500">*</span>
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              {transactionOptions.map((txCode) => {
                const normalized = txCode.trim().toUpperCase();
                const label = getTransactionTypeLabel(normalized);
                const Icon = getTransactionIcon(normalized);
                const isSelected = (form.transactionType || "SALE").toUpperCase() === normalized;
                return (
                  <button
                    key={normalized}
                    type="button"
                    onClick={() => {
                      if (onTransactionTypeChange) {
                        onTransactionTypeChange(normalized);
                      } else {
                        onChange("transactionType", normalized);
                        onChange("propertyCategory", transactionTypeToCategory(normalized));
                      }
                    }}
                    className={`px-4 py-2 rounded-lg text-xs transition-all border flex items-center gap-2 cursor-pointer ${
                      isSelected
                        ? "border-[#1865F2] bg-[#EAF2FF] text-[#1865F2] font-semibold shadow-2xs"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 font-medium"
                    }`}
                  >
                    <Icon size={14} className={isSelected ? "text-[#1865F2]" : "text-slate-500"} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Schema Error Notice with Retry */}
      {schemaError && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-900">
            <AlertCircle size={16} className="text-amber-600 shrink-0" />
            <span>Could not sync latest form schema: {schemaError}</span>
          </div>
          {onRetrySchema && (
            <button
              type="button"
              onClick={onRetrySchema}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw size={12} />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {/* Card 2: Society Name, Listed Type & Dynamic Property Type Cards */}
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
                disabled
                value={listedUserName}
                className="w-full text-xs font-medium text-slate-700 bg-transparent focus:outline-none cursor-not-allowed truncate"
              />
              <Lock size={14} className="text-slate-600 ml-2 shrink-0" />
            </div>
          </div>
        </div>

        {/* Bottom Row — Dynamic Property Type Cards */}
        <div>
          <label className="block text-xs font-semibold text-[#0B132B] mb-3">
            Property Type <span className="text-rose-500">*</span>
          </label>

          {showInitialSkeleton ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 overflow-hidden bg-white animate-pulse"
                >
                  <div className="h-20 w-full bg-slate-100" />
                  <div className="p-2">
                    <div className="h-3 w-3/4 mx-auto rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              {filteredListingTypes.map((enumCode) => {
                const ui = getListingTypeUi(enumCode);
                const isSelected =
                  (form.listingType || "APARTMENT").toUpperCase() === enumCode.toUpperCase();
                return (
                  <button
                    key={enumCode}
                    type="button"
                    onClick={() => {
                      if (onListingTypeChange) {
                        onListingTypeChange(enumCode);
                      } else {
                        onChange("listingType", enumCode);
                        onChange("selectedSubtype", ui.label);
                      }
                    }}
                    className={`rounded-xl border overflow-hidden transition-all cursor-pointer group bg-white text-center ${
                      isSelected
                        ? "border-[1.5px] border-[#1865F2] ring-2 ring-[#1865F2]/15"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="relative h-20 w-full overflow-hidden bg-slate-100">
                      <Image
                        src={ui.img}
                        alt={ui.label}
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
                        {ui.label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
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
