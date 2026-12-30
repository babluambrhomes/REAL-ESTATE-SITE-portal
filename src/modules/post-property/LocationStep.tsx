"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, MapPin, Search, X } from "lucide-react";
import toast from "react-hot-toast";
import { locationApi, type LocationSuggestionItem } from "@/modules/property/property.api";
import {
  CITY_COORDINATES,
  CITY_OPTIONS,
  CITY_TO_STATE,
  POPULAR_LOCATIONS,
  type PostPropertyFormState,
} from "./postProperty.constants";
import { PropertyLocationMap } from "./PropertyLocationMap";

interface LocationStepProps {
  form: PostPropertyFormState;
  onChange: <K extends keyof PostPropertyFormState>(key: K, value: PostPropertyFormState[K]) => void;
}

export function LocationStep({ form, onChange }: LocationStepProps) {
  const isListedCity = CITY_OPTIONS.includes(form.selectedCity);
  const [isSearchingMap, setIsSearchingMap] = useState(false);
  const [showAutocomplete, setShowAutocomplete] = useState(false);
  const trimmedSearch = form.locationSearch.trim();
  const [debouncedQuery, setDebouncedQuery] = useState("");

  useEffect(() => {
    if (trimmedSearch.length < 2) return;
    const timer = setTimeout(() => {
      setDebouncedQuery(trimmedSearch);
    }, 300);
    return () => clearTimeout(timer);
  }, [trimmedSearch]);

  const activeQuery = trimmedSearch.length >= 2 ? debouncedQuery : "";

  const { data: frequentSuggestions = [] } = useQuery<LocationSuggestionItem[]>({
    queryKey: ["locations", "suggestions"],
    staleTime: 1000 * 60 * 5,
    retry: 1,
    queryFn: async () => {
      try {
        const res = await locationApi.suggestions();
        return res?.data?.items ?? [];
      } catch {
        return [];
      }
    },
  });

  const { data: autocompleteItems = [], isFetching: isAutocompleteFetching } = useQuery<
    LocationSuggestionItem[]
  >({
    queryKey: ["locations", "autocomplete", activeQuery],
    enabled: activeQuery.length >= 2,
    staleTime: 1000 * 60 * 5,
    retry: false,
    queryFn: async () => {
      try {
        const res = await locationApi.autocomplete(activeQuery);
        return res?.data?.items ?? [];
      } catch {
        return [];
      }
    },
  });

  const cityCoords = CITY_COORDINATES[form.selectedCity] ?? { lat: 28.4744, lng: 77.504 };
  const latitude =
    typeof form.latitude === "number" && Number.isFinite(form.latitude)
      ? form.latitude
      : cityCoords.lat;
  const longitude =
    typeof form.longitude === "number" && Number.isFinite(form.longitude)
      ? form.longitude
      : cityCoords.lng;

  const applyLocationSuggestion = (item: LocationSuggestionItem) => {
    const locality =
      item.addressLine?.trim() ||
      item.formattedAddress.split(",")[0]?.trim() ||
      item.city?.trim() ||
      "";
    onChange("locationSearch", item.formattedAddress);
    if (locality) onChange("selectedLocality", locality);
    if (item.city?.trim()) onChange("selectedCity", item.city.trim());
    if (item.state?.trim()) onChange("selectedState", item.state.trim());
    if (item.pincode?.trim()) {
      const cleanPin = item.pincode.replace(/\D/g, "").slice(0, 6);
      if (cleanPin.length === 6) onChange("pinCode", cleanPin);
    }
    if (item.formattedAddress) onChange("fullAddress", item.formattedAddress);
    if (typeof item.latitude === "number" && Number.isFinite(item.latitude)) {
      onChange("latitude", item.latitude);
    }
    if (typeof item.longitude === "number" && Number.isFinite(item.longitude)) {
      onChange("longitude", item.longitude);
    }
    setShowAutocomplete(false);
  };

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
    const coords = CITY_COORDINATES[cityValue];
    if (coords) {
      onChange("latitude", coords.lat);
      onChange("longitude", coords.lng);
    }
  };

  const handlePopularLocationClick = (loc: (typeof POPULAR_LOCATIONS)[number]) => {
    onChange("locationSearch", `${loc.label}, ${loc.city}, ${loc.state}`);
    onChange("selectedLocality", loc.label);
    onChange("selectedCity", loc.city);
    onChange("selectedState", loc.state);
    onChange("latitude", loc.lat);
    onChange("longitude", loc.lng);
  };

  const handleLocateSearch = async () => {
    const query = form.locationSearch.trim() || [form.selectedLocality, form.selectedCity, form.selectedState].filter(Boolean).join(", ");
    if (!query) return;

    setIsSearchingMap(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=1&countrycodes=in&q=${encodeURIComponent(query)}`
      );
      const data = (await res.json()) as Array<{
        lat?: string;
        lon?: string;
        display_name?: string;
        address?: {
          suburb?: string;
          neighbourhood?: string;
          residential?: string;
          road?: string;
          city?: string;
          town?: string;
          village?: string;
          state_district?: string;
          state?: string;
          postcode?: string;
        };
      }>;
      const first = data?.[0];
      if (!first?.lat || !first?.lon) {
        toast.error("Location not found on map. Click map directly to place pin.");
        return;
      }
      onChange("latitude", Number(first.lat));
      onChange("longitude", Number(first.lon));
      const addr = first.address;
      if (addr) {
        const resolvedCity = addr.city || addr.town || addr.state_district || addr.village;
        const resolvedLocality = addr.suburb || addr.neighbourhood || addr.residential || addr.road;
        const cleanPostcode = addr.postcode?.replace(/\D/g, "").slice(0, 6);
        if (resolvedCity) onChange("selectedCity", resolvedCity);
        if (addr.state) onChange("selectedState", addr.state);
        if (resolvedLocality) onChange("selectedLocality", resolvedLocality);
        if (cleanPostcode && cleanPostcode.length === 6) onChange("pinCode", cleanPostcode);
      }
      toast.success("Pinned location on map!");
    } catch {
      toast.error("Could not search location right now.");
    } finally {
      setIsSearchingMap(false);
    }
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
          Where is your property located? Search, drag, or click the map pin to set the exact coordinates.
        </p>
      </div>

      {/* Location Search Box with Backend Geoapify Autocomplete */}
      <div className="relative">
        <div className="relative flex items-center border border-slate-200 rounded-xl pl-4 pr-2 py-2 bg-white shadow-2xs focus-within:border-[#1865F2] gap-2">
          <Search size={16} className="text-slate-400 shrink-0" />
          <input
            type="text"
            value={form.locationSearch}
            onFocus={() => setShowAutocomplete(true)}
            onBlur={() => setTimeout(() => setShowAutocomplete(false), 180)}
            onChange={(e) => {
              onChange("locationSearch", e.target.value);
              setShowAutocomplete(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (autocompleteItems[0]) {
                  applyLocationSuggestion(autocompleteItems[0]);
                } else {
                  void handleLocateSearch();
                }
              }
            }}
            placeholder="Search locality, landmark, or sector (min 2 chars for live suggestions)"
            className="w-full text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
          {form.locationSearch && (
            <button
              type="button"
              onClick={() => {
                onChange("locationSearch", "");
                setShowAutocomplete(false);
              }}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={15} />
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleLocateSearch()}
            disabled={isSearchingMap}
            className="px-3 py-1.5 rounded-lg bg-[#EAF2FF] hover:bg-blue-100 text-[#1865F2] text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-50"
          >
            {isSearchingMap ? <Loader2 size={12} className="animate-spin" /> : <MapPin size={12} />}
            <span>Pin</span>
          </button>
        </div>

        {showAutocomplete &&
          activeQuery.length >= 2 &&
          (isAutocompleteFetching || autocompleteItems.length > 0) && (
            <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden max-h-64 overflow-y-auto">
              {isAutocompleteFetching ? (
                <div className="px-4 py-3 text-xs text-slate-500 flex items-center gap-2">
                  <Loader2 size={13} className="animate-spin text-[#1865F2]" />
                  <span>Searching matching locations...</span>
                </div>
              ) : (
                autocompleteItems.map((item) => (
                  <button
                    key={item.id || item.providerPlaceId || item.formattedAddress}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      applyLocationSuggestion(item);
                    }}
                    className="w-full px-4 py-2.5 text-left hover:bg-blue-50/60 border-b border-slate-100 last:border-b-0 flex items-start gap-2.5 cursor-pointer transition-colors"
                  >
                    <MapPin size={14} className="text-[#1865F2] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800 truncate">
                        {item.formattedAddress}
                      </p>
                      <p className="text-[10.5px] text-slate-500 truncate">
                        {[item.city, item.state, item.pincode].filter(Boolean).join(" • ")}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
      </div>

      {/* Popular Locations (Backend Suggestions + Static Fallbacks) */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
        <span className="text-[11px] text-slate-400 font-medium shrink-0">
          Popular locations
        </span>
        {frequentSuggestions.length > 0
          ? frequentSuggestions.map((loc) => {
              const pillLabel = loc.addressLine || loc.city || loc.formattedAddress;
              const isSelected =
                form.locationSearch.toLowerCase() === loc.formattedAddress.toLowerCase();
              return (
                <button
                  key={loc.id || loc.formattedAddress}
                  type="button"
                  onClick={() => applyLocationSuggestion(loc)}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium border transition-colors shrink-0 cursor-pointer ${
                    isSelected
                      ? "bg-[#1865F2] text-white border-[#1865F2]"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  {pillLabel}
                </button>
              );
            })
          : POPULAR_LOCATIONS.map((loc) => {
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

      {/* Interactive MapLibre Map Preview & Location Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
        <div className="lg:col-span-7 relative h-[320px] sm:h-[360px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
          <PropertyLocationMap
            latitude={latitude}
            longitude={longitude}
            mapMode={form.mapMode}
            label={mapSummaryLabel}
            onChangeCoordinates={(lat, lng) => {
              onChange("latitude", lat);
              onChange("longitude", lng);
            }}
            onChangeMapMode={(mode) => onChange("mapMode", mode)}
          />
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
                {!isListedCity && form.selectedCity && (
                  <option value={form.selectedCity}>{form.selectedCity}</option>
                )}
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
