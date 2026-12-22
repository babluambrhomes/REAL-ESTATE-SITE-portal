"use client";

import { ListFilter, Search } from "lucide-react";
import type { CrmLeadFilters, CrmLeadRow } from "@/modules/crm/crm.service";

interface CrmLeadsFiltersProps {
  leads: CrmLeadRow[];
  filters: CrmLeadFilters;
  isOrganization: boolean;
  canUpdateLead: boolean;
  selectedCount: number;
  onChangeFilter: <K extends keyof CrmLeadFilters>(key: K, value: CrmLeadFilters[K]) => void;
  onTabSelect: (tabLabel: string) => void;
  onOpenBulkAssign: () => void;
  onResetFilters: () => void;
}

export function CrmLeadsFilters({
  leads,
  filters,
  isOrganization,
  canUpdateLead,
  selectedCount,
  onChangeFilter,
  onTabSelect,
  onOpenBulkAssign,
  onResetFilters,
}: CrmLeadsFiltersProps) {
  const tabs = [
    { label: "All Leads", count: leads.length },
    { label: "New", count: leads.filter((l) => l.status === "New").length },
    { label: "Contacted", count: leads.filter((l) => l.status === "Contacted").length },
    { label: "Site Visit", count: leads.filter((l) => l.status === "Site Visit").length },
    { label: "Negotiation", count: leads.filter((l) => l.status === "Negotiation").length },
    { label: "Converted", count: leads.filter((l) => l.status === "Converted").length },
    {
      label: "Not Respond",
      count: leads.filter((l) => l.status === "Not Respond" || l.status === "0 Respond").length,
    },
  ];

  const locationOptions = Array.from(new Set(leads.map((l) => l.location).filter(Boolean)));

  return (
    <>
      <div className="rounded-xl border border-slate-200/80 bg-white p-2.5 shadow-2xs flex items-center gap-2 overflow-x-auto no-scrollbar">
        {tabs.map((tab) => {
          const isActive = filters.activeTab === tab.label;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => onTabSelect(tab.label)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-all shrink-0 cursor-pointer flex items-center gap-2 ${
                isActive
                  ? "bg-white text-[#1865F2] border-[#1865F2] shadow-2xs font-bold"
                  : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                  isActive ? "bg-[#EAF2FF] text-[#1865F2]" : "bg-slate-100 text-slate-600"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="p-3.5 border-b border-slate-100 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[240px]">
          <Search
            size={14}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            placeholder="Search leads by name , phone, location or property"
            value={filters.searchVal}
            onChange={(e) => onChangeFilter("searchVal", e.target.value)}
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-[#F8FAFC] text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#1865F2]"
          />
        </div>

        <select
          value={filters.propertyType}
          onChange={(e) => onChangeFilter("propertyType", e.target.value)}
          className="h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white cursor-pointer focus:outline-none focus:border-[#1865F2]"
        >
          <option value="Property Type">Property Type</option>
          <option value="Apartment">Apartment</option>
          <option value="House">House / Villa</option>
          <option value="Commercial">Commercial</option>
          <option value="Plot">Plot / Land</option>
        </select>

        <select
          value={filters.location}
          onChange={(e) => onChangeFilter("location", e.target.value)}
          className="h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white cursor-pointer focus:outline-none focus:border-[#1865F2]"
        >
          <option value="Location">Location</option>
          {locationOptions.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>

        <select
          value={filters.status}
          onChange={(e) => onChangeFilter("status", e.target.value)}
          className="h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white cursor-pointer focus:outline-none focus:border-[#1865F2]"
        >
          <option value="Status">Status</option>
          <option value="New">New</option>
          <option value="Contacted">Contacted</option>
          <option value="Site Visit">Site Visit</option>
          <option value="Negotiation">Negotiation</option>
          <option value="Converted">Converted</option>
          <option value="Not Respond">Not Respond</option>
        </select>

        <select
          value={filters.priority}
          onChange={(e) => onChangeFilter("priority", e.target.value)}
          className="h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white cursor-pointer focus:outline-none focus:border-[#1865F2]"
        >
          <option value="Priority">Priority</option>
          <option value="Hot">Hot</option>
          <option value="Warm">Warm</option>
          <option value="Cold">Cold</option>
          <option value="Medium">Medium</option>
        </select>

        <select
          value={filters.lastActive}
          onChange={(e) => onChangeFilter("lastActive", e.target.value)}
          className="h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white cursor-pointer focus:outline-none focus:border-[#1865F2]"
        >
          <option value="Last Active">Last Active</option>
          <option value="Today">Today</option>
          <option value="Yesterday">Yesterday</option>
          <option value="Last 7 Days">Last 7 Days</option>
        </select>

        <select
          value={filters.followUp}
          onChange={(e) => onChangeFilter("followUp", e.target.value)}
          className="h-9 px-3 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white cursor-pointer focus:outline-none focus:border-[#1865F2]"
        >
          <option value="Follow Up">Follow Up</option>
          <option value="Today">Today</option>
          <option value="Tomorrow">Tomorrow</option>
          <option value="Pending">Pending</option>
        </select>

        {(isOrganization || selectedCount > 0) && canUpdateLead && (
          <button
            type="button"
            onClick={onOpenBulkAssign}
            className="h-9 px-3.5 rounded-lg border border-slate-200 hover:border-[#BFDBFE] text-xs font-semibold text-slate-700 hover:text-[#1865F2] bg-white hover:bg-[#EAF2FF]/60 transition-colors cursor-pointer whitespace-nowrap"
          >
            {selectedCount > 0 ? `Bulk Assign (${selectedCount})` : "Bulk Assign"}
          </button>
        )}

        <button
          type="button"
          onClick={onResetFilters}
          className="w-9 h-9 rounded-lg bg-[#EAF2FF] text-[#1865F2] hover:bg-blue-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          title="Reset all filters"
        >
          <ListFilter size={15} />
        </button>
      </div>
    </>
  );
}
