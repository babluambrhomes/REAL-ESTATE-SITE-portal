"use client";

import { Ban, CheckCircle2, Filter, MapPin, Users } from "lucide-react";
import type { CrmLeadStats } from "@/modules/crm/crm.service";

interface CrmLeadsStatsProps {
  stats: CrmLeadStats;
}

export function CrmLeadsStats({ stats }: CrmLeadsStatsProps) {
  const cards = [
    {
      label: "Total Leads",
      value: stats.total,
      bg: "bg-[#EAF2FF]",
      icon: <Users size={20} className="text-[#1865F2]" />,
      extraClass: "",
    },
    {
      label: "New Leads",
      value: stats.new,
      bg: "bg-[#F5EEFF]",
      icon: <Filter size={20} className="text-[#9333EA]" />,
      extraClass: "",
    },
    {
      label: "Site Visit",
      value: stats.siteVisit,
      bg: "bg-[#E6F8F0]",
      icon: <MapPin size={20} className="text-[#00B887]" />,
      extraClass: "",
    },
    {
      label: "Conversions",
      value: stats.converted,
      bg: "bg-[#FFF0ED]",
      icon: <CheckCircle2 size={20} className="text-[#EF4444]" />,
      extraClass: "",
    },
    {
      label: "Cancelled",
      value: stats.cancelled,
      bg: "bg-[#FDF2F8]",
      icon: <Ban size={20} className="text-[#EC4899]" />,
      extraClass: "col-span-2 sm:col-span-1",
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className={`rounded-xl border border-slate-200/80 bg-white p-4.5 shadow-2xs flex items-center gap-3.5 ${card.extraClass}`}
        >
          <div className={`w-11 h-11 rounded-xl ${card.bg} flex items-center justify-center shrink-0`}>
            {card.icon}
          </div>
          <div>
            <span className="text-[22px] font-black text-[#0B132B] block tracking-tight leading-tight">
              {card.value}
            </span>
            <span className="text-[11px] font-semibold text-slate-400">{card.label}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
