"use client";

import { useState } from "react";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { organizationApi } from "@/modules/organization/organization.api";
import { usePermissions } from "@/helpers/usePermissions";
import { X, Check, Search, PlusCircle } from "lucide-react";

export interface BulkAssignLeadItem {
  id: string;
  no?: string;
  name: string;
  initials?: string;
  phone?: string;
  lastActive?: string;
  propertyImage?: string;
  property?: string;
  project?: string;
  price?: string;
  location?: string;
  priority?: "Hot" | "Warm" | "Cold" | "Medium" | string;
  rawCreatedAt?: string;
}

export interface BulkAssignPayload {
  leadsCount: number;
  assignmentType: "equal" | "custom";
  selectedMembers: string[];
  selectedMemberIds: string[];
  selectedLeadIds?: string[];
  customCounts?: Record<string, number>;
  note: string;
}

interface BulkAssignLeadsModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedLeadCount?: number;
  selectedCount?: number;
  availableLeads?: BulkAssignLeadItem[];
  initialSelectedLeadIds?: string[];
  onAssign?: (data: BulkAssignPayload) => void;
}

const LEAD_AVATAR_PILL_STYLES = [
  "bg-[#DCFCE7] text-[#15803D]",
  "bg-[#FFE4E6] text-[#BE123C]",
  "bg-[#E0F2FE] text-[#0369A1]",
  "bg-[#F3E8FF] text-[#7E22CE]",
  "bg-[#FEF3C7] text-[#B45309]",
];

const PRIORITY_BADGE_MAP: Record<string, { label: string; icon: string; cls: string }> = {
  Hot: { label: "Hot", icon: "🔥", cls: "bg-[#FFE4E6] text-[#E11D48]" },
  Warm: { label: "Warm", icon: "🌡️", cls: "bg-[#FEF3C7] text-[#D97706]" },
  Cold: { label: "Cold", icon: "❄️", cls: "bg-[#EDE9FE] text-[#7C3AED]" },
  Medium: { label: "Medium", icon: "📊", cls: "bg-[#DBEAFE] text-[#2563EB]" },
};

export const BulkAssignLeadsModal = ({
  isOpen,
  onClose,
  selectedLeadCount = 1,
  selectedCount,
  availableLeads = [],
  initialSelectedLeadIds = [],
  onAssign,
}: BulkAssignLeadsModalProps) => {
  const { organizationId } = usePermissions();
  const [selectLeadsOpen, setSelectLeadsOpen] = useState(false);
  const [leadSearch, setLeadSearch] = useState("");
  const [leadPropertyFilter, setLeadPropertyFilter] = useState("All");
  const [leadLocationFilter, setLeadLocationFilter] = useState("All");
  const [leadPriorityFilter, setLeadPriorityFilter] = useState("All");
  const [leadDateFilter, setLeadDateFilter] = useState("All");
  const [manualSelectedLeadIds, setManualSelectedLeadIds] = useState<string[] | null>(null);

  const [assignmentType, setAssignmentType] = useState<"equal" | "custom">("equal");
  const [manualMembers, setManualMembers] = useState<string[] | null>(null);
  const [memberSearch, setMemberSearch] = useState("");
  const [customCounts, setCustomCounts] = useState<Record<string, number>>({});
  const [note, setNote] = useState("");
  const [notifyInApp, setNotifyInApp] = useState(true);
  const [notifyWhatsapp, setNotifyWhatsapp] = useState(true);
  const [notifyEmail, setNotifyEmail] = useState(false);

  const { data: orgMembers = [] } = useQuery<Array<{ id?: string; name: string; avatar: string }>>({
    queryKey: ["modal-org-members", organizationId],
    enabled: isOpen && Boolean(organizationId),
    queryFn: async () => {
      const res = (await organizationApi.listMembers(organizationId as string)) as {
        data?: Array<{
          id?: string;
          user?: { fullName?: string; name?: string; email?: string; person?: { firstName?: string; lastName?: string } };
          fullName?: string;
          email?: string;
        }>;
      };
      const list = Array.isArray(res?.data) ? res.data : [];
      return list
        .map((m) => {
          const personName = [m.user?.person?.firstName, m.user?.person?.lastName]
            .filter(Boolean)
            .join(" ");
          const name =
            personName || m.user?.fullName || m.user?.name || m.fullName || m.user?.email || m.email || "";
          return {
            id: m.id,
            name: name.trim(),
            avatar: (name.trim()[0] || "M").toUpperCase(),
          };
        })
        .filter((m) => Boolean(m.name));
    },
  });

  if (!isOpen) return null;

  const availableMembers: Array<{ id?: string; name: string; avatar: string }> =
    orgMembers.length > 0
      ? orgMembers
      : [{ name: "Self (Account Owner)", avatar: "S" }];

  const selectedMembers =
    manualMembers ?? availableMembers.slice(0, 2).map((m) => m.name);

  const toggleMember = (name: string) => {
    setManualMembers((prev) => {
      const current = prev ?? availableMembers.slice(0, 2).map((m) => m.name);
      return current.includes(name)
        ? current.length > 1
          ? current.filter((m) => m !== name)
          : current
        : [...current, name];
    });
  };

  const defaultSelectedIds =
    initialSelectedLeadIds.length > 0
      ? initialSelectedLeadIds
      : availableLeads.slice(0, Math.max(selectedCount ?? selectedLeadCount ?? 1, 1)).map((l) => l.id);

  const pickedLeadIds = manualSelectedLeadIds ?? defaultSelectedIds;
  const effectiveLeadsCount =
    pickedLeadIds.length > 0
      ? pickedLeadIds.length
      : Math.max(selectedCount ?? selectedLeadCount ?? 1, 1);

  const pickedLeadObjects =
    availableLeads.filter((l) => pickedLeadIds.includes(l.id));
  const previewLeads = pickedLeadObjects.length > 0 ? pickedLeadObjects : availableLeads;

  const propertyTypeOptions = Array.from(
    new Set(availableLeads.map((l) => l.property).filter((v): v is string => Boolean(v)))
  );
  const locationOptions = Array.from(
    new Set(availableLeads.map((l) => l.location).filter((v): v is string => Boolean(v)))
  );

  const filteredModalLeads = availableLeads.filter((l) => {
    const q = leadSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      l.name.toLowerCase().includes(q) ||
      (l.phone || "").toLowerCase().includes(q) ||
      (l.location || "").toLowerCase().includes(q) ||
      (l.property || "").toLowerCase().includes(q);
    const matchesProp =
      leadPropertyFilter === "All" || l.property === leadPropertyFilter;
    const matchesLoc =
      leadLocationFilter === "All" || l.location === leadLocationFilter;
    const matchesPriority =
      leadPriorityFilter === "All" ||
      (l.priority || "").toLowerCase() === leadPriorityFilter.toLowerCase();
    const matchesDate = (() => {
      if (leadDateFilter === "All" || !l.rawCreatedAt) return true;
      const created = new Date(l.rawCreatedAt).getTime();
      if (Number.isNaN(created)) return true;
      const days = (Date.now() - created) / (1000 * 60 * 60 * 24);
      if (leadDateFilter === "today") return days <= 1;
      if (leadDateFilter === "7d") return days <= 7;
      if (leadDateFilter === "30d") return days <= 30;
      return true;
    })();
    return matchesSearch && matchesProp && matchesLoc && matchesPriority && matchesDate;
  });

  const allFilteredSelected =
    filteredModalLeads.length > 0 &&
    filteredModalLeads.every((l) => pickedLeadIds.includes(l.id));

  const toggleLeadSelection = (id: string) => {
    setManualSelectedLeadIds((prev) => {
      const current = prev ?? defaultSelectedIds;
      return current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id];
    });
  };

  const toggleAllFilteredLeads = () => {
    const visibleIds = filteredModalLeads.map((l) => l.id);
    setManualSelectedLeadIds((prev) => {
      const current = prev ?? defaultSelectedIds;
      if (allFilteredSelected) {
        return current.filter((id) => !visibleIds.includes(id));
      }
      return Array.from(new Set([...current, ...visibleIds]));
    });
  };

  const filteredMembers = availableMembers.filter((m) =>
    m.name.toLowerCase().includes(memberSearch.trim().toLowerCase())
  );

  const memberCount = selectedMembers.length || 1;
  const baseCount = Math.floor(effectiveLeadsCount / memberCount);
  const remainder = effectiveLeadsCount % memberCount;

  const handleClose = () => {
    setSelectLeadsOpen(false);
    setLeadSearch("");
    setMemberSearch("");
    setManualSelectedLeadIds(null);
    onClose();
  };

  const remainingOverflow = Math.max(0, effectiveLeadsCount - Math.min(previewLeads.length || 5, 5));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200 font-jakarta overflow-y-auto">
      <div className="relative w-full max-w-[640px] bg-white rounded-2xl shadow-2xl border border-slate-100 p-6 sm:p-7 space-y-4 my-6 max-h-[92vh] overflow-y-auto no-scrollbar">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="text-[20px] font-bold text-[#0B132B] tracking-tight">
            Bulk Assign Leads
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

        {/* 1. Select Leads */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#1865F2] text-white text-[11px] font-bold flex items-center justify-center">
                1
              </span>
              <span className="text-[12.5px] font-bold text-[#0B132B]">
                Select Leads
              </span>
            </div>

            <button
              type="button"
              onClick={() => setSelectLeadsOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#0B132B] hover:text-[#1865F2] transition-colors cursor-pointer"
            >
              <span>{selectLeadsOpen ? "Done Selecting" : "Select leads"}</span>
              <PlusCircle
                size={15}
                className={`transition-transform ${selectLeadsOpen ? "rotate-45 text-[#1865F2]" : "text-[#0B132B]"}`}
              />
            </button>
          </div>

          {!selectLeadsOpen ? (
            <button
              type="button"
              onClick={() => availableLeads.length > 0 && setSelectLeadsOpen(true)}
              className="w-full px-3 py-2 rounded-xl bg-[#F4F8FF] border border-[#E6EEFF] flex items-center gap-2 text-left hover:border-blue-200 transition-colors cursor-pointer"
            >
              {(previewLeads.length > 0
                ? previewLeads.slice(0, 5).map((l) => l.initials || l.name[0] || "L")
                : Array.from({ length: Math.min(effectiveLeadsCount, 5) }, (_, idx) =>
                    String.fromCharCode(65 + idx)
                  )
              ).map((letter, idx) => (
                <span
                  key={`${letter}-${idx}`}
                  className={`w-7 h-7 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                    LEAD_AVATAR_PILL_STYLES[idx % LEAD_AVATAR_PILL_STYLES.length]
                  }`}
                >
                  {letter}
                </span>
              ))}
              {remainingOverflow > 0 && (
                <span className="px-2 h-7 rounded-full bg-white border border-slate-200 text-[11px] font-semibold text-slate-600 flex items-center justify-center">
                  +{remainingOverflow}
                </span>
              )}
              <span className="ml-auto text-[11px] font-semibold text-[#1865F2]">
                {effectiveLeadsCount} {effectiveLeadsCount === 1 ? "lead" : "leads"} selected
              </span>
            </button>
          ) : (
            <div className="space-y-3 pt-1">
              {/* Inline Filter Row (matches Figma select lead view) */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[140px]">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={leadSearch}
                    onChange={(e) => setLeadSearch(e.target.value)}
                    placeholder="Search leads"
                    className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-slate-200 text-[11px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2]"
                  />
                </div>
                <select
                  value={leadPropertyFilter}
                  onChange={(e) => setLeadPropertyFilter(e.target.value)}
                  className="h-8 px-2 rounded-lg border border-slate-200 text-[11px] text-slate-700 bg-white focus:outline-none"
                >
                  <option value="All">Property Type</option>
                  {propertyTypeOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                <select
                  value={leadLocationFilter}
                  onChange={(e) => setLeadLocationFilter(e.target.value)}
                  className="h-8 px-2 rounded-lg border border-slate-200 text-[11px] text-slate-700 bg-white focus:outline-none"
                >
                  <option value="All">Location</option>
                  {locationOptions.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
                <select
                  value={leadPriorityFilter}
                  onChange={(e) => setLeadPriorityFilter(e.target.value)}
                  className="h-8 px-2 rounded-lg border border-slate-200 text-[11px] text-slate-700 bg-white focus:outline-none"
                >
                  <option value="All">Priority</option>
                  <option value="Hot">Hot</option>
                  <option value="Warm">Warm</option>
                  <option value="Medium">Medium</option>
                  <option value="Cold">Cold</option>
                </select>
                <select
                  value={leadDateFilter}
                  onChange={(e) => setLeadDateFilter(e.target.value)}
                  className="h-8 px-2 rounded-lg border border-slate-200 text-[11px] text-slate-700 bg-white focus:outline-none"
                >
                  <option value="All">Lead Date</option>
                  <option value="today">Today</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                </select>
              </div>

              {/* Selectable Mini Leads Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="max-h-[260px] overflow-y-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10 bg-[#F4F8FF] text-[10.5px] font-bold text-[#0B132B] border-b border-slate-100">
                      <tr>
                        <th className="py-2 px-2.5 w-8">
                          <input
                            type="checkbox"
                            checked={allFilteredSelected}
                            onChange={toggleAllFilteredLeads}
                            className="w-3.5 h-3.5 rounded accent-[#1865F2] cursor-pointer"
                          />
                        </th>
                        <th className="py-2 px-1.5">No.</th>
                        <th className="py-2 px-2">Lead</th>
                        <th className="py-2 px-2">Property Interest</th>
                        <th className="py-2 px-2">Location</th>
                        <th className="py-2 px-2.5">Priority</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-[11px]">
                      {filteredModalLeads.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-slate-400">
                            No leads available to pick from current list.
                          </td>
                        </tr>
                      ) : (
                        filteredModalLeads.map((row, idx) => {
                          const isChecked = pickedLeadIds.includes(row.id);
                          const badge =
                            PRIORITY_BADGE_MAP[row.priority || "Medium"] ||
                            PRIORITY_BADGE_MAP.Medium;
                          return (
                            <tr
                              key={row.id}
                              onClick={() => toggleLeadSelection(row.id)}
                              className={`cursor-pointer transition-colors ${
                                isChecked ? "bg-blue-50/40" : "hover:bg-slate-50/70"
                              }`}
                            >
                              <td className="py-2.5 px-2.5">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => {}}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleLeadSelection(row.id);
                                  }}
                                  className="w-3.5 h-3.5 rounded accent-[#1865F2] cursor-pointer"
                                />
                              </td>
                              <td className="py-2.5 px-1.5 text-slate-500 font-medium">
                                {row.no || `${idx + 1}.`}
                              </td>
                              <td className="py-2.5 px-2">
                                <div className="flex items-center gap-2">
                                  <span className="w-7 h-7 rounded-full bg-slate-100 text-[#0B132B] text-[10px] font-bold flex items-center justify-center shrink-0">
                                    {row.initials || row.name[0] || "L"}
                                  </span>
                                  <div className="min-w-0">
                                    <p className="font-semibold text-[#0B132B] truncate max-w-[110px]">
                                      {row.name}
                                    </p>
                                    {row.phone && (
                                      <p className="text-[9.5px] text-slate-400 truncate">
                                        {row.phone}
                                      </p>
                                    )}
                                    {row.lastActive && (
                                      <p className="text-[9px] text-slate-400">
                                        {row.lastActive}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="py-2.5 px-2">
                                <div className="flex items-center gap-2">
                                  {row.propertyImage ? (
                                    <div className="relative w-10 h-8 rounded-md overflow-hidden border border-slate-200 shrink-0">
                                      <Image
                                        src={row.propertyImage}
                                        alt={row.property || "Property"}
                                        fill
                                        unoptimized
                                        className="object-cover"
                                      />
                                    </div>
                                  ) : null}
                                  <div className="min-w-0">
                                    <p className="font-semibold text-[#0B132B] truncate max-w-[105px]">
                                      {row.property || "Property"}
                                    </p>
                                    {row.project && (
                                      <p className="text-[9.5px] text-slate-500 truncate max-w-[105px]">
                                        {row.project}
                                      </p>
                                    )}
                                    {row.price && (
                                      <p className="text-[9.5px] font-semibold text-slate-700">
                                        {row.price}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="py-2.5 px-2 text-slate-600 text-[10.5px]">
                                {row.location || "—"}
                              </td>
                              <td className="py-2.5 px-2.5">
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-semibold inline-flex items-center gap-1 ${badge.cls}`}
                                >
                                  <span>{badge.icon}</span>
                                  <span>{badge.label}</span>
                                </span>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 2. Assignment Type */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-[#1865F2] text-white text-[11px] font-bold flex items-center justify-center">
              2
            </span>
            <span className="text-[12.5px] font-bold text-[#0B132B]">
              Assignment Type
            </span>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setAssignmentType("equal")}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                assignmentType === "equal"
                  ? "border-[#1865F2] bg-[#F8FAFF]"
                  : "border-slate-200 hover:border-slate-300 bg-white"
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full border-[1.5px] flex items-center justify-center mt-0.5 shrink-0 ${
                  assignmentType === "equal"
                    ? "border-[#1865F2] bg-[#1865F2] text-white"
                    : "border-slate-300 bg-white"
                }`}
              >
                {assignmentType === "equal" && <Check size={10} strokeWidth={3} />}
              </span>
              <div>
                <h5 className="text-[12px] font-bold text-[#0B132B]">
                  Equal Distribution
                </h5>
                <p className="text-[10.5px] text-slate-500 mt-0.5">
                  Automatically divide leads equally among selected members
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setAssignmentType("custom")}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                assignmentType === "custom"
                  ? "border-[#1865F2] bg-[#F8FAFF]"
                  : "border-slate-200 hover:border-slate-300 bg-white"
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full border-[1.5px] flex items-center justify-center mt-0.5 shrink-0 ${
                  assignmentType === "custom"
                    ? "border-[#1865F2] bg-[#1865F2] text-white"
                    : "border-slate-300 bg-white"
                }`}
              >
                {assignmentType === "custom" && <Check size={10} strokeWidth={3} />}
              </span>
              <div>
                <h5 className="text-[12px] font-bold text-[#0B132B]">
                  Custom Distribution
                </h5>
                <p className="text-[10.5px] text-slate-500 mt-0.5">
                  Manually set number of leads for each member
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* 3. Assign To */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-[#1865F2] text-white text-[11px] font-bold flex items-center justify-center">
              3
            </span>
            <span className="text-[12.5px] font-bold text-[#0B132B]">
              Assign To
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="relative flex items-center">
              <span className="w-5 h-5 rounded-full bg-slate-200 absolute left-2.5 pointer-events-none" />
              <select
                onChange={(e) => {
                  if (e.target.value) toggleMember(e.target.value);
                }}
                value=""
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-[11.5px] text-slate-700 bg-white focus:outline-none focus:border-[#1865F2]"
              >
                <option value="" disabled>
                  Choose a team member
                </option>
                {availableMembers.map((m) => (
                  <option key={m.name} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative flex items-center">
              <Search size={13} className="absolute left-3 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Search team members..."
                className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 text-[11.5px] text-slate-700 placeholder:text-slate-400 bg-white focus:outline-none focus:border-[#1865F2]"
              />
            </div>
          </div>

          {/* 3-Column Team Member Checkbox Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {filteredMembers.map((m, idx) => {
              const isChecked = selectedMembers.includes(m.name);
              const selectedIdx = selectedMembers.indexOf(m.name);
              const equalQuota =
                selectedIdx >= 0
                  ? selectedIdx < remainder
                    ? baseCount + 1
                    : baseCount
                  : 0;
              return (
                <div
                  key={m.name}
                  onClick={() => toggleMember(m.name)}
                  className={`px-2.5 py-2 rounded-lg border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    isChecked
                      ? "border-[#D8E5FF] bg-[#F4F8FF]"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {}}
                      className="w-3.5 h-3.5 rounded accent-[#1865F2] shrink-0 cursor-pointer"
                    />
                    <span
                      className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 ${
                        LEAD_AVATAR_PILL_STYLES[idx % LEAD_AVATAR_PILL_STYLES.length]
                      }`}
                    >
                      {m.avatar}
                    </span>
                    <span className="text-[11px] font-semibold text-[#0B132B] truncate">
                      {m.name}
                    </span>
                  </div>

                  {isChecked && assignmentType === "custom" ? (
                    <input
                      type="number"
                      min={0}
                      max={effectiveLeadsCount}
                      value={customCounts[m.name] ?? equalQuota}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) =>
                        setCustomCounts((prev) => ({
                          ...prev,
                          [m.name]: Math.max(0, parseInt(e.target.value, 10) || 0),
                        }))
                      }
                      className="w-11 h-6 px-1 text-center rounded border border-blue-200 bg-white text-[10.5px] font-bold text-[#1865F2] shrink-0"
                    />
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        {/* 4. Add a Note */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-[#1865F2] text-white text-[11px] font-bold flex items-center justify-center">
              4
            </span>
            <span className="text-[12.5px] font-bold text-[#0B132B]">
              Add a Note
            </span>
          </div>
          <div className="relative border border-slate-200 rounded-xl px-3 pt-2.5 pb-2 bg-white">
            <textarea
              rows={2}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add a note for the assignee"
              className="w-full text-[11.5px] text-slate-800 placeholder:text-slate-400 focus:outline-none resize-none leading-relaxed"
            />
            <span className="block text-right text-[10px] text-slate-400">
              {note.length}/500
            </span>
          </div>
        </div>

        {/* 5. Notify Assignee */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-[#1865F2] text-white text-[11px] font-bold flex items-center justify-center">
              5
            </span>
            <span className="text-[12.5px] font-bold text-[#0B132B]">
              Notify Assignee
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 text-[11.5px] text-[#0B132B] pt-0.5">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyInApp}
                onChange={(e) => setNotifyInApp(e.target.checked)}
                className="w-4 h-4 rounded accent-[#1865F2] cursor-pointer"
              />
              <span className="font-medium">In-app notification</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyWhatsapp}
                onChange={(e) => setNotifyWhatsapp(e.target.checked)}
                className="w-4 h-4 rounded accent-[#1865F2] cursor-pointer"
              />
              <span className="font-medium">WhatsApp notification</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyEmail}
                onChange={(e) => setNotifyEmail(e.target.checked)}
                className="w-4 h-4 rounded accent-[#1865F2] cursor-pointer"
              />
              <span className="font-medium">Email notification</span>
            </label>
          </div>
        </div>

        {/* Footer Actions (Left-aligned per Figma) */}
        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleClose}
            className="w-[116px] h-9 rounded-lg border border-slate-200 hover:bg-slate-50 text-[12px] font-semibold text-[#0B132B] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const selectedMemberIds = availableMembers
                .filter((m) => selectedMembers.includes(m.name) && m.id)
                .map((m) => m.id as string);
              onAssign?.({
                leadsCount: effectiveLeadsCount,
                assignmentType,
                selectedMembers,
                selectedMemberIds,
                selectedLeadIds: pickedLeadIds,
                customCounts: assignmentType === "custom" ? customCounts : undefined,
                note,
              });
              handleClose();
            }}
            className="w-[130px] h-9 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white font-semibold text-[12px] shadow-xs transition-all cursor-pointer"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};
