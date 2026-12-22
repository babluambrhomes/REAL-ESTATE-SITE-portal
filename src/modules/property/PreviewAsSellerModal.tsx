"use client";

import { useState } from "react";
import Image from "next/image";
import { X, Smartphone, Globe, Check, Info } from "lucide-react";

interface PreviewAsSellerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenPreview?: (mode: "desktop" | "mobile") => void;
  property?: {
    title: string;
    specs: string;
    price: string;
    views: string;
    leads: number;
    visits: number;
    image: string;
    status: string;
  };
}

export const PreviewAsSellerModal = ({
  isOpen,
  onClose,
  onOpenPreview,
  property = {
    title: "Selected Property",
    specs: "Property Listing",
    price: "Price on request",
    views: "0 Views",
    leads: 0,
    visits: 0,
    image: "/images/properties/tower-popular-figma.jpg",
    status: "ACTIVE",
  },
}: PreviewAsSellerModalProps) => {
  const [selectedMode, setSelectedMode] = useState<"desktop" | "mobile">("desktop");

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200 font-jakarta">
      <div className="relative w-full max-w-xl bg-white rounded-xl shadow-xl border border-slate-100 p-6 sm:p-7 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold text-[#0B132B]">
              Preview As Seller
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              See How Your Property Appears On The Roofin Portal And Explore Different View Option
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Mini Property Card */}
        <div className="flex items-center gap-4 p-3 rounded-xl border border-slate-200 bg-slate-50/50">
          <div className="relative w-28 h-20 rounded-lg overflow-hidden shrink-0 border border-slate-200">
            <Image
              src={property.image}
              alt={property.title}
              fill
              className="object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = "/images/properties/tower-popular-figma.jpg";
              }}
            />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-[#0B132B] truncate">
                {property.title}
              </h4>
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 text-[10px] font-bold shrink-0">
                {property.status}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">
              {property.specs}
            </p>
            <div className="flex items-center gap-4 mt-2 text-xs">
              <span className="font-extrabold text-[#1865F2]">{property.price}</span>
              <span className="text-[11px] text-slate-400">{property.views}</span>
              <span className="text-[11px] text-slate-400">{property.leads} Leads</span>
              <span className="text-[11px] text-slate-400">{property.visits} Visits</span>
            </div>
          </div>
        </div>

        {/* Mode Selector */}
        <div>
          <span className="block text-xs font-bold text-slate-800 mb-3">
            Choose Preview Mode
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* 1. Property Detail Page (Selected) */}
            <div
              onClick={() => setSelectedMode("desktop")}
              className={`p-4 rounded-xl border-2 transition-all cursor-pointer relative flex flex-col justify-between min-h-[120px] ${
                selectedMode === "desktop"
                  ? "border-[#1865F2] bg-blue-50/40 shadow-xs"
                  : "border-slate-200 hover:border-slate-300 bg-white"
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded-lg bg-blue-100/60 text-[#1865F2] flex items-center justify-center">
                  <Globe size={20} />
                </div>
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    selectedMode === "desktop"
                      ? "border-[#1865F2] bg-[#1865F2] text-white"
                      : "border-slate-300"
                  }`}
                >
                  {selectedMode === "desktop" && <Check size={12} strokeWidth={3} />}
                </div>
              </div>
              <div>
                <h5 className="text-xs font-bold text-[#0B132B]">Property Detail Page</h5>
                <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                  View the full property page as buyers see it.
                </p>
              </div>
            </div>

            {/* 2. Empty / Secondary slot */}
            <div
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 flex flex-col items-center justify-center text-center opacity-60"
            >
              <span className="text-[11px] font-medium text-slate-400">Desktop View</span>
            </div>

            {/* 3. Mobile View */}
            <div
              onClick={() => setSelectedMode("mobile")}
              className={`p-4 rounded-xl border-2 transition-all cursor-pointer relative flex flex-col justify-between min-h-[120px] ${
                selectedMode === "mobile"
                  ? "border-[#1865F2] bg-blue-50/40 shadow-xs"
                  : "border-slate-200 hover:border-slate-300 bg-white"
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded-lg bg-blue-100/60 text-[#1865F2] flex items-center justify-center">
                  <Smartphone size={20} />
                </div>
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    selectedMode === "mobile"
                      ? "border-[#1865F2] bg-[#1865F2] text-white"
                      : "border-slate-300"
                  }`}
                >
                  {selectedMode === "mobile" && <Check size={12} strokeWidth={3} />}
                </div>
              </div>
              <div>
                <h5 className="text-xs font-bold text-[#0B132B]">Mobile View</h5>
                <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                  Preview the mobile experience.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Live preview notice */}
        <div className="flex items-center gap-2 p-3 rounded-xl bg-blue-50/60 border border-blue-100 text-xs text-[#1865F2]">
          <Info size={15} className="shrink-0" />
          <span className="text-[11px] font-medium">
            This is a live preview. Changes you make in your listing will reflect here in real time.
          </span>
        </div>

        {/* Footer Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenPreview?.(selectedMode);
              onClose();
            }}
            className="px-6 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition-all cursor-pointer flex items-center gap-1.5 active:scale-98"
          >
            <span>Open Preview</span>
            <span>➔</span>
          </button>
        </div>
      </div>
    </div>
  );
};
