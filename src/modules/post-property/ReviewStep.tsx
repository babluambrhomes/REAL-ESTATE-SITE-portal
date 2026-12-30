"use client";

import { useState } from "react";
import { formatPriceInr } from "@/modules/property/property.helpers";
import {
  ALL_HIGHLIGHTS,
  POPULAR_KEYWORDS,
  type PostPropertyFormState,
  type PropertyDomainType,
  type UploadedMediaFile,
  type UploadedPhotoItem,
} from "./postProperty.constants";
import { isResidentialDomain, parseNumericValue } from "./postProperty.helpers";
import { AmenitiesStep } from "./AmenitiesStep";
import { BasicStep } from "./BasicStep";
import { DetailsStep } from "./DetailsStep";
import { LocationStep } from "./LocationStep";
import { MediaStep } from "./MediaStep";
import { PriceStep } from "./PriceStep";

interface ReviewStepProps {
  form: PostPropertyFormState;
  listedUserName: string;
  isEditMode: boolean;
  uploadedPhotos: UploadedPhotoItem[];
  selectedPhotoId: string;
  uploadedVideo: UploadedMediaFile | null;
  uploadedTour: UploadedMediaFile | null;
  uploadedFloorPlan: UploadedMediaFile | null;
  uploadedBrochure: UploadedMediaFile | null;
  onChange: <K extends keyof PostPropertyFormState>(key: K, value: PostPropertyFormState[K]) => void;
  onDomainChange: (domain: PropertyDomainType) => void;
  onListingTypeChange?: (listingType: string) => void;
  onTransactionTypeChange?: (transactionType: string) => void;
  onSelectPhoto: (id: string) => void;
  onTriggerPhotoUpload: () => void;
  onDropPhotos: (files: FileList) => void;
  onReorderPhotos: (fromId: string, toId: string) => void;
  onRemovePhoto: (id: string) => void;
  onSetCoverPhoto: (id: string) => void;
  onTriggerReplacePhoto: (id: string) => void;
  onUpdatePhotoTag: (id: string, tag: string) => void;
  onTriggerVideoUpload: () => void;
  onRemoveVideo: () => void;
  onTriggerTourUpload: () => void;
  onRemoveTour: () => void;
  onTriggerFloorPlanUpload: () => void;
  onRemoveFloorPlan: () => void;
  onTriggerBrochureUpload: () => void;
}

export function ReviewStep({
  form,
  listedUserName,
  isEditMode,
  uploadedPhotos,
  selectedPhotoId,
  uploadedVideo,
  uploadedTour,
  uploadedFloorPlan,
  uploadedBrochure,
  onChange,
  onDomainChange,
  onListingTypeChange,
  onTransactionTypeChange,
  onSelectPhoto,
  onTriggerPhotoUpload,
  onDropPhotos,
  onReorderPhotos,
  onRemovePhoto,
  onSetCoverPhoto,
  onTriggerReplacePhoto,
  onUpdatePhotoTag,
  onTriggerVideoUpload,
  onRemoveVideo,
  onTriggerTourUpload,
  onRemoveTour,
  onTriggerFloorPlanUpload,
  onRemoveFloorPlan,
  onTriggerBrochureUpload,
}: ReviewStepProps) {
  const [customHighlight, setCustomHighlight] = useState("");
  const [customKeyword, setCustomKeyword] = useState("");

  const toggleHighlight = (item: string) => {
    const exists = form.propertyHighlights.includes(item);
    onChange(
      "propertyHighlights",
      exists
        ? form.propertyHighlights.filter((h) => h !== item)
        : [...form.propertyHighlights, item]
    );
  };

  const handleAddCustomHighlight = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customHighlight.trim();
    if (!trimmed) return;
    if (!form.propertyHighlights.includes(trimmed)) {
      onChange("propertyHighlights", [...form.propertyHighlights, trimmed]);
    }
    setCustomHighlight("");
  };

  const toggleKeyword = (item: string) => {
    const exists = form.seoKeywords.includes(item);
    onChange(
      "seoKeywords",
      exists ? form.seoKeywords.filter((k) => k !== item) : [...form.seoKeywords, item]
    );
  };

  const handleAddCustomKeyword = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customKeyword.trim();
    if (!trimmed) return;
    if (!form.seoKeywords.includes(trimmed)) {
      onChange("seoKeywords", [...form.seoKeywords, trimmed]);
    }
    setCustomKeyword("");
  };

  const activePrice = form.propertyCategory === "Sell" ? form.totalPrice : form.monthlyRent;
  const formattedPrice = formatPriceInr(parseNumericValue(activePrice));
  const titlePrefix = isResidentialDomain(form) ? `${form.bhk} ` : "";

  return (
    <div className="space-y-6">
      {/* Live Listing Summary Header */}
      <div className="rounded-2xl border border-blue-200 bg-gradient-to-r from-[#EAF2FF] to-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-white text-[#1865F2] text-[10.5px] font-bold border border-blue-200 mb-1.5">
            {form.propertyCategory} • {form.propertyType === "All" ? form.selectedSubtype : form.propertyType}
          </span>
          <h3 className="text-[18px] font-bold text-[#0B132B]">
            {titlePrefix}
            {form.selectedSubtype} in {form.societyName || form.selectedLocality || "Your Project"}
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            {[form.selectedLocality, form.selectedCity, form.selectedState, form.pinCode]
              .filter(Boolean)
              .join(", ")}
          </p>
        </div>

        <div className="text-left sm:text-right shrink-0">
          <span className="block text-[10.5px] font-semibold text-slate-500 uppercase">
            {form.propertyCategory === "Sell" ? "Expected Price" : "Monthly Rent"}
          </span>
          <span className="text-[20px] font-black text-[#1865F2]">{formattedPrice}</span>
          {form.builtUpArea && (
            <span className="block text-[11px] text-slate-500">{form.builtUpArea} sq.ft</span>
          )}
        </div>
      </div>

      {/* Property Highlights */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-3">
        <h4 className="text-[13.5px] font-bold text-[#1865F2] border-l-2 border-[#1865F2] pl-2">
          Property Highlights
        </h4>
        <p className="text-xs text-slate-500">
          Select or add key highlights that make your property stand out
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {Array.from(new Set([...ALL_HIGHLIGHTS, ...form.propertyHighlights])).map((h) => {
            const isSelected = form.propertyHighlights.includes(h);
            return (
              <button
                key={h}
                type="button"
                onClick={() => toggleHighlight(h)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? "bg-[#1865F2] text-white border-[#1865F2] shadow-2xs"
                    : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                }`}
              >
                <span>{isSelected ? "✓" : "+"}</span>
                <span>{h}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleAddCustomHighlight} className="flex items-center gap-2 max-w-md pt-2">
          <input
            type="text"
            value={customHighlight}
            onChange={(e) => setCustomHighlight(e.target.value)}
            placeholder="Add custom highlight (e.g. Club Facing)"
            className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2]"
          />
          <button
            type="submit"
            className="px-4 h-9 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors shrink-0 cursor-pointer"
          >
            ADD
          </button>
        </form>
      </div>

      {/* SEO Keywords */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
        <div>
          <h4 className="text-[13.5px] font-bold text-[#1865F2] border-l-2 border-[#1865F2] pl-2">
            SEO Keywords
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Add relevant keywords to help buyers discover your property in search
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">
              Popular Keywords
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {Array.from(new Set([...POPULAR_KEYWORDS, ...form.seoKeywords])).map((kw) => {
                const isSelected = form.seoKeywords.includes(kw);
                return (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => toggleKeyword(kw)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${
                      isSelected
                        ? "bg-[#1865F2] text-white border-[#1865F2]"
                        : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <span>{isSelected ? "✓" : "+"}</span>
                    <span>{kw}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-50/70 p-3.5 rounded-2xl border border-slate-200/80 space-y-2">
            <span className="text-xs font-bold text-[#0B132B]">Add custom keywords</span>
            <form onSubmit={handleAddCustomKeyword} className="flex items-center gap-2">
              <input
                type="text"
                value={customKeyword}
                onChange={(e) => setCustomKeyword(e.target.value)}
                placeholder="Type keyword and press Enter"
                className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2]"
              />
              <button
                type="submit"
                className="px-4 h-9 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors shrink-0 cursor-pointer"
              >
                ADD
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Main Preview Header */}
      <div className="pt-2">
        <h3 className="text-[19px] font-bold text-[#0B132B]">7. Full Listing Review</h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Review or fine-tune any section below before publishing your listing.
        </p>
      </div>

      <BasicStep
        form={form}
        listedUserName={listedUserName}
        isEditMode={isEditMode}
        isReviewMode
        onChange={onChange}
        onDomainChange={onDomainChange}
        onListingTypeChange={onListingTypeChange}
        onTransactionTypeChange={onTransactionTypeChange}
      />

      <LocationStep form={form} onChange={onChange} />

      <DetailsStep form={form} onChange={onChange} />

      <PriceStep form={form} onChange={onChange} />

      <AmenitiesStep form={form} showMarketOutlook onChange={onChange} />

      <MediaStep
        form={form}
        onChange={onChange}
        uploadedPhotos={uploadedPhotos}
        selectedPhotoId={selectedPhotoId}
        uploadedVideo={uploadedVideo}
        uploadedTour={uploadedTour}
        uploadedFloorPlan={uploadedFloorPlan}
        uploadedBrochure={uploadedBrochure}
        showExtendedMedia
        onSelectPhoto={onSelectPhoto}
        onTriggerPhotoUpload={onTriggerPhotoUpload}
        onDropPhotos={onDropPhotos}
        onReorderPhotos={onReorderPhotos}
        onRemovePhoto={onRemovePhoto}
        onSetCoverPhoto={onSetCoverPhoto}
        onTriggerReplacePhoto={onTriggerReplacePhoto}
        onUpdatePhotoTag={onUpdatePhotoTag}
        onTriggerVideoUpload={onTriggerVideoUpload}
        onRemoveVideo={onRemoveVideo}
        onTriggerTourUpload={onTriggerTourUpload}
        onRemoveTour={onRemoveTour}
        onTriggerFloorPlanUpload={onTriggerFloorPlanUpload}
        onRemoveFloorPlan={onRemoveFloorPlan}
        onTriggerBrochureUpload={onTriggerBrochureUpload}
      />
    </div>
  );
}
