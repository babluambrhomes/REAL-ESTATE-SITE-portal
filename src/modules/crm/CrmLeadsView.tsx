"use client";

import { useState, useEffect, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Plus, RotateCw, Upload } from "lucide-react";
import toast from "react-hot-toast";
import { ConfirmDeleteModal } from "@/components/ui/ConfirmDeleteModal";
import { Can } from "@/guards/Can";
import { usePermissions } from "@/helpers/usePermissions";
import { propertyApi } from "@/modules/property/property.api";
import { resolvePropertyImageUrl } from "@/modules/property/property.helpers";
import { crmApi, type ApiEnquiry, type ApiFollowUp } from "@/modules/crm/crm.api";
import {
  exportLeadsToCsv,
  filterCrmLeads,
  getInitials,
  LEAD_API_STATUS_MAP,
  loadCrmLeadsFromApi,
  type CrmLeadFilters,
  type CrmLeadRow,
  type CrmLeadStats,
} from "@/modules/crm/crm.service";
import { CrmLeadsStats } from "./CrmLeadsStats";
import { CrmLeadsFilters } from "./CrmLeadsFilters";
import { CrmLeadsTable } from "./CrmLeadsTable";
import { LeadsPriorityModal } from "./LeadsPriorityModal";
import { AddNoteModal } from "./AddNoteModal";
import { ScheduleSiteVisitModal, type SiteVisitModalPayload } from "./ScheduleSiteVisitModal";
import { ScheduleFollowUpModal, type FollowUpPayload } from "./ScheduleFollowUpModal";
import { BulkAssignLeadsModal } from "./BulkAssignLeadsModal";
import { ImportLeadsModal, type ImportedLeadInput } from "./ImportLeadsModal";

interface PortalCrmLeadsProps {
  onSelectLead?: (leadId: string) => void;
  initialTab?: string;
  onTabChange?: (tab: string) => void;
}

const DEFAULT_FILTERS: Omit<CrmLeadFilters, "activeTab"> = {
  searchVal: "",
  propertyType: "Property Type",
  location: "Location",
  status: "Status",
  priority: "Priority",
  lastActive: "Last Active",
  followUp: "Follow Up",
};

export const PortalCrmLeads = ({
  onSelectLead,
  initialTab,
  onTabChange,
}: PortalCrmLeadsProps) => {
  const { can, isOrganization } = usePermissions();
  const queryClient = useQueryClient();

  const [leads, setLeads] = useState<CrmLeadRow[]>([]);
  const [selectedLeads, setSelectedLeads] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<CrmLeadStats>({
    total: "0",
    new: 0,
    siteVisit: 0,
    converted: 0,
    cancelled: 0,
  });

  const [selectedTab, setSelectedTab] = useState<string | null>(null);
  const activeTab = selectedTab ?? initialTab ?? "All Leads";
  const [filters, setFilters] = useState<Omit<CrmLeadFilters, "activeTab">>(DEFAULT_FILTERS);

  const [contextMenuLeadId, setContextMenuLeadId] = useState<string | null>(null);
  const [activeLead, setActiveLead] = useState<CrmLeadRow | null>(null);
  const [priorityModalOpen, setPriorityModalOpen] = useState(false);
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [siteVisitModalOpen, setSiteVisitModalOpen] = useState(false);
  const [followUpModalOpen, setFollowUpModalOpen] = useState(false);
  const [bulkAssignModalOpen, setBulkAssignModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);

  const canReadLead = can("lead.read");
  const canUpdateLead = can("lead.update");

  const fetchLiveLeads = useCallback(async () => {
    try {
      const result = await loadCrmLeadsFromApi();
      if (result.leadsRejected) toast.error("Could not load leads.");
      else setLeads(result.leads);
      setStats(result.stats);
    } catch {
      toast.error("Could not load leads.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    loadCrmLeadsFromApi()
      .then((result) => {
        if (!active) return;
        if (result.leadsRejected) toast.error("Could not load leads.");
        else setLeads(result.leads);
        setStats(result.stats);
      })
      .catch(() => {
        if (active) toast.error("Could not load leads.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const { data: todayReminders = [] } = useQuery<ApiFollowUp[]>({
    queryKey: ["crm-follow-ups", "today"],
    enabled: canReadLead,
    retry: false,
    queryFn: async () => {
      try {
        const res = await crmApi.getTodayFollowUps();
        const raw = res?.data as ApiFollowUp[] | { data?: ApiFollowUp[] } | undefined;
        return Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
      } catch {
        return [];
      }
    },
  });

  const invalidateCrmCaches = async (leadId?: string) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["crm-follow-ups"] }),
      queryClient.invalidateQueries({ queryKey: ["header", "recent-enquiries"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard", "leads-chart"] }),
      queryClient.invalidateQueries({ queryKey: ["properties", "tab-leads"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
      ...(leadId
        ? [queryClient.invalidateQueries({ queryKey: ["crm-enquiry-detail", leadId] })]
        : []),
    ]);
    await fetchLiveLeads();
  };

  const filteredLeads = filterCrmLeads(leads, { ...filters, activeTab });

  const updateFilter = <K extends keyof CrmLeadFilters>(key: K, value: CrmLeadFilters[K]) => {
    if (key === "activeTab") {
      setSelectedTab(value as string);
      return;
    }
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetAllFilters = () => {
    setFilters(DEFAULT_FILTERS);
    toast.success("Filters cleared");
  };

  const handleUpdateStatus = async (leadId: string, newStatus: string) => {
    if (!canUpdateLead) return toast.error("You do not have permission to update leads.");
    const previousLeads = leads;
    setContextMenuLeadId(null);
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status: newStatus } : l)));
    try {
      const apiCode = LEAD_API_STATUS_MAP[newStatus] || newStatus.toUpperCase();
      await crmApi.updateEnquiryStatus(leadId, apiCode);
      await invalidateCrmCaches(leadId);
      toast.success(`Lead status updated to ${newStatus}`);
    } catch {
      setLeads(previousLeads);
      toast.error("Could not update lead status.");
    }
  };

  const handleSavePriority = async (newPriority: string) => {
    if (!canUpdateLead) return toast.error("You do not have permission to update leads.");
    setPriorityModalOpen(false);
    if (!activeLead) return;

    const normalized: CrmLeadRow["priority"] =
      newPriority === "Hot" || newPriority === "Warm" || newPriority === "Cold" || newPriority === "Medium"
        ? newPriority
        : "Warm";

    const previousLeads = leads;
    setLeads((prev) =>
      prev.map((l) => (l.id === activeLead.id ? { ...l, priority: normalized } : l))
    );
    try {
      await crmApi.updateEnquiryComment(activeLead.id, `Priority: ${normalized}`);
      toast.success(`Priority updated to ${normalized}`);
    } catch {
      setLeads(previousLeads);
      toast.error("Could not save lead priority.");
    }
  };

  const handleSaveNote = async (note: string | { type?: string; details?: string }) => {
    if (!canUpdateLead) return toast.error("You do not have permission to update leads.");
    setNoteModalOpen(false);
    if (!activeLead) return toast.error("Please select a lead first.");

    const noteText =
      typeof note === "string" ? note : `${note?.type || "Note"}: ${note?.details || ""}`;
    try {
      await crmApi.updateEnquiryComment(activeLead.id, noteText);
      await invalidateCrmCaches(activeLead.id);
      toast.success("Note saved to lead!");
    } catch {
      toast.error("Could not save note.");
    }
  };

  const handleSaveSiteVisit = async (visitData?: SiteVisitModalPayload) => {
    if (!can("siteVisit.update") || !canUpdateLead) {
      toast.error("You do not have permission to schedule site visits.");
      return;
    }
    if (!activeLead) return;
    try {
      if (activeLead.propertyId && propertyApi.isUUID(activeLead.propertyId)) {
        const cleanPhone = activeLead.phone.replace(/[^\d+]/g, "");
        await propertyApi.bookSiteVisit({
          propertyId: activeLead.propertyId,
          visitDate: visitData?.visitDate || visitData?.date || new Date().toISOString().slice(0, 10),
          startTime: visitData?.startTime || "14:00",
          ...(visitData?.endTime ? { endTime: visitData.endTime } : {}),
          name: activeLead.name,
          ...(activeLead.email ? { email: activeLead.email } : {}),
          phone: cleanPhone || "0000000000",
          message: visitData?.meetingPoint || "Site Visit Scheduled via Portal CRM",
        });
      }
      setSiteVisitModalOpen(false);
      await handleUpdateStatus(activeLead.id, "Site Visit");
    } catch {
      toast.error("Could not schedule site visit.");
    }
  };

  const handleSaveFollowUp = async (data: FollowUpPayload) => {
    if (!canUpdateLead) {
      toast.error("You do not have permission to schedule follow-ups.");
      return;
    }
    if (!activeLead) return;
    try {
      await crmApi.createFollowUp({
        leadInquiryId: activeLead.id,
        type: data.type,
        followUpTime: data.followUpTime,
        message: data.message,
      });
      await invalidateCrmCaches(activeLead.id);
      setFollowUpModalOpen(false);
      toast.success("Follow-up scheduled!");
    } catch {
      toast.error("Could not schedule follow-up.");
    }
  };

  const handleImportLeads = async (rows: ImportedLeadInput[]) => {
    if (!canUpdateLead) {
      toast.error("You do not have permission to import leads.");
      return;
    }
    const results = await Promise.allSettled(
      rows.map((row) =>
        propertyApi.submitEnquiry({
          name: row.name,
          email: row.email,
          phone: row.phone,
          source: "ENQUIRY_FORM",
          message: row.message || "Imported via Portal CRM",
          ...(row.propertyId ? { propertyId: row.propertyId } : {}),
        })
      )
    );

    const createdRows: CrmLeadRow[] = [];
    results.forEach((res, idx) => {
      if (res.status !== "fulfilled") return;
      const created = (res.value as { data?: ApiEnquiry })?.data;
      const srcRow = rows[idx];
      const leadName = created?.name || srcRow.name;
      createdRows.push({
        id: created?.id || `imported-${Date.now()}-${idx}`,
        no: "1.",
        name: leadName,
        initials: getInitials(leadName),
        phone: created?.phone || srcRow.phone,
        email: created?.email || srcRow.email,
        propertyId: created?.property?.id,
        propertyImage: resolvePropertyImageUrl(
          created?.property?.featuredImage,
          "/images/properties/tower-popular-figma.jpg"
        ),
        property: created?.property?.title || "General Lead",
        project: created?.property?.propertyType || "Enquiry",
        price: "—",
        location: created?.property?.city || "—",
        status: "New",
        priority: "Warm",
        assignedTo: "Unassigned",
        rawCreatedAt: created?.createdAt || new Date().toISOString(),
        lastActive: "Today",
        lastActiveAction: (srcRow.message || "Imported Lead").slice(0, 32),
        rawFollowUpTime: null,
        followUpDate: "Pending",
        followUpTime: "",
        followUpColor: "text-[#EF4444] font-bold",
      });
    });

    if (createdRows.length === 0) {
      toast.error("Could not import leads. Check fields and try again.");
      return;
    }

    setLeads((prev) =>
      [...createdRows, ...prev].map((item, idx) => ({ ...item, no: `${idx + 1}.` }))
    );
    await invalidateCrmCaches();
    setImportModalOpen(false);
    toast.success(`Imported ${createdRows.length} lead(s) successfully!`);
  };

  const [pendingDeleteLeadId, setPendingDeleteLeadId] = useState<string | null>(null);
  const [isDeletingLead, setIsDeletingLead] = useState(false);

  const handleDeleteLead = async () => {
    if (!pendingDeleteLeadId) return;
    if (!can("lead.delete")) return toast.error("You do not have permission to delete leads.");
    const leadId = pendingDeleteLeadId;
    const previousLeads = leads;
    setIsDeletingLead(true);
    setContextMenuLeadId(null);
    setLeads((prev) => prev.filter((l) => l.id !== leadId));
    try {
      if (propertyApi.isUUID(leadId)) {
        await crmApi.deleteEnquiry(leadId);
        await invalidateCrmCaches(leadId);
      }
      setPendingDeleteLeadId(null);
      toast.success("Lead removed");
    } catch {
      setLeads(previousLeads);
      toast.error("Could not delete lead.");
    } finally {
      setIsDeletingLead(false);
    }
  };

  const handleOpenRowModal = (
    lead: CrmLeadRow,
    modal: "priority" | "note" | "siteVisit" | "followUp" | "assign"
  ) => {
    setContextMenuLeadId(null);
    setActiveLead(lead);
    if (modal === "priority") setPriorityModalOpen(true);
    if (modal === "note") setNoteModalOpen(true);
    if (modal === "siteVisit") setSiteVisitModalOpen(true);
    if (modal === "followUp") setFollowUpModalOpen(true);
    if (modal === "assign") setBulkAssignModalOpen(true);
  };

  return (
    <div className="space-y-6 font-jakarta pb-12 antialiased">
      {/* Header Banner */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-0.5">
          <h1 className="text-lg sm:text-[20px] font-bold text-[#0B132B] leading-tight">Leads</h1>
          <p className="text-xs text-slate-500 font-normal">
            Manage And Convert Your Property Enquiries. Respond Faster And Never Miss An Opportunity.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {canUpdateLead && (
            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Upload size={14} className="text-slate-500" />
              <span>Import Leads</span>
            </button>
          )}

          <Can action="lead.export">
            <button
              type="button"
              onClick={() => {
                if (filteredLeads.length === 0) {
                  toast("No leads to export");
                  return;
                }
                toast.success("Exporting leads to CSV...");
                exportLeadsToCsv(filteredLeads);
              }}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download size={14} className="text-slate-500" />
              <span>Export</span>
            </button>
          </Can>

          {canUpdateLead && (
            <button
              type="button"
              onClick={() => {
                const targetLead =
                  leads.find((l) => l.id === selectedLeads[0]) ?? filteredLeads[0] ?? leads[0];
                if (!targetLead) return toast("Add or import a lead first.");
                setActiveLead(targetLead);
                setNoteModalOpen(true);
              }}
              className="px-4 py-2 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={14} />
              <span>Add Notes</span>
            </button>
          )}
        </div>
      </div>

      {todayReminders.length > 0 && (
        <div className="rounded-xl border border-blue-200/80 bg-[#EFF6FF] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            <RotateCw size={14} className="text-[#1865F2] shrink-0" />
            <span className="font-bold text-[#0B132B]">
              Today&apos;s Follow-Up Reminders ({todayReminders.length}):
            </span>
            <span className="text-slate-600">
              {todayReminders
                .slice(0, 3)
                .map((r) => {
                  const matchedLead = leads.find((l) => l.id === r.leadInquiryId);
                  const timeStr = r.followUpTime
                    ? new Date(r.followUpTime).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "";
                  return `${matchedLead?.name || "Lead"} (${r.type || "CALL"}${timeStr ? ` @ ${timeStr}` : ""})`;
                })
                .join(" • ")}
            </span>
          </div>
          <button
            type="button"
            onClick={() => updateFilter("followUp", "Today")}
            className="text-xs font-bold text-[#1865F2] hover:underline cursor-pointer shrink-0"
          >
            Filter Today →
          </button>
        </div>
      )}

      <CrmLeadsStats stats={stats} />

      <div className="rounded-xl border border-slate-200/80 bg-white shadow-2xs overflow-visible">
        <CrmLeadsFilters
          leads={leads}
          filters={{ ...filters, activeTab }}
          isOrganization={isOrganization}
          canUpdateLead={canUpdateLead}
          selectedCount={selectedLeads.length}
          onChangeFilter={updateFilter}
          onTabSelect={(label) => {
            setSelectedTab(label);
            onTabChange?.(label);
          }}
          onOpenBulkAssign={() => setBulkAssignModalOpen(true)}
          onResetFilters={resetAllFilters}
        />

        <CrmLeadsTable
          leads={filteredLeads}
          loading={loading}
          isOrganization={isOrganization}
          canUpdateLead={canUpdateLead}
          selectedLeads={selectedLeads}
          contextMenuLeadId={contextMenuLeadId}
          onSelectAll={() =>
            setSelectedLeads(
              selectedLeads.length === filteredLeads.length ? [] : filteredLeads.map((l) => l.id)
            )
          }
          onToggleSelect={(id) =>
            setSelectedLeads((prev) =>
              prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
            )
          }
          onToggleContextMenu={(id) =>
            setContextMenuLeadId((prev) => (prev === id ? null : id))
          }
          onSelectLead={onSelectLead}
          onUpdateStatus={(id, s) => void handleUpdateStatus(id, s)}
          onDeleteLead={(id) => {
            setContextMenuLeadId(null);
            setPendingDeleteLeadId(id);
          }}
          onOpenModal={handleOpenRowModal}
        />
      </div>

      {isOrganization && selectedLeads.length > 0 && (
        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={() => setSelectedLeads([])}
            className="px-8 h-10 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-[12.5px] font-semibold text-[#0B132B] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (!canUpdateLead) return toast.error("You do not have permission to assign leads.");
              setBulkAssignModalOpen(true);
            }}
            className="px-9 h-10 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-[12.5px] font-semibold shadow-sm transition-colors cursor-pointer"
          >
            Save
          </button>
        </div>
      )}

      {/* Modals */}
      <LeadsPriorityModal
        isOpen={priorityModalOpen}
        onClose={() => setPriorityModalOpen(false)}
        lead={
          activeLead
            ? { name: activeLead.name, phone: activeLead.phone, priority: activeLead.priority }
            : undefined
        }
        onSave={handleSavePriority}
      />

      <AddNoteModal
        isOpen={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        onSave={handleSaveNote}
      />

      <ScheduleSiteVisitModal
        isOpen={siteVisitModalOpen}
        onClose={() => setSiteVisitModalOpen(false)}
        onSave={handleSaveSiteVisit}
      />

      <ScheduleFollowUpModal
        isOpen={followUpModalOpen}
        onClose={() => setFollowUpModalOpen(false)}
        leadName={activeLead?.name}
        onSave={handleSaveFollowUp}
      />

      <ImportLeadsModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImport={handleImportLeads}
      />

      <BulkAssignLeadsModal
        isOpen={bulkAssignModalOpen}
        onClose={() => setBulkAssignModalOpen(false)}
        selectedCount={selectedLeads.length || (activeLead ? 1 : 0)}
        availableLeads={leads}
        initialSelectedLeadIds={
          selectedLeads.length > 0 ? selectedLeads : activeLead ? [activeLead.id] : []
        }
        onAssign={async (payload) => {
          if (!canUpdateLead) return toast.error("You do not have permission to assign leads.");
          const memberNames =
            payload?.selectedMembers?.length ? payload.selectedMembers : ["Team Member"];
          const memberIds = payload?.selectedMemberIds || [];
          const targetIds =
            payload?.selectedLeadIds?.length
              ? payload.selectedLeadIds
              : selectedLeads.length > 0
                ? selectedLeads
                : activeLead
                  ? [activeLead.id]
                  : [];

          if (targetIds.length === 0) return toast.error("No leads selected.");

          try {
            await Promise.all(
              targetIds.map((id, idx) => {
                const slot = idx % memberNames.length;
                const chosenMemberId = memberIds[slot] || memberIds[0];
                const chosenMemberName = memberNames[slot] || memberNames[0];
                return chosenMemberId
                  ? crmApi.assignLead(id, chosenMemberId)
                  : crmApi.updateEnquiryComment(id, `Assigned to: ${chosenMemberName}`);
              })
            );
            setSelectedLeads([]);
            setBulkAssignModalOpen(false);
            await invalidateCrmCaches();
            toast.success(`Assigned ${targetIds.length} lead(s) to ${memberNames.join(", ")}!`);
          } catch {
            toast.error("Could not assign selected leads.");
          }
        }}
      />
      <ConfirmDeleteModal
        isOpen={Boolean(pendingDeleteLeadId)}
        title="Delete Lead?"
        description="Are you sure you want to permanently remove this lead enquiry?"
        isDeleting={isDeletingLead}
        onCancel={() => setPendingDeleteLeadId(null)}
        onConfirm={() => void handleDeleteLead()}
      />
    </div>
  );
};
