"use client";

import Image from "next/image";
import { Building2, Check, ChevronDown, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import {
  hasSchemaField,
  useListingFormSchemaContext,
} from "@/modules/property/property.hooks";
import {
  BHK_OPTIONS,
  FACING_OPTIONS,
  FLOOR_OPTIONS,
  FLOOR_PLAN_FIELDS,
  FURNISH_TYPES,
  INCLUSION_GRID_ITEMS,
  INCLUSION_TOGGLE_ITEMS,
  STEP3_CHECKLIST_HIGHLIGHTS,
  TOTAL_FLOOR_OPTIONS,
  type PostPropertyFormState,
} from "./postProperty.constants";
import {
  formatEnumLabel,
  generateAiDescription,
  isPlotDomain,
  isResidentialDomain,
} from "./postProperty.helpers";

interface DetailsStepProps {
  form: PostPropertyFormState;
  onChange: <K extends keyof PostPropertyFormState>(key: K, value: PostPropertyFormState[K]) => void;
}

const AREA_UNIT_LABELS: Record<string, string> = {
  sqft: "Sq.ft.",
  sqmt: "Sq.m.",
  sqyd: "Sq.yd.",
  hectare: "Hectare",
  acre: "Acre",
};

const CONSTRUCTION_STATUS_MAP: Record<string, string> = {
  READY_TO_MOVE: "Ready to Move",
  UNDER_CONSTRUCTION: "Under Construction",
  NEW_LAUNCH: "New Launch",
};

const FURNISH_STATUS_MAP: Record<string, string> = {
  FURNISHED: "Fully Furnished",
  SEMI_FURNISHED: "Semi-Furnished",
  UNFURNISHED: "Unfurnished",
};

const CORE_HANDLED_SCHEMA_KEYS = new Set([
  // Common listing & config fields handled in Steps 1, 2, 4, 5, 6, 7
  "title",
  "description",
  "listingType",
  "images",
  "floorPlans",
  "tour360",
  "addressLine",
  "city",
  "state",
  "country",
  "pincode",
  "latitude",
  "longitude",
  "googleMapLink",
  "ownershipType",
  "listedBy",
  "ageOfListing",
  "amenities",
  "nearbyPlaces",
  "societyInfo",
  "priceJustification",
  "otherAdvantages",
  "locationAdvantage",
  "brochure",
  "marketOutlook",
  "reraNumber",
  "registrationNumber",
  "taxAssessment",
  "encumbrance",
  "contactName",
  "contactPhone",
  "contactEmail",
  "metaTitle",
  "metaDescription",
  "metaKeywords",
  "variantName",
  "variantCode",
  "transactionTypes",
  "displayOrder",
  // Core Step 3 fields already rendered explicitly above
  "totalArea",
  "totalAreaUnit",
  "plotArea",
  "plotAreaUnit",
  "builtUpArea",
  "builtUpAreaUnit",
  "carpetArea",
  "carpetAreaUnit",
  "superBuiltUpArea",
  "superBuiltUpAreaUnit",
  "availabilityStatus",
  "possessionDate",
  "inventoryCount",
  "bedrooms",
  "bathrooms",
  "balconies",
  "floorNumber",
  "totalFloors",
  "furnishingStatus",
  "furnishingItems",
  "facing",
  "societyName",
  "towerName",
  "projectName",
  // Core Step 4 pricing fields
  "price",
  "mrpPrice",
  "pricePerSqft",
  "discountPercent",
  "isNegotiable",
  "bookingAmount",
  "maintenanceCharges",
  "otherCharges",
  "monthlyRent",
  "rentPerSqft",
  "securityDeposit",
  "maintenanceIncluded",
  "lockInPeriodMonths",
  "availableFrom",
  "leaseAmount",
  "leaseDurationMonths",
  "leaseStartDate",
  "renewalAllowed",
  "renewalTerms",
]);

export function DetailsStep({ form, onChange }: DetailsStepProps) {
  const formSchema = useListingFormSchemaContext();
  const detailKey = formSchema?.detailKey;

  const isPlot =
    detailKey === "plotDetails" ||
    detailKey === "agriculturalLandDetails" ||
    (!detailKey && isPlotDomain(form));
  const isResidential = detailKey
    ? [
        "apartmentDetails",
        "houseDetails",
        "villaDetails",
        "builderFloorDetails",
        "penthouseDetails",
        "studioDetails",
        "pgRoomDetails",
        "coLivingDetails",
        "farmHouseDetails",
        "flatDetails",
      ].includes(detailKey)
    : isResidentialDomain(form);

  const dynamicExtraFields = (formSchema?.fields ?? []).filter(
    (field) =>
      !CORE_HANDLED_SCHEMA_KEYS.has(field.key) &&
      field.type !== "images" &&
      field.type !== "json"
  );

  const updateExtraDetail = (key: string, value: string | number | boolean) => {
    onChange("extraDetails", {
      ...form.extraDetails,
      [key]: value,
    });
  };

  const areaUnitOptions =
    formSchema?.options?.areaUnit?.length
      ? formSchema.options.areaUnit
      : ["sqft", "sqmt", "sqyd", "hectare", "acre"];

  const constructionOptions = (
    formSchema?.options?.constructionStatus?.length
      ? formSchema.options.constructionStatus
      : ["READY_TO_MOVE", "UNDER_CONSTRUCTION", "NEW_LAUNCH"]
  ).map((code) => CONSTRUCTION_STATUS_MAP[code] ?? formatEnumLabel(code));

  const furnishOptions = (
    formSchema?.options?.furnishingStatus?.length
      ? formSchema.options.furnishingStatus
      : ["FURNISHED", "SEMI_FURNISHED", "UNFURNISHED"]
  ).map((code) => FURNISH_STATUS_MAP[code] ?? formatEnumLabel(code));

  const facingOptions = (
    formSchema?.options?.facingDirection?.length
      ? formSchema.options.facingDirection
      : FACING_OPTIONS
  ).map((code) => formatEnumLabel(code).replace(/\s+/g, "-"));

  const showBedrooms = isResidential && hasSchemaField(formSchema, "bedrooms");
  const showFloors =
    !isPlot &&
    (hasSchemaField(formSchema, "floorNumber") || hasSchemaField(formSchema, "totalFloors"));
  const showConstructionStatus = hasSchemaField(formSchema, "availabilityStatus");
  const showFurnishing = !isPlot && hasSchemaField(formSchema, "furnishingStatus");
  const showFacing = !formSchema || hasSchemaField(formSchema, "facing") || !isPlot;

  const dynamicAddressLine = [
    form.societyName,
    form.selectedLocality,
    form.selectedCity,
  ]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");

  const updateInclusionCount = (key: string, delta: number) => {
    const current = form.inclusions[key] ?? 0;
    onChange("inclusions", {
      ...form.inclusions,
      [key]: Math.max(0, current + delta),
    });
  };

  const toggleHighlight = (label: string) => {
    const exists = form.propertyHighlights.includes(label);
    onChange(
      "propertyHighlights",
      exists
        ? form.propertyHighlights.filter((item) => item !== label)
        : [...form.propertyHighlights, label]
    );
  };

  const handleGenerateAiDescription = () => {
    onChange("aboutDescription", generateAiDescription(form));
    toast.success("Property description generated!");
  };

  return (
    <div className="space-y-4">
      {/* Configuration & Core Specs */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[17px] font-bold text-[#0B132B]">3.Details</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Share the key details about property.
            </p>
          </div>
          {isPlot && (
            <button
              type="button"
              onClick={() => {
                onChange("propertyType", "Residential");
                onChange("selectedSubtype", "Apartment");
                toast.success("Switched to Residential (Apartment) — full Details fields enabled!");
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EAF2FF] hover:bg-blue-100 text-[#1865F2] text-[11px] font-bold border border-[#BFDBFE] cursor-pointer"
            >
              <Building2 size={13} />
              <span>Plot/Land selected — Switch to Residential (BHK &amp; Floor Plan)</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap xl:flex-nowrap items-end justify-between gap-4">
          {showBedrooms && (
            <div className="shrink-0">
              <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                Configuration <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center gap-1.5">
                {BHK_OPTIONS.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      onChange("bhk", val);
                      const parsedBeds = parseInt(val, 10);
                      if (!Number.isNaN(parsedBeds)) {
                        onChange("floorPlanCounts", {
                          ...form.floorPlanCounts,
                          Bedrooms: parsedBeds,
                        });
                      }
                    }}
                    className={`h-9 px-3 rounded-lg text-[11px] font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                      form.bhk === val
                        ? "bg-[#EAF2FF] text-[#1865F2] border-[#BFDBFE]"
                        : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="min-w-[140px] flex-1">
            <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
              {isPlot ? "Plot Area" : "Build up Area"} <span className="text-rose-500">*</span>
            </label>
            <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden h-9 shadow-2xs bg-white focus-within:border-[#1865F2]">
              <input
                type="text"
                inputMode="numeric"
                value={form.builtUpArea}
                onChange={(e) => onChange("builtUpArea", e.target.value.replace(/[^\d]/g, ""))}
                placeholder="1270"
                className="w-full px-2.5 text-xs text-slate-800 focus:outline-none"
              />
              <div className="relative h-full border-l border-slate-200 bg-white flex items-center shrink-0">
                <select
                  value={form.areaUnit}
                  onChange={(e) =>
                    onChange("areaUnit", e.target.value as PostPropertyFormState["areaUnit"])
                  }
                  className="h-full pl-2 pr-6 text-[11px] text-slate-700 font-medium bg-transparent appearance-none cursor-pointer focus:outline-none"
                >
                  {areaUnitOptions.map((unit) => (
                    <option key={unit} value={unit}>
                      {AREA_UNIT_LABELS[unit] ?? unit}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={11}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
                />
              </div>
            </div>
          </div>

          {showFloors && (
            <>
              <div className="min-w-[125px] flex-1">
                <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                  Floor number <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={form.floorNumber}
                    onChange={(e) => onChange("floorNumber", e.target.value)}
                    className="w-full h-9 pl-3 pr-7 rounded-lg border border-slate-200 text-xs text-slate-800 bg-white appearance-none cursor-pointer focus:outline-none focus:border-[#1865F2] shadow-2xs font-medium"
                  >
                    {FLOOR_OPTIONS.map((floor) => (
                      <option key={floor} value={floor}>
                        {floor}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={12}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                </div>
              </div>

              <div className="min-w-[125px] flex-1">
                <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                  Total Floor <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={form.totalFloor}
                    onChange={(e) => onChange("totalFloor", e.target.value)}
                    className="w-full h-9 pl-3 pr-7 rounded-lg border border-slate-200 text-xs text-slate-800 bg-white appearance-none cursor-pointer focus:outline-none focus:border-[#1865F2] shadow-2xs font-medium"
                  >
                    {TOTAL_FLOOR_OPTIONS.map((total) => (
                      <option key={total} value={total}>
                        {total}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={12}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                </div>
              </div>
            </>
          )}

          {showConstructionStatus && (
            <div className="shrink-0">
              <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                Construction Status <span className="text-rose-500">*</span>
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {constructionOptions.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onChange("constructionStatus", st)}
                    className={`h-9 px-3 rounded-lg text-[11px] font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                      form.constructionStatus === st
                        ? "bg-[#EAF2FF] text-[#1865F2] border-[#BFDBFE]"
                        : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* About Property */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[14px] font-bold text-[#1865F2]">
            <span className="w-[3px] h-4 bg-[#1865F2] rounded-full inline-block" />
            <span>About Property *</span>
          </div>
          <button
            type="button"
            onClick={handleGenerateAiDescription}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EAF2FF] hover:bg-blue-100 text-[#1865F2] text-[11px] font-bold transition-colors cursor-pointer"
          >
            <Sparkles size={13} />
            <span>Generate Description</span>
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 p-4 bg-white focus-within:border-[#1865F2]">
          {dynamicAddressLine && (
            <div className="text-[12px] font-bold text-[#0B132B] mb-1.5">
              Address : <span className="font-semibold text-slate-600">{dynamicAddressLine}</span>
            </div>
          )}
          <textarea
            rows={4}
            maxLength={500}
            value={form.aboutDescription}
            onChange={(e) => onChange("aboutDescription", e.target.value)}
            placeholder="Describe key features, nearby landmarks, ventilation, fittings, and why buyers should choose this property..."
            className="w-full text-xs text-slate-700 leading-relaxed focus:outline-none resize-none placeholder:text-slate-400"
          />
          <span className="block text-right text-[11px] text-slate-400 mt-1 font-medium">
            {form.aboutDescription.length}/500
          </span>
        </div>
      </div>

      {/* Furnish Type, Facing & Inclusions */}
      {(showFurnishing || showFacing) && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center gap-8">
            {showFurnishing && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                  Furnish Type <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(furnishOptions.length ? furnishOptions : FURNISH_TYPES).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => onChange("furnishType", f)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        form.furnishType === f
                          ? "bg-[#EAF2FF] text-[#1865F2] border-[#1865F2]"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {showFacing && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                  Facing <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={form.facing}
                    onChange={(e) => onChange("facing", e.target.value)}
                    className="h-8.5 pl-3 pr-7 rounded-lg border border-slate-200 text-xs text-slate-800 bg-white appearance-none cursor-pointer focus:outline-none focus:border-[#1865F2] font-medium"
                  >
                    {facingOptions.map((dir) => (
                      <option key={dir} value={dir}>
                        {dir}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={12}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                </div>
              </div>
            )}
          </div>

          {!isPlot && (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 pt-2">
            {INCLUSION_GRID_ITEMS.map((item) => {
              const count = form.inclusions[item.key] ?? 0;
              return (
                <div
                  key={item.key}
                  className="h-14 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 flex items-center justify-between bg-white hover:border-slate-300 transition-colors shadow-2xs"
                >
                  <div className="w-8 h-8 rounded-full bg-[#EEF4FE] flex items-center justify-center shrink-0">
                    <Image
                      src={item.iconSrc}
                      alt={item.label}
                      width={20}
                      height={20}
                      className="object-contain"
                    />
                  </div>
                  <div className="flex flex-col items-center justify-center flex-1 ml-1 min-w-0">
                    <span className="text-[11px] font-bold text-slate-700 leading-none whitespace-nowrap mb-1">
                      {item.label}
                    </span>
                    <div className="flex items-center gap-1.5 text-xs font-semibold leading-none">
                      <button
                        type="button"
                        onClick={() => updateInclusionCount(item.key, -1)}
                        className="border-0 bg-transparent outline-none px-1 text-slate-400 hover:text-slate-700 cursor-pointer text-xs font-bold leading-none select-none"
                      >
                        -
                      </button>
                      <span className="text-[#1865F2] font-bold text-xs min-w-[12px] text-center leading-none">
                        {count}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateInclusionCount(item.key, 1)}
                        className="border-0 bg-transparent outline-none px-1 text-slate-400 hover:text-slate-700 cursor-pointer text-xs font-bold leading-none select-none"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {INCLUSION_TOGGLE_ITEMS.map((item) => {
              const isSelected = (form.inclusions[item.key] ?? 0) > 0;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => updateInclusionCount(item.key, isSelected ? -1 : 1)}
                  className={`h-14 rounded-lg border px-3 py-1.5 flex items-center gap-2.5 transition-colors cursor-pointer shadow-2xs text-left ${
                    isSelected
                      ? "border-[#1865F2] bg-[#F2F7FF]"
                      : "border-[#E2E8F0] bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="w-8 h-8 rounded-full bg-[#EEF4FE] flex items-center justify-center shrink-0">
                    <Image
                      src={item.iconSrc}
                      alt={item.lines.join(" ")}
                      width={20}
                      height={20}
                      className="object-contain"
                    />
                  </div>
                  <div className="flex flex-col justify-center min-w-0 text-[10.5px] font-bold text-slate-700 leading-tight">
                    {item.lines.map((line) => (
                      <span key={line} className="block leading-tight truncate">
                        {line}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
            </div>
          )}
        </div>
      )}

      {/* Floor Plan Counts */}
      {isResidential && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 text-[14px] font-bold text-[#1865F2]">
            <span className="w-[3px] h-4 bg-[#1865F2] rounded-full inline-block" />
            <span>Floor Plan</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            {FLOOR_PLAN_FIELDS.map((fp) => (
              <div key={fp} className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-700">
                  {fp} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={form.floorPlanCounts[fp] ?? 0}
                    onChange={(e) =>
                      onChange("floorPlanCounts", {
                        ...form.floorPlanCounts,
                        [fp]: parseInt(e.target.value, 10),
                      })
                    }
                    className="w-full h-9 pl-3 pr-7 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white appearance-none cursor-pointer focus:outline-none focus:border-[#1865F2] shadow-2xs font-medium"
                  >
                    {[0, 1, 2, 3, 4, 5].map((num) => (
                      <option key={num} value={num}>
                        {num}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={12}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dynamic Type-Specific Specifications from Backend Schema (PG, Co-Living, Agricultural Land, Penthouse, Builder Floor, etc.) */}
      {dynamicExtraFields.length > 0 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[14px] font-bold text-[#1865F2]">
              <span className="w-[3px] h-4 bg-[#1865F2] rounded-full inline-block" />
              <span>
                {formatEnumLabel(form.listingType || form.selectedSubtype)} Specific Details
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-400">
              {dynamicExtraFields.length} optional specification(s)
            </span>
          </div>

          <div className="grid grid-cols-12 gap-4">
            {dynamicExtraFields.map((field) => {
              const currentValue = form.extraDetails?.[field.key];
              const fieldWrapperClass =
                field.class ||
                (field.type === "textarea"
                  ? "col-span-12"
                  : "col-span-12 sm:col-span-6 lg:col-span-4");
              if (field.type === "boolean") {
                const boolVal = Boolean(currentValue);
                return (
                  <button
                    key={field.key}
                    type="button"
                    onClick={() => updateExtraDetail(field.key, !boolVal)}
                    className={`${fieldWrapperClass} h-10 px-3.5 rounded-xl border flex items-center justify-between text-xs font-semibold transition-colors cursor-pointer ${
                      boolVal
                        ? "bg-[#EAF2FF] border-[#1865F2] text-[#1865F2]"
                        : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    <span>{field.label}</span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        boolVal ? "bg-[#1865F2] text-white" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {boolVal ? "Yes" : "No"}
                    </span>
                  </button>
                );
              }

              if (field.type === "select" && Array.isArray(field.options) && field.options.length > 0) {
                return (
                  <div key={field.key} className={fieldWrapperClass}>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                      {field.label}
                    </label>
                    <div className="relative">
                      <select
                        value={typeof currentValue === "string" ? currentValue : ""}
                        onChange={(e) => updateExtraDetail(field.key, e.target.value)}
                        className="w-full h-10 pl-3 pr-7 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white appearance-none cursor-pointer focus:outline-none focus:border-[#1865F2]"
                      >
                        <option value="">Select {field.label}</option>
                        {field.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {formatEnumLabel(opt)}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        size={12}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                    </div>
                  </div>
                );
              }

              if (field.type === "textarea") {
                return (
                  <div key={field.key} className={fieldWrapperClass}>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                      {field.label}
                    </label>
                    <textarea
                      rows={2}
                      value={currentValue !== undefined ? String(currentValue) : ""}
                      onChange={(e) => updateExtraDetail(field.key, e.target.value)}
                      placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}...`}
                      className="w-full p-3 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white resize-none"
                    />
                  </div>
                );
              }

              return (
                <div key={field.key} className={fieldWrapperClass}>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                    {field.label}
                  </label>
                  <input
                    type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
                    min={field.type === "number" ? 0 : undefined}
                    value={currentValue !== undefined ? String(currentValue) : ""}
                    onChange={(e) => updateExtraDetail(field.key, e.target.value)}
                    placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Key Highlights — 2 Separate White Cards matching Figma */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left Card: Key Highlights Checklist */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-3.5">
          <div className="flex items-center gap-2 text-[14px] font-bold text-[#1865F2]">
            <span className="w-[3px] h-4 bg-[#1865F2] rounded-full inline-block" />
            <span>Key Highlights</span>
          </div>
          <div className="space-y-3 pt-1">
            {[
              "Prime Location With Excellent Connectivity",
              "Well-Ventilated Home With Ample Natural Light",
              "Modern Design With Premium Fittings",
              "Vastu Compliant Home",
              "Gated Community With 24*7 Security",
              "Close To Schools, Hospitals & Shopping Hubs",
            ].map((item) => (
              <div
                key={item}
                className="flex items-center gap-3 pb-2.5 border-b border-slate-200/80 last:border-b-0 last:pb-0"
              >
                <Check size={15} className="text-[#1865F2] shrink-0" strokeWidth={2.5} />
                <span className="text-xs font-medium text-slate-600">{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Card: Highlight Toggles Grid */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs flex items-center">
          <div className="w-full grid grid-cols-2 gap-x-6 gap-y-5">
            {STEP3_CHECKLIST_HIGHLIGHTS.map((label) => {
              const checked = form.propertyHighlights.includes(label);
              return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => toggleHighlight(label)}
                    className="flex items-center gap-3 cursor-pointer text-xs font-semibold text-slate-700 select-none text-left"
                  >
                    <span
                      className={`w-4.5 h-4.5 rounded flex items-center justify-center border transition-colors shrink-0 ${
                        checked
                          ? "bg-[#1865F2] border-[#1865F2] text-white"
                          : "bg-white border-slate-300 text-transparent"
                      }`}
                    >
                      <Check size={12} strokeWidth={3} />
                    </span>
                    <span>{label}</span>
                  </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
