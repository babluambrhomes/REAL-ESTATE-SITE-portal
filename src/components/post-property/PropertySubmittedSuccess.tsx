"use client";

import Image from "next/image";
import { Check } from "lucide-react";

interface PropertySubmittedSuccessProps {
  isEditMode: boolean;
  onGoToProperties: () => void;
  onPostAnother: () => void;
}

const SUBMISSION_STAGES = [
  { label: "Submitted", status: "done" },
  { label: "Verification", status: "active" },
  { label: "Approved", status: "pending" },
  { label: "Live", status: "pending" },
] as const;

export function PropertySubmittedSuccess({
  isEditMode,
  onGoToProperties,
  onPostAnother,
}: PropertySubmittedSuccessProps) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-8 sm:p-12 shadow-sm text-center space-y-8 animate-in fade-in zoom-in-95 duration-300">
      <div className="relative w-72 sm:w-84 h-64 sm:h-76 mx-auto">
        <Image
          src="/icon/status/submit.svg"
          alt="Property Submitted Successfully"
          fill
          sizes="340px"
          unoptimized
          className="object-contain"
          priority
        />
      </div>

      <div className="space-y-1.5">
        <h2 className="text-[26px] sm:text-[30px] font-black text-[#0B132B] tracking-tight">
          {isEditMode ? "Property Updated!" : "Property Submitted!"}
        </h2>
        <p className="text-xs sm:text-[14px] text-slate-500 font-medium">
          {isEditMode
            ? "Your property listing changes have been saved successfully."
            : "Your property has been submitted successfully and is under review."}
        </p>
      </div>

      <div className="max-w-md mx-auto flex items-center justify-between relative py-2">
        {SUBMISSION_STAGES.map((stage) => (
          <div key={stage.label} className="flex flex-col items-center relative z-10">
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${
                stage.status === "done"
                  ? "bg-[#00A859] text-white shadow-xs"
                  : stage.status === "active"
                    ? "bg-[#1865F2] text-white shadow-xs"
                    : "bg-slate-200 text-slate-400"
              }`}
            >
              <Check size={16} strokeWidth={3} />
            </div>
            <span className="text-[11px] font-bold text-slate-700 mt-2">
              {stage.label}
            </span>
          </div>
        ))}
        <div className="absolute top-[26px] inset-x-8 h-1 bg-slate-200 -z-0">
          <div className="h-full bg-gradient-to-r from-[#00A859] to-[#1865F2] w-1/3" />
        </div>
      </div>

      <div className="max-w-xl mx-auto rounded-2xl bg-[#E6F9F0] border border-[#B3F0D2] p-4 flex items-center gap-3.5 text-left">
        <div className="w-8 h-8 rounded-full bg-[#00A859] text-white flex items-center justify-center shrink-0">
          <Check size={18} strokeWidth={3} />
        </div>
        <p className="text-xs font-semibold text-slate-800 leading-snug">
          We usually review and approve listings within 24 hours. You will be notified once your
          property goes live.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
        <button
          type="button"
          onClick={onGoToProperties}
          className="px-7 py-3 rounded-xl border border-[#1865F2] text-[#1865F2] bg-white hover:bg-blue-50 font-bold text-xs transition-all shadow-2xs cursor-pointer"
        >
          Go to My Properties
        </button>

        <button
          type="button"
          onClick={onPostAnother}
          className="px-8 py-3 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs transition-all shadow-sm cursor-pointer active:scale-98"
        >
          Post Another Property
        </button>
      </div>
    </div>
  );
}
