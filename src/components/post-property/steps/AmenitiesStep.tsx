"use client";

import Image from "next/image";
import { Check } from "lucide-react";
import {
  AMENITY_ICONS,
  DISTANCE_OPTIONS,
  LOCATION_ADVANTAGES_LIST,
  MARKET_OUTLOOK_METRICS,
  MARKET_OUTLOOK_RATINGS,
  OTHER_ADVANTAGES_LIST,
} from "../constants";
import type { PostPropertyFormState } from "../types";

interface AmenitiesStepProps {
  form: PostPropertyFormState;
  showMarketOutlook?: boolean;
  onChange: <K extends keyof PostPropertyFormState>(key: K, value: PostPropertyFormState[K]) => void;
}

export function AmenitiesStep({
  form,
  showMarketOutlook = false,
  onChange,
}: AmenitiesStepProps) {
  const toggleAmenity = (id: string) => {
    const exists = form.selectedAmenityIds.includes(id);
    onChange(
      "selectedAmenityIds",
      exists
        ? form.selectedAmenityIds.filter((item) => item !== id)
        : [...form.selectedAmenityIds, id]
    );
  };

  const toggleAdvantage = (id: string) => {
    const exists = form.selectedAdvantages.includes(id);
    onChange(
      "selectedAdvantages",
      exists
        ? form.selectedAdvantages.filter((item) => item !== id)
        : [...form.selectedAdvantages, id]
    );
  };

  const updateDistance = (id: string, value: string) => {
    onChange("locationAdvantageDistances", {
      ...form.locationAdvantageDistances,
      [id]: value,
    });
  };

  const updateOutlook = (metric: string, value: string) => {
    onChange("marketOutlook", {
      ...form.marketOutlook,
      [metric]: value,
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
      <div>
        <h3 className="text-[17px] font-bold text-[#0B132B]">5. Amenities</h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Select the amenities available in your property and society.
        </p>
      </div>

      {/* Amenities Grid */}
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5">
        {AMENITY_ICONS.map((item) => {
          const isSelected = form.selectedAmenityIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleAmenity(item.id)}
              className={`p-3 rounded-xl border flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer ${
                isSelected
                  ? "border-[#1865F2] bg-blue-50/60 shadow-2xs"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center">
                <Image
                  src={item.iconSrc}
                  alt={item.label}
                  width={26}
                  height={26}
                  className="object-contain"
                />
              </div>
              <span className="text-[10.5px] font-semibold text-slate-700 truncate max-w-full">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Location & Other Advantages */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-slate-100">
        <div className="lg:col-span-6 space-y-3">
          <h4 className="text-[13px] font-bold text-[#1865F2] border-l-2 border-[#1865F2] pl-2">
            Location Advantage
          </h4>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {LOCATION_ADVANTAGES_LIST.map((loc) => (
              <div key={loc.id} className="rounded-xl border border-slate-200 p-2.5 bg-white shadow-2xs">
                <div className="flex items-center gap-2 mb-1.5">
                  <Image
                    src={loc.iconSrc}
                    alt={loc.label}
                    width={16}
                    height={16}
                    className="object-contain"
                  />
                  <span className="block text-[11px] font-bold text-slate-700 truncate">
                    {loc.label}
                  </span>
                </div>
                <select
                  value={form.locationAdvantageDistances[loc.id] ?? "10 Min"}
                  onChange={(e) => updateDistance(loc.id, e.target.value)}
                  className="w-full text-[10px] h-7 px-1.5 rounded-lg border border-slate-200 bg-slate-50/50 font-medium"
                >
                  {DISTANCE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-3">
          <h4 className="text-[13px] font-bold text-[#1865F2] border-l-2 border-[#1865F2] pl-2">
            Other Advantages
          </h4>

          <div className="space-y-2">
            {OTHER_ADVANTAGES_LIST.map((adv) => {
              const isChecked = form.selectedAdvantages.includes(adv.id);
              return (
                <button
                  key={adv.id}
                  type="button"
                  onClick={() => toggleAdvantage(adv.id)}
                  className="w-full p-3 rounded-xl border border-slate-200 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer bg-white text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-50/70 flex items-center justify-center shrink-0 p-1.5">
                      <Image
                        src={adv.iconSrc}
                        alt={adv.title}
                        width={22}
                        height={22}
                        className="object-contain"
                      />
                    </div>
                    <div>
                      <h5 className="text-[12px] font-bold text-[#0B132B]">{adv.title}</h5>
                      <p className="text-[10px] text-slate-500">{adv.sub}</p>
                    </div>
                  </div>
                  <div
                    className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${
                      isChecked
                        ? "bg-[#1865F2] border-[#1865F2] text-white"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {isChecked && <Check size={14} />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Market Outlook (Shown in Step 7 Review) */}
      {showMarketOutlook && (
        <div className="pt-2 border-t border-slate-100">
          <h5 className="text-[13px] font-bold text-[#1865F2] mb-2.5">Market Outlook</h5>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {MARKET_OUTLOOK_METRICS.map((metric) => (
              <div key={metric}>
                <span className="block text-[10.5px] font-semibold text-slate-600 mb-1 truncate">
                  {metric}
                </span>
                <select
                  value={form.marketOutlook[metric] ?? "8.5/10"}
                  onChange={(e) => updateOutlook(metric, e.target.value)}
                  className="w-full h-8 px-2 rounded-xl border border-slate-200 text-xs text-slate-700 bg-white"
                >
                  {MARKET_OUTLOOK_RATINGS.map((rating) => (
                    <option key={rating} value={rating}>
                      {rating}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
