"use client";

import Image from "next/image";
import { MapPin, Search, X } from "lucide-react";
import { CITY_OPTIONS, CITY_TO_STATE, POPULAR_LOCATIONS } from "../constants";
import type { PostPropertyFormState } from "../types";

interface LocationStepProps {
  form: PostPropertyFormState;
  onChange: <K extends keyof PostPropertyFormState>(key: K, value: PostPropertyFormState[K]) => void;
}

export function LocationStep({ form, onChange }: LocationStepProps) {
  const isListedCity = CITY_OPTIONS.includes(form.selectedCity);

  const handleCitySelect = (cityValue: string) => {
    if (cityValue === "__custom__") {
      onChange("selectedCity", "");
      return;
    }
    onChange("selectedCity", cityValue);
    const mappedState = CITY_TO_STATE[cityValue];
    if (mappedState) {
      onChange("selectedState", mappedState);
    }
  };

  const handlePopularLocationClick = (loc: (typeof POPULAR_LOCATIONS)[number]) => {
    onChange("locationSearch", `${loc.label}, ${loc.city}, ${loc.state}`);
    onChange("selectedLocality", loc.label);
    onChange("selectedCity", loc.city);
    onChange("selectedState", loc.state);
  };

  const mapSummaryLabel = [form.selectedLocality, form.selectedCity, form.selectedState]
    .map((item) => item.trim())
    .filter(Boolean)
    .join(", ");

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
      <div>
        <h3 className="text-[17px] font-bold text-[#0B132B]">2. Location</h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Where is your property located? Add accurate location details so buyers can find it easily.
        </p>
      </div>

      {/* Location Search Box */}
      <div className="relative flex items-center border border-slate-200 rounded-xl px-4 py-2.5 bg-white shadow-2xs focus-within:border-[#1865F2]">
        <Search size={16} className="text-slate-400 mr-2 shrink-0" />
        <input
          type="text"
          value={form.locationSearch}
          onChange={(e) => onChange("locationSearch", e.target.value)}
          placeholder="Search locality, landmark, or sector"
          className="w-full text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
        />
        {form.locationSearch && (
          <button
            type="button"
            onClick={() => onChange("locationSearch", "")}
            className="text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {/* Popular Locations */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
        <span className="text-[11px] text-slate-400 font-medium shrink-0">
          Popular locations
        </span>
        {POPULAR_LOCATIONS.map((loc) => {
          const isSelected =
            form.selectedLocality.toLowerCase() === loc.label.toLowerCase() ||
            form.locationSearch.toLowerCase().includes(loc.label.toLowerCase());
          return (
            <button
              key={loc.label}
              type="button"
              onClick={() => handlePopularLocationClick(loc)}
              className={`px-3 py-1 rounded-full text-[11px] font-medium border transition-colors shrink-0 cursor-pointer ${
                isSelected
                  ? "bg-[#1865F2] text-white border-[#1865F2]"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
              }`}
            >
              {loc.label}
            </button>
          );
        })}
      </div>

      {/* Map Preview & Location Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
        <div className="lg:col-span-7 relative h-[300px] sm:h-[340px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
          <Image
            src={form.mapMode === "satellite" ? "/banner/price_trends.png" : "/temp_check_img2.jpg"}
            alt="Property Location Preview"
            fill
            sizes="(max-width: 1024px) 100vw, 60vw"
            className="object-cover"
          />

          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
            <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-[10px] font-bold text-slate-800 shadow-md whitespace-nowrap">
              {mapSummaryLabel || "Enter city & locality to preview pin"}
            </div>
            <div className="w-8 h-8 rounded-full bg-[#1865F2] text-white flex items-center justify-center border-2 border-white shadow-lg mt-1">
              <MapPin size={16} />
            </div>
          </div>

          <div className="absolute bottom-3 right-3 flex items-center rounded-xl bg-white/95 border border-slate-200 p-0.5 shadow-md text-xs font-semibold">
            <button
              type="button"
              onClick={() => onChange("mapMode", "map")}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                form.mapMode === "map" ? "bg-[#1865F2] text-white" : "text-slate-600"
              }`}
            >
              Map View
            </button>
            <button
              type="button"
              onClick={() => onChange("mapMode", "satellite")}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                form.mapMode === "satellite" ? "bg-[#1865F2] text-white" : "text-slate-600"
              }`}
            >
              Satellite View
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                City <span className="text-rose-500">*</span>
              </label>
              <select
                value={isListedCity ? form.selectedCity : "__custom__"}
                onChange={(e) => handleCitySelect(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white shadow-2xs"
              >
                {CITY_OPTIONS.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
                <option value="__custom__">Other City...</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                State <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.selectedState}
                onChange={(e) => onChange("selectedState", e.target.value)}
                placeholder="e.g. Uttar Pradesh"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white shadow-2xs"
              />
            </div>
          </div>

          {!isListedCity && (
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Custom City Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.selectedCity}
                onChange={(e) => onChange("selectedCity", e.target.value)}
                placeholder="Enter city name"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white shadow-2xs"
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Locality / Sector <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={form.selectedLocality}
              onChange={(e) => onChange("selectedLocality", e.target.value)}
              placeholder="e.g. Sector 150, Noida Extension"
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white shadow-2xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Tower / Block
              </label>
              <input
                type="text"
                value={form.towerBlock}
                onChange={(e) => onChange("towerBlock", e.target.value)}
                placeholder="e.g. Tower A"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white shadow-2xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Pin Code <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                maxLength={6}
                value={form.pinCode}
                onChange={(e) => onChange("pinCode", e.target.value.replace(/\D/g, ""))}
                placeholder="6-digit pincode"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] bg-white shadow-2xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Full Address (Optional)
            </label>
            <input
              type="text"
              value={form.fullAddress}
              onChange={(e) => onChange("fullAddress", e.target.value)}
              placeholder="House/Flat no., street, landmark"
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] shadow-2xs"
            />
          </div>

          <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 flex items-center gap-2.5">
            <MapPin size={18} className="text-[#1865F2] shrink-0" />
            <div>
              <h6 className="text-[11.5px] font-bold text-[#1865F2]">
                Verified Address Formatting
              </h6>
              <p className="text-[10px] text-slate-500">
                City, locality, and 6-digit pincode help buyers discover your listing accurately.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
