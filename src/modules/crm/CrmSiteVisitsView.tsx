"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Search,
  Phone,
  MessageCircle,
  MoreHorizontal,
  MoreVertical,
  SlidersHorizontal,
  ChevronDown,
  User,
  CalendarClock,
  CheckCircle2,
  XCircle,
  Users,
} from "lucide-react";
import { crmApi, type ApiSiteVisit } from "@/modules/crm/crm.api";
import { resolvePropertyImageUrl } from "@/modules/property/property.helpers";
import { usePermissions } from "@/helpers/usePermissions";
import {
  CrmPageHeader,
  exportCsvRows,
  fetchNormalizedEnquiries,
} from "@/modules/crm/crm.helpers";
import { ScheduleSiteVisitModal, type SiteVisitModalPayload } from "@/modules/crm/ScheduleSiteVisitModal";
import { BulkAssignLeadsModal } from "@/modules/crm/BulkAssignLeadsModal";
import toast from "react-hot-toast";

interface SiteVisitRow {
  id: string;
  no: string;
  name: string;
  initials: string;
  phone: string;
  email: string;
  propertyImage: string;
  property: string;
  project: string;
  price: string;
  location: string;
  status: "Scheduled" | "Completed" | "Rescheduled" | "Cancelled";
  priority: string;
  visitRelative: string;
  visitDateLabel: string;
  visitColor: string;
  lastActive: string;
  lastActiveAction: string;
  assignedTo: string;
  rawCreatedAt: string;
}

const VISIT_STATUS_BADGE: Record<SiteVisitRow["status"], string> = {
  Scheduled: "bg-[#E0ECFF] text-[#1D4ED8]",
  Completed: "bg-[#DCFCE7] text-[#15803D]",
  Rescheduled: "bg-[#FEF3C7] text-[#B45309]",
  Cancelled: "bg-[#FFE4E6] text-[#E11D48]",
};

function mapVisitStatus(raw?: string): SiteVisitRow["status"] {
  const s = (raw || "").toUpperCase();
  if (s === "COMPLETED" || s === "WON" || s === "CONVERTED") return "Completed";
  if (s === "RESCHEDULED") return "Rescheduled";
  if (s === "CANCELLED" || s === "LOST" || s === "NO_SHOW") return "Cancelled";
  return "Scheduled";
}

function formatDisplayTime(startTime?: string | null): string {
  if (!startTime) return "4:00 PM";
  if (startTime.includes("T")) {
    const parsed = new Date(startTime);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone: "UTC",
      });
    }
  }
  return startTime;
}

function formatVisitDateAndTime(visitDate?: string | null, startTime?: string | null) {
  if (!visitDate) {
    return {
      relative: "Pending Slot",
      dateLabel: "—",
      color: "text-slate-500",
    };
  }
  const d = new Date(visitDate);
  if (Number.isNaN(d.getTime())) {
    return { relative: visitDate, dateLabel: formatDisplayTime(startTime), color: "text-slate-600" };
  }
  const now = new Date();
  const todayStr = now.toDateString();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  const timeStr = formatDisplayTime(startTime);
  let relativePrefix = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  let color = "text-[#0B132B]";

  if (d.toDateString() === todayStr) {
    relativePrefix = `Today At ${timeStr}`;
    color = "text-[#E11D48]";
  } else if (d.toDateString() === tomorrow.toDateString()) {
    relativePrefix = `Tomorrow At ${timeStr}`;
    color = "text-[#059669]";
  } else if (d.toDateString() === yesterday.toDateString()) {
    relativePrefix = `Yesterday At ${timeStr}`;
    color = "text-slate-600";
  } else {
    relativePrefix = `${relativePrefix} At ${timeStr}`;
  }

  return {
    relative: relativePrefix,
    dateLabel: d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    color,
  };
}

interface PortalCrmSiteVisitsProps {
  onSelectLead?: (leadId: string) => void;
}

export const PortalCrmSiteVisits = ({ onSelectLead }: PortalCrmSiteVisitsProps) => {
  const { can, userScope } = usePermissions();
  const queryClient = useQueryClient();
  const isOrganization = userScope === "ORGANIZATION";

  const [activeTab, setActiveTab] = useState<"All" | SiteVisitRow["status"]>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [propertyFilter, setPropertyFilter] = useState("All");
  const [locationFilter, setLocationFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [activeVisit, setActiveVisit] = useState<SiteVisitRow | null>(null);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);

  const { data: visitRows = [], isLoading } = useQuery<SiteVisitRow[]>({
    queryKey: ["crm-site-visits"],
    queryFn: async () => {
      const [visitsRes, enquiriesBundle] = await Promise.all([
        crmApi.getSellerSiteVisits({ limit: 50 }).catch(() => null),
        fetchNormalizedEnquiries().catch(() => ({ leads: [], stats: {} })),
      ]);

      const nestedVisits = visitsRes?.data?.data;
      const rawVisits: ApiSiteVisit[] = Array.isArray(nestedVisits)
        ? nestedVisits
        : Array.isArray(visitsRes?.data)
          ? visitsRes.data
          : [];

      const leadMap = new Map(enquiriesBundle.leads.map((l) => [l.id, l]));
      const mergedMap = new Map<string, SiteVisitRow>();

      rawVisits.forEach((v, idx) => {
        const linked = leadMap.get(v.id);
        const dt = formatVisitDateAndTime(v.visitDate, v.startTime);
        const name = v.name || linked?.name || "Buyer";
        mergedMap.set(v.id, {
          id: v.id,
          no: `${idx + 1}.`,
          name,
          initials: (name[0] || "B").toUpperCase(),
          phone: v.phone || linked?.phone || "—",
          email: v.email || linked?.email || "",
          propertyImage: linked?.propertyImage || "/images/properties/tower-popular-figma.jpg",
          property: v.property?.title || linked?.property || "Property Visit",
          project: linked?.project || "Residential",
          price: linked?.price || "—",
          location: v.property?.city || v.meetingPoint || linked?.location || "—",
          status: mapVisitStatus(v.status),
          priority: linked?.priority || "Hot",
          visitRelative: dt.relative,
          visitDateLabel: dt.dateLabel,
          visitColor: dt.color,
          lastActive: linked?.lastActive || "Recent",
          lastActiveAction: "Enquiry Submitted",
          assignedTo: linked?.assignedTo || "Unassigned",
          rawCreatedAt: v.createdAt,
        });
      });

      enquiriesBundle.leads.forEach((l) => {
        if (mergedMap.has(l.id)) return;
        if (l.status === "Site Visit" || l.visitDate) {
          const dt = formatVisitDateAndTime(l.visitDate, l.startTime);
          mergedMap.set(l.id, {
            id: l.id,
            no: `${mergedMap.size + 1}.`,
            name: l.name,
            initials: l.initials,
            phone: l.phone,
            email: l.email,
            propertyImage: resolvePropertyImageUrl(l.propertyImage),
            property: l.property,
            project: l.project,
            price: l.price,
            location: l.location,
            status: mapVisitStatus(l.rawStatus),
            priority: l.priority,
            visitRelative: dt.relative,
            visitDateLabel: dt.dateLabel,
            visitColor: dt.color,
            lastActive: l.lastActive,
            lastActiveAction: l.lastActiveAction,
            assignedTo: l.assignedTo,
            rawCreatedAt: l.rawCreatedAt,
          });
        }
      });

      return Array.from(mergedMap.values()).map((row, index) => ({
        ...row,
        no: `${index + 1}.`,
      }));
    },
  });

  const tabs = useMemo(
    () => [
      { label: "All" as const, count: visitRows.length },
      {
        label: "Scheduled" as const,
        count: visitRows.filter((r) => r.status === "Scheduled").length,
      },
      {
        label: "Completed" as const,
        count: visitRows.filter((r) => r.status === "Completed").length,
      },
      {
        label: "Rescheduled" as const,
        count: visitRows.filter((r) => r.status === "Rescheduled").length,
      },
      {
        label: "Cancelled" as const,
        count: visitRows.filter((r) => r.status === "Cancelled").length,
      },
    ],
    [visitRows]
  );

  const propertyOptions = useMemo(
    () => Array.from(new Set(visitRows.map((r) => r.property).filter(Boolean))),
    [visitRows]
  );
  const locationOptions = useMemo(
    () => Array.from(new Set(visitRows.map((r) => r.location).filter((v) => v && v !== "—"))),
    [visitRows]
  );

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visitRows.filter((row) => {
      if (activeTab !== "All" && row.status !== activeTab) return false;
      if (statusFilter !== "All" && row.status !== statusFilter) return false;
      if (propertyFilter !== "All" && row.property !== propertyFilter) return false;
      if (locationFilter !== "All" && row.location !== locationFilter) return false;
      if (
        q &&
        !row.name.toLowerCase().includes(q) &&
        !row.phone.toLowerCase().includes(q) &&
        !row.property.toLowerCase().includes(q) &&
        !row.location.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [visitRows, activeTab, statusFilter, propertyFilter, locationFilter, searchQuery]);

  const handleVisitStatusUpdate = async (id: string, nextApiStatus: string, label: string) => {
    try {
      if (nextApiStatus === "CANCELLED") {
        await crmApi.cancelManagedLead(id, "Cancelled by seller.");
      } else {
        await crmApi.updateSiteVisitStatus(id, nextApiStatus);
      }
      await queryClient.invalidateQueries({ queryKey: ["crm-site-visits"] });
      await queryClient.invalidateQueries({ queryKey: ["crm-leads-data"] });
      toast.success(`Site visit marked as ${label}`);
    } catch {
      toast.error("Could not update site visit status.");
    }
  };

  const handleRescheduleSave = async (payload: SiteVisitModalPayload) => {
    if (!activeVisit) return;
    try {
      await crmApi.rescheduleSiteVisit(activeVisit.id, {
        visitDate: payload.visitDate || payload.date || new Date().toISOString().slice(0, 10),
        startTime: payload.startTime || "14:00",
        endTime: payload.endTime,
        comment: payload.meetingPoint ? `Meeting point: ${payload.meetingPoint}` : undefined,
      });
      await queryClient.invalidateQueries({ queryKey: ["crm-site-visits"] });
      toast.success("Site visit rescheduled.");
    } catch {
      toast.error("Could not reschedule site visit.");
    }
  };

  const handleExport = () => {
    exportCsvRows(
      "site-visits.csv",
      ["No", "Lead", "Phone", "Property", "Location", "Status", "Visit Date & Time", "Assigned To"],
      filteredRows.map((r) => [
        r.no,
        r.name,
        r.phone,
        r.property,
        r.location,
        r.status,
        `${r.visitRelative} (${r.visitDateLabel})`,
        r.assignedTo,
      ])
    );
  };

  const allSelected =
    filteredRows.length > 0 && filteredRows.every((r) => selectedIds.includes(r.id));

  return (
    <div className="space-y-4 font-jakarta pb-8">
      <CrmPageHeader
        title="Site Visits"
        subtitle="Schedule, Manage, And Track Property Visits With Potential Buyers."
        onExport={handleExport}
      />

      {/* Status Tabs Bar (Figma 1:1) */}
      <div className="bg-white rounded-2xl border border-slate-100 px-3 pt-2.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-wrap items-center gap-2 overflow-x-auto">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.label;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => setActiveTab(tab.label)}
              className={`px-3.5 pb-2.5 pt-1 text-[12px] font-semibold inline-flex items-center gap-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? "border-[#1865F2] text-[#1865F2]"
                  : "border-transparent text-slate-600 hover:text-[#0B132B]"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  isActive
                    ? "bg-[#EBF2FF] text-[#1865F2]"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters & Table Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search leads"
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-slate-50/40 text-[12px] text-[#0B132B] placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2]"
            />
          </div>

          <select
            value={propertyFilter}
            onChange={(e) => setPropertyFilter(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 text-[11.5px] font-medium text-[#0B132B] bg-white focus:outline-none"
          >
            <option value="All">Property Type</option>
            {propertyOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 text-[11.5px] font-medium text-[#0B132B] bg-white focus:outline-none"
          >
            <option value="All">Location</option>
            {locationOptions.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 text-[11.5px] font-medium text-[#0B132B] bg-white focus:outline-none"
          >
            <option value="All">Status</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Completed">Completed</option>
            <option value="Rescheduled">Rescheduled</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          {isOrganization && (
            <button
              type="button"
              onClick={() => {
                if (selectedIds.length === 0 && filteredRows.length > 0) {
                  setActiveVisit(filteredRows[0]);
                }
                setAssignOpen(true);
              }}
              className="h-9 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11.5px] font-medium text-[#0B132B] cursor-pointer"
            >
              Bulk Assign
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setPropertyFilter("All");
              setLocationFilter("All");
              setStatusFilter("All");
              setActiveTab("All");
            }}
            title="Reset filters"
            className="w-9 h-9 rounded-lg bg-[#EBF2FF] text-[#1865F2] flex items-center justify-center hover:bg-blue-100 transition-colors cursor-pointer"
          >
            <SlidersHorizontal size={15} />
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-100">
          <table className="w-full text-left border-collapse min-w-[960px]">
            <thead className="bg-[#F4F8FF] text-[11.5px] font-bold text-[#0B132B]">
              <tr>
                <th className="py-3 px-3 w-9">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={() =>
                      setSelectedIds(
                        allSelected ? [] : filteredRows.map((r) => r.id)
                      )
                    }
                    className="w-3.5 h-3.5 rounded accent-[#1865F2] cursor-pointer"
                  />
                </th>
                <th className="py-3 px-2">No.</th>
                <th className="py-3 px-3">Lead</th>
                <th className="py-3 px-3">Property Interest</th>
                <th className="py-3 px-3">Location</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Visit Date &amp; Time</th>
                <th className="py-3 px-3">Last Active</th>
                <th className="py-3 px-3">Assigned To</th>
                <th className="py-3 px-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[12px]">
              {isLoading ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    Loading site visits...
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    No site visits match the current filter.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const isChecked = selectedIds.includes(row.id);
                  const cleanDigits = row.phone.replace(/[^\d+]/g, "");
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-3">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() =>
                            setSelectedIds((prev) =>
                              prev.includes(row.id)
                                ? prev.filter((id) => id !== row.id)
                                : [...prev, row.id]
                            )
                          }
                          className="w-3.5 h-3.5 rounded accent-[#1865F2] cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-2 text-slate-500 font-medium">{row.no}</td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => onSelectLead?.(row.id)}
                          className="flex items-center gap-2.5 text-left cursor-pointer group"
                        >
                          <span className="w-8 h-8 rounded-full bg-slate-100 text-[#0B132B] font-bold text-xs flex items-center justify-center shrink-0">
                            {row.initials}
                          </span>
                          <div>
                            <div className="font-semibold text-[#0B132B] group-hover:text-[#1865F2]">
                              {row.name}
                            </div>
                            <div className="text-[10.5px] text-slate-400">{row.phone}</div>
                          </div>
                        </button>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="relative w-12 h-9 rounded-md overflow-hidden border border-slate-200 shrink-0">
                            <Image
                              src={row.propertyImage}
                              alt={row.property}
                              fill
                              unoptimized
                              className="object-cover"
                            />
                          </div>
                          <div>
                            <div className="font-semibold text-[#0B132B] text-[11.5px] truncate max-w-[140px]">
                              {row.property}
                            </div>
                            <div className="text-[10px] text-slate-500 truncate max-w-[140px]">
                              {row.project}
                            </div>
                            <div className="text-[10px] font-bold text-[#0B132B]">{row.price}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600 text-[11.5px]">{row.location}</td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10.5px] font-semibold ${VISIT_STATUS_BADGE[row.status]}`}
                        >
                          <span>{row.status}</span>
                          <ChevronDown size={11} className="opacity-70" />
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className={`text-[11px] font-semibold ${row.visitColor}`}>
                          {row.visitRelative}
                        </div>
                        <div className="text-[10.5px] text-slate-400">{row.visitDateLabel}</div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="text-[11px] font-semibold text-[#0B132B]">
                          {row.lastActive}
                        </div>
                        <div className="text-[10px] text-slate-400">{row.lastActiveAction}</div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {row.assignedTo === "Unassigned" ? (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveVisit(row);
                              setAssignOpen(true);
                            }}
                            className="text-[11.5px] font-semibold text-[#1865F2] hover:underline cursor-pointer"
                          >
                            Reassign
                          </button>
                        ) : (
                          <span className="text-[11.5px] font-medium text-[#0B132B]">
                            {row.assignedTo}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 relative">
                        <div className="flex items-center justify-center gap-2">
                          <a
                            href={cleanDigits ? `tel:${cleanDigits}` : "#"}
                            className="w-7 h-7 rounded-full bg-[#EFF4FF] text-[#1865F2] flex items-center justify-center hover:bg-blue-100"
                            title="Call buyer"
                          >
                            <Phone size={12} />
                          </a>
                          <a
                            href={
                              cleanDigits
                                ? `https://wa.me/${cleanDigits.replace(/[^\d]/g, "")}`
                                : "#"
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="w-7 h-7 rounded-full bg-[#E8FAEE] text-[#16A34A] flex items-center justify-center hover:bg-emerald-100"
                            title="WhatsApp"
                          >
                            <MessageCircle size={12} />
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenuId((prev) => (prev === row.id ? null : row.id))
                            }
                            className="w-7 h-7 rounded-full hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
                          >
                            {openMenuId === row.id ? (
                              <MoreHorizontal size={14} />
                            ) : (
                              <MoreVertical size={14} />
                            )}
                          </button>
                        </div>

                        {openMenuId === row.id && (
                          <div className="absolute right-4 top-11 z-30 w-48 bg-white rounded-xl shadow-xl border border-slate-100 py-1.5 text-[11.5px]">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onSelectLead?.(row.id);
                              }}
                              className="w-full px-3 py-2 text-left hover:bg-[#F4F8FF] flex items-center gap-2 text-[#0B132B] cursor-pointer"
                            >
                              <User size={13} className="text-[#1865F2]" />
                              <span>Customer profile</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setActiveVisit(row);
                                setRescheduleOpen(true);
                              }}
                              className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 text-[#0B132B] cursor-pointer"
                            >
                              <CalendarClock size={13} className="text-amber-600" />
                              <span>Reschedule Visit</span>
                            </button>
                            {can("lead.update") && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    handleVisitStatusUpdate(row.id, "CONVERTED", "Completed");
                                  }}
                                  className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 text-emerald-700 cursor-pointer"
                                >
                                  <CheckCircle2 size={13} />
                                  <span>Mark Completed</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    handleVisitStatusUpdate(row.id, "NOT_RESPOND", "Cancelled");
                                  }}
                                  className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 text-rose-600 cursor-pointer"
                                >
                                  <XCircle size={13} />
                                  <span>Cancel Visit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    setActiveVisit(row);
                                    setAssignOpen(true);
                                  }}
                                  className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 text-[#0B132B] cursor-pointer"
                                >
                                  <Users size={13} className="text-[#1865F2]" />
                                  <span>Reassign</span>
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ScheduleSiteVisitModal
        isOpen={rescheduleOpen}
        onClose={() => setRescheduleOpen(false)}
        onSave={handleRescheduleSave}
      />

      <BulkAssignLeadsModal
        isOpen={assignOpen}
        onClose={() => setAssignOpen(false)}
        selectedCount={selectedIds.length || (activeVisit ? 1 : 0)}
        availableLeads={visitRows}
        initialSelectedLeadIds={
          selectedIds.length > 0 ? selectedIds : activeVisit ? [activeVisit.id] : []
        }
        onAssign={async (payload) => {
          const targets =
            payload.selectedLeadIds && payload.selectedLeadIds.length > 0
              ? payload.selectedLeadIds
              : selectedIds.length > 0
                ? selectedIds
                : activeVisit
                  ? [activeVisit.id]
                  : [];
          const memberId = payload.selectedMemberIds?.[0];
          const memberName = payload.selectedMembers?.[0] || "Team Member";
          if (!targets.length) return;
          try {
            await Promise.all(
              targets.map((id) =>
                memberId
                  ? crmApi.assignLead(id, memberId)
                  : crmApi.updateEnquiryComment(id, `Assigned to: ${memberName}`)
              )
            );
            setSelectedIds([]);
            await queryClient.invalidateQueries({ queryKey: ["crm-site-visits"] });
            toast.success(`Assigned ${targets.length} visit(s) to ${memberName}`);
          } catch {
            toast.error("Could not assign selected site visit(s).");
          }
        }}
      />
    </div>
  );
};
