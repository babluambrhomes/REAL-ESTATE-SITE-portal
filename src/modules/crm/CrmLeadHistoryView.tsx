"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Search,
  X,
  MoreVertical,
  Phone,
  MessageCircle,
  RefreshCw,
  Plus,
  LayoutList,
  MapPin,
} from "lucide-react";
import { crmApi, type ApiFollowUp } from "@/modules/crm/crm.api";
import {
  CrmPageHeader,
  exportCsvRows,
  fetchNormalizedEnquiries,
} from "@/modules/crm/crm.helpers";
import { AddNoteModal } from "@/modules/crm/AddNoteModal";
import { usePermissions } from "@/helpers/usePermissions";
import toast from "react-hot-toast";

interface TimelineActivityItem {
  id: string;
  timeLabel: string;
  title: string;
  subtitle: string;
  actor: string;
  kind: "call" | "whatsapp" | "followup" | "note" | "status";
}

const TIMELINE_STYLE: Record<
  TimelineActivityItem["kind"],
  { bg: string; icon: React.ReactNode }
> = {
  call: { bg: "bg-[#1865F2]", icon: <Phone size={13} className="text-white" /> },
  whatsapp: { bg: "bg-[#22C55E]", icon: <MessageCircle size={13} className="text-white" /> },
  followup: { bg: "bg-[#A855F7]", icon: <RefreshCw size={13} className="text-white" /> },
  note: { bg: "bg-[#FACC15]", icon: <Plus size={14} className="text-white" /> },
  status: { bg: "bg-[#EF4444]", icon: <LayoutList size={13} className="text-white" /> },
};

interface PortalCrmLeadHistoryProps {
  onSelectLead?: (leadId: string) => void;
}

export const PortalCrmLeadHistory = ({ onSelectLead }: PortalCrmLeadHistoryProps) => {
  const { can } = usePermissions();
  const queryClient = useQueryClient();

  const [leadSearch, setLeadSearch] = useState("");
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<"timeline" | "details" | "notes">("timeline");
  const [noteModalOpen, setNoteModalOpen] = useState(false);

  const { data } = useQuery({
    queryKey: ["crm-leads-data"],
    queryFn: fetchNormalizedEnquiries,
  });

  const { data: followUpsList = [] } = useQuery<ApiFollowUp[]>({
    queryKey: ["crm-follow-ups-raw"],
    queryFn: async () => {
      const res = await crmApi.getFollowUps({ limit: 50 }).catch(() => null);
      const raw = res?.data as ApiFollowUp[] | { data?: ApiFollowUp[] } | undefined;
      return Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
    },
  });

  const leads = useMemo(() => data?.leads ?? [], [data]);

  const filteredLeads = useMemo(() => {
    const q = leadSearch.trim().toLowerCase();
    if (!q) return leads;
    return leads.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.phone.toLowerCase().includes(q) ||
        l.location.toLowerCase().includes(q)
    );
  }, [leads, leadSearch]);

  const activeLead =
    filteredLeads.find((l) => l.id === selectedLeadId) ?? filteredLeads[0] ?? null;

  const timelineItems = useMemo<TimelineActivityItem[]>(() => {
    if (!activeLead) return [];
    const actor =
      activeLead.assignedTo && activeLead.assignedTo !== "Unassigned"
        ? activeLead.assignedTo
        : "Sales Team";

    const items: TimelineActivityItem[] = [];
    const createdStr = activeLead.rawCreatedAt
      ? new Date(activeLead.rawCreatedAt).toLocaleString("en-IN", {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        })
      : activeLead.lastActive;

    items.push({
      id: `${activeLead.id}-created`,
      timeLabel: createdStr,
      title: "Enquiry Submitted",
      subtitle:
        activeLead.message ||
        `Enquired about ${activeLead.property} (${activeLead.location})`,
      actor: activeLead.name,
      kind: "call",
    });

    if (activeLead.status !== "New") {
      items.push({
        id: `${activeLead.id}-status`,
        timeLabel: activeLead.lastActive,
        title: "Status Changed",
        subtitle: `Current lead stage updated to ${activeLead.status} (${activeLead.priority} priority)`,
        actor,
        kind: "status",
      });
    }

    const matchingFollowUps = followUpsList.filter(
      (fu) => fu.leadInquiryId === activeLead.id
    );
    matchingFollowUps.forEach((fu) => {
      const fuTimeLabel = fu.followUpTime
        ? new Date(fu.followUpTime).toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
          })
        : "Scheduled";
      const isWhatsapp = (fu.type || "").toUpperCase() === "WHATSAPP";
      items.push({
        id: fu.id,
        timeLabel: fuTimeLabel,
        title: isWhatsapp ? "Whatsapp Message Sent" : "Follow-up Scheduled",
        subtitle: fu.message || `${fu.type || "Call"} follow-up arranged with buyer`,
        actor,
        kind: isWhatsapp ? "whatsapp" : "followup",
      });
    });

    if (activeLead.comment) {
      activeLead.comment
        .split(/\r?\n|\|/)
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((line, idx) => {
          items.push({
            id: `${activeLead.id}-note-${idx}`,
            timeLabel: activeLead.lastActive,
            title: "Notes Added",
            subtitle: line,
            actor,
            kind: "note",
          });
        });
    }

    return items;
  }, [activeLead, followUpsList]);

  const parsedNotes = useMemo(() => {
    if (!activeLead?.comment) return [];
    return activeLead.comment
      .split(/\r?\n|\|/)
      .map((s) => s.trim())
      .filter(Boolean);
  }, [activeLead]);

  const handleSaveNote = async (note: { type: string; details: string }) => {
    if (!activeLead || !can("lead.update")) return;
    try {
      await crmApi.updateEnquiryComment(
        activeLead.id,
        `[${note.type}] ${note.details}`.trim()
      );
      await queryClient.invalidateQueries({ queryKey: ["crm-leads-data"] });
      toast.success("Note added to lead history.");
    } catch {
      toast.error("Could not save note.");
    }
  };

  const handleExport = () => {
    if (!activeLead) return;
    exportCsvRows(
      `lead-history-${activeLead.name.toLowerCase().replace(/\s+/g, "-")}.csv`,
      ["Time", "Activity", "Details", "By"],
      timelineItems.map((i) => [i.timeLabel, i.title, i.subtitle, i.actor])
    );
  };

  return (
    <div className="space-y-4 font-jakarta pb-8">
      <CrmPageHeader
        title="Lead history"
        subtitle="See Complete Activity Timeline For Each Lead."
        onExport={handleExport}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Panel: All Leads */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-bold text-[#0B132B]">All Leads</h2>
            {leadSearch && (
              <button
                type="button"
                onClick={() => setLeadSearch("")}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                title="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={leadSearch}
              onChange={(e) => setLeadSearch(e.target.value)}
              placeholder="Search Leads.."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-slate-50/50 text-[12px] text-[#0B132B] placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2]"
            />
          </div>

          <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto no-scrollbar">
            {filteredLeads.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No leads found.
              </div>
            ) : (
              filteredLeads.map((lead) => {
                const isSelected = activeLead?.id === lead.id;
                return (
                  <button
                    key={lead.id}
                    type="button"
                    onClick={() => setSelectedLeadId(lead.id)}
                    className={`w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer rounded-lg ${
                      isSelected
                        ? "bg-[#EBF2FF]"
                        : "bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-full bg-slate-100 text-[#0B132B] font-bold text-xs flex items-center justify-center shrink-0">
                        {lead.initials}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[12px] font-semibold text-[#0B132B] truncate">
                          {lead.name}
                        </div>
                        <div className="text-[10.5px] text-slate-400 truncate">
                          {lead.phone}
                        </div>
                      </div>
                    </div>
                    {isSelected && (
                      <MoreVertical size={14} className="text-[#0B132B] shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Panel: Selected Lead Header + Activity Timeline */}
        <div className="lg:col-span-8 space-y-3.5">
          {!activeLead ? (
            <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-xs text-slate-400">
              Select a lead from the list to view full history.
            </div>
          ) : (
            <>
              {/* Lead Top Card */}
              <div className="bg-white rounded-2xl border border-slate-100 p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-full bg-[#EBF2FF] text-[#1865F2] font-bold text-sm flex items-center justify-center shrink-0">
                    {activeLead.initials}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectLead?.(activeLead.id)}
                        className="text-[14px] font-bold text-[#0B132B] hover:text-[#1865F2] cursor-pointer"
                      >
                        {activeLead.name}
                      </button>
                      <span className="px-2 py-0.5 rounded-full bg-[#D1FAE5] text-[#059669] text-[10px] font-semibold">
                        {activeLead.status || "Active"}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 mt-0.5">
                      <span>{activeLead.phone}</span>
                      {activeLead.location !== "—" && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={11} className="text-slate-400" />
                          <span>{activeLead.location}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Interested Property Card */}
                <button
                  type="button"
                  onClick={() => onSelectLead?.(activeLead.id)}
                  className="flex items-center gap-2.5 p-2 rounded-xl border border-slate-100 hover:border-blue-200 bg-slate-50/50 text-left cursor-pointer"
                >
                  <div className="relative w-12 h-10 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                    <Image
                      src={activeLead.propertyImage}
                      alt={activeLead.property}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#0B132B] truncate max-w-[140px]">
                      {activeLead.property}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate max-w-[140px]">
                      {activeLead.project}
                    </div>
                    <div className="text-[10.5px] font-bold text-[#0B132B]">
                      {activeLead.price}
                    </div>
                  </div>
                </button>
              </div>

              {/* Sub Tabs Row */}
              <div className="flex items-center gap-4 px-1">
                {(
                  [
                    { key: "timeline", label: "Activity Timeline" },
                    { key: "details", label: "Details" },
                    { key: "notes", label: "Notes" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setDetailTab(t.key)}
                    className={`px-3 py-1.5 rounded-lg text-[11.5px] font-semibold transition-colors cursor-pointer ${
                      detailTab === t.key
                        ? "bg-[#1865F2] text-white"
                        : "text-[#0B132B] hover:text-[#1865F2]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Main Content Card */}
              <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
                {detailTab === "timeline" && (
                  <div className="space-y-4">
                    <h3 className="text-[13.5px] font-bold text-[#0B132B]">All Activity</h3>

                    <div className="relative space-y-6">
                      {timelineItems.map((item, idx) => {
                        const style = TIMELINE_STYLE[item.kind];
                        const isLast = idx === timelineItems.length - 1;
                        return (
                          <div
                            key={item.id}
                            className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start relative"
                          >
                            <div className="sm:col-span-2 text-[11px] font-medium text-[#0B132B] pt-1.5">
                              {item.timeLabel}
                            </div>

                            <div className="sm:col-span-8 flex items-start gap-3.5 relative">
                              <div className="relative flex flex-col items-center shrink-0">
                                <span
                                  className={`w-8 h-8 rounded-full flex items-center justify-center shadow-xs z-10 ${style.bg}`}
                                >
                                  {style.icon}
                                </span>
                                {!isLast && (
                                  <span className="w-[1.5px] h-10 bg-slate-200 mt-1" />
                                )}
                              </div>

                              <div className="min-w-0 pt-0.5">
                                <div className="text-[12.5px] font-bold text-[#0B132B]">
                                  {item.title}
                                </div>
                                <p className="text-[11px] text-slate-400 mt-0.5 break-words">
                                  {item.subtitle}
                                </p>
                              </div>
                            </div>

                            <div className="sm:col-span-2 sm:text-right text-[11px] text-[#0B132B] pt-1.5">
                              By {item.actor}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {detailTab === "details" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[12px]">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10.5px] text-slate-400 block">Full Name</span>
                      <span className="font-semibold text-[#0B132B]">{activeLead.name}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10.5px] text-slate-400 block">Phone / Email</span>
                      <span className="font-semibold text-[#0B132B]">
                        {activeLead.phone}
                        {activeLead.email ? ` • ${activeLead.email}` : ""}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10.5px] text-slate-400 block">Property Interest</span>
                      <span className="font-semibold text-[#0B132B]">
                        {activeLead.property} ({activeLead.price})
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <span className="text-[10.5px] text-slate-400 block">
                        Source &amp; Assignee
                      </span>
                      <span className="font-semibold text-[#0B132B]">
                        {activeLead.source || "Portal"} • {activeLead.assignedTo}
                      </span>
                    </div>
                  </div>
                )}

                {detailTab === "notes" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[13.5px] font-bold text-[#0B132B]">
                        Lead Notes ({parsedNotes.length})
                      </h3>
                      {can("lead.update") && (
                        <button
                          type="button"
                          onClick={() => setNoteModalOpen(true)}
                          className="px-3 py-1.5 rounded-lg bg-[#1865F2] text-white text-[11px] font-semibold cursor-pointer hover:bg-blue-700"
                        >
                          + Add Note
                        </button>
                      )}
                    </div>
                    {parsedNotes.length === 0 ? (
                      <p className="text-xs text-slate-400 py-4">
                        No notes added for this lead yet.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {parsedNotes.map((line, i) => (
                          <div
                            key={i}
                            className="p-3 rounded-xl bg-[#F4F8FF] border border-[#E6EEFF] text-[12px] text-[#0B132B]"
                          >
                            {line}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <AddNoteModal
        isOpen={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        onSave={handleSaveNote}
      />
    </div>
  );
};
