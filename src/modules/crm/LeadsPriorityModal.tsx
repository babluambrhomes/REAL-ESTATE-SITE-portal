"use client";

import { useState } from "react";
import Image from "next/image";
import { X, Phone } from "lucide-react";

interface LeadsPriorityModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead?: {
    name: string;
    phone: string;
    priority: "Hot" | "Warm" | "Cold" | "Medium";
    avatar?: string;
  };
  currentPriority?: string;
  onSave?: (newPriority: string) => void;
  onSelectPriority?: (newPriority: string) => void;
}

export const LeadsPriorityModal = ({
  isOpen,
  onClose,
  lead = {
    name: "Selected Lead",
    phone: "",
    priority: "Hot",
  },
  currentPriority,
  onSave,
  onSelectPriority,
}: LeadsPriorityModalProps) => {
  const [manualPriority, setManualPriority] = useState<string | null>(null);
  const priority = manualPriority ?? currentPriority ?? lead.priority ?? "Hot";

  if (!isOpen) return null;

  const PRIORITY_OPTIONS = [
    {
      id: "Hot",
      label: "Hot",
      icon: "🔥",
      desc: "High intention to buy/rent(0-30 Days)",
      activeCard: "border-[#FECDD3] bg-[#FFF1F2]",
      badgeColor: "bg-[#FFDCE0] text-[#E11D48]",
    },
    {
      id: "Warm",
      label: "Warm",
      icon: "🌡️",
      desc: "Moderate interest (1-3 Month)",
      activeCard: "border-[#FDE68A] bg-[#FEFCE8]",
      badgeColor: "bg-[#FEF3C7] text-[#D97706]",
    },
    {
      id: "Cold",
      label: "Cold",
      icon: "❄️",
      desc: "Moderate interest (1-3 Month)",
      activeCard: "border-[#DDD6FE] bg-[#F5F3FF]",
      badgeColor: "bg-[#EDE9FE] text-[#7C3AED]",
    },
    {
      id: "Medium",
      label: "Medium",
      icon: "📊",
      desc: "Moderate interest (1-3 Month)",
      activeCard: "border-[#BFDBFE] bg-[#EFF6FF]",
      badgeColor: "bg-[#DBEAFE] text-[#2563EB]",
    },
  ];

  const handleClose = () => {
    setManualPriority(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200 font-jakarta">
      <div className="relative w-full max-w-[440px] bg-white rounded-2xl shadow-2xl border border-slate-100 p-6 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="text-[19px] font-bold text-[#0B132B] tracking-tight">
            Leads Priority
          </h3>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="w-6 h-6 rounded-full bg-[#0B132B] hover:bg-slate-800 flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <X size={13} strokeWidth={2.5} />
          </button>
        </div>

        {/* Lead Identity */}
        <div className="flex items-center gap-3 pb-3.5 border-b border-slate-100">
          {lead.avatar ? (
            <div className="relative w-11 h-11 rounded-full overflow-hidden border border-slate-200 shrink-0">
              <Image
                src={lead.avatar}
                alt={lead.name}
                fill
                className="object-cover"
              />
            </div>
          ) : (
            <div className="w-11 h-11 rounded-full bg-[#EBF2FF] text-[#1865F2] font-bold text-sm flex items-center justify-center shrink-0">
              {(lead.name?.[0] || "L").toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h4 className="text-[13px] font-bold text-[#0B132B] truncate">
              {lead.name}
            </h4>
            {lead.phone ? (
              <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                <Phone size={10} className="text-slate-400 shrink-0" />
                <span>{lead.phone}</span>
              </p>
            ) : null}
          </div>
        </div>

        {/* Priority Options */}
        <div>
          <span className="block text-[12px] font-semibold text-[#0B132B] mb-2.5">
            Lead Priority (Customer Interest)
          </span>

          <div className="space-y-2.5">
            {PRIORITY_OPTIONS.map((opt) => {
              const isSelected = priority.toLowerCase() === opt.id.toLowerCase();
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setManualPriority(opt.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl border transition-all cursor-pointer flex items-center gap-3 ${
                    isSelected
                      ? opt.activeCard
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full border-[1.5px] flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? "border-[#1865F2] bg-white"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {isSelected && (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#1865F2]" />
                    )}
                  </span>

                  <span
                    className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 ${opt.badgeColor}`}
                  >
                    <span className="text-[11px] leading-none">{opt.icon}</span>
                    <span>{opt.label}</span>
                  </span>

                  <span className="text-[11.5px] text-slate-700 font-medium truncate">
                    {opt.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleClose}
            className="w-[106px] h-9 rounded-lg border border-slate-200 hover:bg-slate-50 text-[12px] font-semibold text-[#0B132B] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSave?.(priority);
              onSelectPriority?.(priority);
              setManualPriority(null);
              onClose();
            }}
            className="w-[116px] h-9 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white font-semibold text-[12px] shadow-xs transition-all cursor-pointer"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};
