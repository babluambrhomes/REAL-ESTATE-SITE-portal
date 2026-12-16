"use client";

import { useState, useEffect, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import {
  Search,
  Phone,
  MoreHorizontal,
  Plus,
  Download,
  Upload,
  User,
  RotateCw,
  ClipboardList,
  Target,
  Edit3,
  Trash2,
  RotateCcw,
} from "lucide-react";
import {
  LeadsPriorityModal,
  AddNoteModal,
  ScheduleSiteVisitModal,
  ScheduleFollowUpModal,
  BulkAssignLeadsModal,
  ImportLeadsModal,
  type FollowUpPayload,
  type ImportedLeadInput,
  type SiteVisitModalPayload,
} from "@/components/shared/PortalModals";
import { crmApi, type ApiEnquiry, type ApiFollowUp } from "@/lib/features/crm/crmApi";
import { propertyApi } from "@/lib/features/property/propertyApi";
import {
  formatPriceInr,
  isUnoptimizedPropertyImage,
  resolvePropertyImageUrl,
} from "@/lib/features/property/propertyAdapter";
import { LeadStatus } from "@/types";
import { usePermissions } from "@/lib/auth/usePermissions";
import { Can } from "@/components/auth/Can";
import toast from "react-hot-toast";

interface CrmLeadRow {
  id: string;
  no: string;
  name: string;
  initials: string;
  phone: string;
  email?: string;
  propertyId?: string;
  propertyImage: string;
  property: string;
  project: string;
  price: string;
  location: string;
  status: string;
  priority: "Hot" | "Warm" | "Cold" | "Medium";
  assignedTo: string;
  rawCreatedAt: string;
  lastActive: string;
  lastActiveAction: string;
  rawFollowUpTime: string | null;
  followUpDate: string;
  followUpTime: string;
  followUpColor: string;
}

const LEAD_STATUS_PIPELINE_OPTIONS = [
  "New",
  "Contacted",
  "Site Visit",
  "Negotiation",
  "Converted",
  "Not Respond",
] as const;

interface PortalCrmLeadsProps {
  onSelectLead?: (leadId: string) => void;
  initialTab?: string;
  onTabChange?: (tab: string) => void;
}

async function loadCrmLeadsFromApi(): Promise<{
  leads: CrmLeadRow[];
  leadsRejected: boolean;
  stats: { total: string; new: number; siteVisit: number; converted: number; cancelled: number };
}> {
  const [leadsRes, statsRes] = await Promise.allSettled([
    crmApi.getEnquiries({ limit: 50 }),
    crmApi.getEnquiryStats(),
  ]);

  const followUpMap = new Map<string, { followUpTime: string; type: string }>();
  let mapped: CrmLeadRow[] = [];
  const leadsRejected = leadsRes.status === "rejected";

  if (leadsRes.status === "fulfilled") {
    const payload = leadsRes.value?.data;
    const enquiriesList: ApiEnquiry[] = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.data)
        ? payload.data
        : [];

    if (enquiriesList.length > 0) {
      try {
        const followUpsRes = await crmApi.getFollowUps({ limit: 50 });
        const rawFu = followUpsRes?.data as
          | Array<{ leadInquiryId?: string; followUpTime?: string; type?: string; status?: string }>
          | { data?: Array<{ leadInquiryId?: string; followUpTime?: string; type?: string; status?: string }> }
          | undefined;
        const fuList = Array.isArray(rawFu)
          ? rawFu
          : Array.isArray(rawFu?.data)
            ? rawFu.data
            : [];
        for (const fu of fuList) {
          if (
            fu.leadInquiryId &&
            fu.followUpTime &&
            fu.status !== "CANCELLED" &&
            !followUpMap.has(fu.leadInquiryId)
          ) {
            followUpMap.set(fu.leadInquiryId, {
              followUpTime: fu.followUpTime,
              type: fu.type || "CALL",
            });
          }
        }
      } catch {
        // Follow-ups endpoint may be unavailable when no follow-ups exist yet
      }
    }

    const statusLabelMap: Record<string, string> = {
      NEW: "New",
      CONTACTED: "Contacted",
      IN_PROGRESS: "Contacted",
      SITE_VISIT: "Site Visit",
      CONFIRMED: "Site Visit",
      RESCHEDULED: "Site Visit",
      NEGOTIATION: "Negotiation",
      WON: "Converted",
      COMPLETED: "Converted",
      CONVERTED: "Converted",
      CLOSED_WON: "Converted",
      LOST: "Not Respond",
      NO_SHOW: "Not Respond",
      NOT_RESPOND: "Not Respond",
      CANCELLED: "Not Respond",
      CLOSED_LOST: "Not Respond",
    };

    mapped = enquiriesList.map((item, idx) => {
      const commentText = item.comment || "";
      const priorityMatch = /Priority:\s*(Hot|Warm|Cold|Medium)/i.exec(commentText);
      const rawPriority = priorityMatch
        ? priorityMatch[1][0].toUpperCase() + priorityMatch[1].slice(1).toLowerCase()
        : commentText.toLowerCase().includes("hot")
          ? "Hot"
          : "Warm";
      const detectedPriority: CrmLeadRow["priority"] =
        rawPriority === "Hot" ||
        rawPriority === "Warm" ||
        rawPriority === "Cold" ||
        rawPriority === "Medium"
          ? rawPriority
          : "Warm";

      const assignedMatch = /Assigned to:\s*([^\n\r|]+)/i.exec(commentText);
      const serverAssignee =
        typeof item.assignedTo === "string"
          ? item.assignedTo
          : item.assignedTo
            ? [item.assignedTo.firstName, item.assignedTo.lastName].filter(Boolean).join(" ") ||
              item.assignedTo.name ||
              item.assignedTo.email ||
              ""
            : "";
      const detectedAssignee = serverAssignee || assignedMatch?.[1]?.trim() || "Unassigned";

      const numericMinPrice =
        item.property?.minPrice !== undefined && item.property?.minPrice !== null
          ? Number(item.property.minPrice)
          : NaN;

      const createdLabel = item.createdAt
        ? new Date(item.createdAt).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
          })
        : "—";

      const scheduledFollowUp = followUpMap.get(item.id);
      const fuDate = scheduledFollowUp
        ? new Date(scheduledFollowUp.followUpTime).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
          })
        : null;
      const fuTime = scheduledFollowUp
        ? new Date(scheduledFollowUp.followUpTime).toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
          })
        : "";

      const leadDisplayName = item.name || "Unnamed Lead";
      const initials =
        leadDisplayName
          .split(" ")
          .filter(Boolean)
          .slice(0, 2)
          .map((part) => part[0]?.toUpperCase() ?? "")
          .join("") || "L";

      return {
        id: item.id,
        no: `${idx + 1}.`,
        name: leadDisplayName,
        initials,
        phone: item.phone || "—",
        email: item.email,
        propertyId: item.property?.id,
        propertyImage: resolvePropertyImageUrl(
          item.property?.featuredImage,
          "/images/properties/tower-popular-figma.jpg"
        ),
        property: item.property?.title || "Property Enquiry",
        project: item.property?.propertyType || "Enquiry",
        price: !Number.isNaN(numericMinPrice) ? formatPriceInr(numericMinPrice) : "—",
        location: item.property?.city || "—",
        status: statusLabelMap[item.status] || item.status || "New",
        priority: detectedPriority,
        assignedTo: detectedAssignee,
        rawCreatedAt: item.createdAt || "",
        lastActive: createdLabel,
        lastActiveAction: item.message ? item.message.slice(0, 32) : "Enquiry Submitted",
        rawFollowUpTime: scheduledFollowUp?.followUpTime ?? null,
        followUpDate: scheduledFollowUp
          ? `${scheduledFollowUp.type} • ${fuDate}`
          : item.status === "NEW"
            ? "Pending"
            : "—",
        followUpTime: fuTime,
        followUpColor: scheduledFollowUp
          ? "text-[#1865F2] font-bold"
          : item.status === "NEW"
            ? "text-[#EF4444] font-bold"
            : "text-slate-400",
      };
    });
  }

  const s =
    statsRes.status === "fulfilled" && statsRes.value?.data
      ? statsRes.value.data
      : null;
  const totalNum = s?.total ?? mapped.length;

  return {
    leads: mapped,
    leadsRejected,
    stats: {
      total: totalNum.toLocaleString("en-IN"),
      new: s?.new ?? s?.NEW ?? mapped.filter((l) => l.status === "New").length,
      siteVisit:
        s?.siteVisit ??
        s?.SITE_VISIT ??
        mapped.filter((l) => l.status === "Site Visit").length,
      converted:
        s?.won ??
        s?.WON ??
        s?.converted ??
        s?.CONVERTED ??
        mapped.filter((l) => l.status === "Converted").length,
      cancelled:
        s?.lost ??
        s?.LOST ??
        s?.noShow ??
        s?.NO_SHOW ??
        s?.cancelled ??
        s?.CANCELLED ??
        s?.NOT_RESPOND ??
        s?.closedLost ??
        mapped.filter((l) => l.status === "Not Respond" || l.status === "0 Respond").length,
    },
  };
}

export const PortalCrmLeads = ({
  onSelectLead,
  initialTab,
  onTabChange,
}: PortalCrmLeadsProps) => {
  const { can } = usePermissions();
  const queryClient = useQueryClient();
  const [selectedTab, setSelectedTab] = useState<string | null>(null);
  const activeTab = selectedTab ?? initialTab ?? "All Leads";
  const [leads, setLeads] = useState<CrmLeadRow[]>([]);
  const [selectedLeads, setSelectedLeads] = useState<string[]>([]);
  const [stats, setStats] = useState({
    total: "0",
    new: 0,
    siteVisit: 0,
    converted: 0,
    cancelled: 0,
  });
  const [loading, setLoading] = useState(true);

  const handleSelectAll = () => {
    if (selectedLeads.length === filteredLeads.length) {
      setSelectedLeads([]);
    } else {
      setSelectedLeads(filteredLeads.map((l) => l.id));
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedLeads((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const fetchLiveLeads = useCallback(async () => {
    try {
      const result = await loadCrmLeadsFromApi();
      if (result.leadsRejected) {
        toast.error("Could not load leads.");
      } else {
        setLeads(result.leads);
      }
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
        if (result.leadsRejected) {
          toast.error("Could not load leads.");
        } else {
          setLeads(result.leads);
        }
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

  const [searchVal, setSearchVal] = useState("");
  const [filterPropertyType, setFilterPropertyType] = useState("Property Type");
  const [filterLocation, setFilterLocation] = useState("Location");
  const [filterStatus, setFilterStatus] = useState("Status");
  const [filterPriority, setFilterPriority] = useState("Priority");
  const [filterLastActive, setFilterLastActive] = useState("Last Active");
  const [filterFollowUp, setFilterFollowUp] = useState("Follow Up");
  const [contextMenuLeadId, setContextMenuLeadId] = useState<string | null>(null);

  // Modal controls
  const [priorityModalOpen, setPriorityModalOpen] = useState(false);
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [siteVisitModalOpen, setSiteVisitModalOpen] = useState(false);
  const [followUpModalOpen, setFollowUpModalOpen] = useState(false);
  const [bulkAssignModalOpen, setBulkAssignModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [activeLead, setActiveLead] = useState<CrmLeadRow | null>(null);

  const { data: todayReminders = [] } = useQuery<ApiFollowUp[]>({
    queryKey: ["crm-follow-ups", "today"],
    enabled: can("lead.read"),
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

  const handleUpdateStatus = async (leadId: string, newStatus: string) => {
    if (!can("lead.update")) {
      toast.error("You do not have permission to update leads.");
      return;
    }
    const statusApiMap: Record<string, string> = {
      New: LeadStatus.NEW,
      Contacted: LeadStatus.CONTACTED,
      "Site Visit": LeadStatus.SITE_VISIT,
      Negotiation: LeadStatus.NEGOTIATION,
      Converted: LeadStatus.WON,
      "0 Respond": LeadStatus.LOST,
      "Not Respond": LeadStatus.LOST,
    };
    const previousLeads = leads;
    setContextMenuLeadId(null);
    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, status: newStatus } : l))
    );
    try {
      const apiCode = statusApiMap[newStatus] || newStatus.toUpperCase();
      await crmApi.updateEnquiryStatus(leadId, apiCode);
      await invalidateCrmCaches(leadId);
      toast.success(`Lead status updated to ${newStatus}`);
    } catch {
      setLeads(previousLeads);
      toast.error("Could not update lead status.");
    }
  };

  const handleSavePriority = async (newPriority: string) => {
    if (!can("lead.update")) {
      toast.error("You do not have permission to update leads.");
      return;
    }
    setPriorityModalOpen(false);
    if (!activeLead) return;
    const normalizedPriority: CrmLeadRow["priority"] =
      newPriority === "Hot" ||
      newPriority === "Warm" ||
      newPriority === "Cold" ||
      newPriority === "Medium"
        ? newPriority
        : "Warm";
    const previousLeads = leads;
    setLeads((prev) =>
      prev.map((l) =>
        l.id === activeLead.id ? { ...l, priority: normalizedPriority } : l
      )
    );
    try {
      await crmApi.updateEnquiryComment(
        activeLead.id,
        `Priority: ${normalizedPriority}`
      );
      toast.success(`Priority updated to ${normalizedPriority}`);
    } catch {
      setLeads(previousLeads);
      toast.error("Could not save lead priority.");
    }
  };

  const handleSaveNote = async (note: string | { type?: string; details?: string }) => {
    if (!can("lead.update")) {
      toast.error("You do not have permission to update leads.");
      return;
    }
    setNoteModalOpen(false);
    const noteText =
      typeof note === "string" ? note : `${note?.type || "Note"}: ${note?.details || ""}`;
    if (!activeLead) {
      toast.error("Please select a lead first.");
      return;
    }
    try {
      await crmApi.updateEnquiryComment(activeLead.id, noteText);
      await invalidateCrmCaches(activeLead.id);
      toast.success("Note saved to lead!");
    } catch {
      toast.error("Could not save note.");
    }
  };

  const handleSaveSiteVisit = async (visitData?: SiteVisitModalPayload) => {
    if (!can("siteVisit.update") || !can("lead.update")) {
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
    if (!can("lead.update")) {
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
      const formattedDate = new Date(data.followUpTime).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      });
      const formattedTime = new Date(data.followUpTime).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      });
      setLeads((prev) =>
        prev.map((l) =>
          l.id === activeLead.id
            ? {
                ...l,
                followUpDate: `${data.type} • ${formattedDate}`,
                followUpTime: formattedTime,
                followUpColor: "text-[#1865F2] font-bold",
              }
            : l
        )
      );
      await invalidateCrmCaches(activeLead.id);
      setFollowUpModalOpen(false);
      toast.success("Follow-up scheduled!");
    } catch {
      toast.error("Could not schedule follow-up.");
    }
  };

  const handleImportLeads = async (rows: ImportedLeadInput[]) => {
    if (!can("lead.update")) {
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
        })
      )
    );
    const createdRows: CrmLeadRow[] = [];
    results.forEach((res, idx) => {
      if (res.status === "fulfilled") {
        const created = (res.value as { data?: ApiEnquiry })?.data;
        const srcRow = rows[idx];
        const leadName = created?.name || srcRow.name;
        const initials =
          leadName
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() ?? "")
            .join("") || "L";
        createdRows.push({
          id: created?.id || `imported-${Date.now()}-${idx}`,
          no: "1.",
          name: leadName,
          initials,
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
      }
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

  const handleDeleteLead = async (leadId: string) => {
    if (!can("lead.delete")) {
      toast.error("You do not have permission to delete leads.");
      return;
    }
    const previousLeads = leads;
    setContextMenuLeadId(null);
    setLeads((prev) => prev.filter((l) => l.id !== leadId));
    if (propertyApi.isUUID(leadId)) {
      try {
        await crmApi.deleteEnquiry(leadId);
        await invalidateCrmCaches(leadId);
      } catch {
        setLeads(previousLeads);
        toast.error("Could not delete lead.");
        return;
      }
    }
    toast.success("Lead removed");
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "New":
        return "bg-[#EAF2FF] text-[#1865F2] border-[#BFDBFE]";
      case "Contacted":
        return "bg-[#FEF9C3] text-[#A16207] border-[#FDE047]";
      case "Site Visit":
        return "bg-[#F3E8FF] text-[#7E22CE] border-[#E9D5FF]";
      case "Converted":
        return "bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]";
      case "0 Respond":
      case "Not Respond":
        return "bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]";
      case "Negotiation":
        return "bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]";
      default:
        return "bg-slate-50 text-slate-700 border-slate-200";
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "Hot":
        return "bg-[#FEE2E2] text-[#EF4444] border-[#FECACA]";
      case "Warm":
        return "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]";
      case "Cold":
        return "bg-[#EEF2FF] text-[#6366F1] border-[#E0E7FF]";
      case "Medium":
        return "bg-[#E0F2FE] text-[#0284C7] border-[#BAE6FD]";
      default:
        return "bg-slate-50 text-slate-600 border-slate-200";
    }
  };

  const isSameDay = (dateA: Date, dateB: Date) =>
    dateA.getFullYear() === dateB.getFullYear() &&
    dateA.getMonth() === dateB.getMonth() &&
    dateA.getDate() === dateB.getDate();

  const filteredLeads = leads.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchVal.toLowerCase()) ||
      item.phone.includes(searchVal) ||
      item.property.toLowerCase().includes(searchVal.toLowerCase()) ||
      item.location.toLowerCase().includes(searchVal.toLowerCase());

    if (!matchesSearch) return false;
    if (
      filterPropertyType !== "Property Type" &&
      !item.project.toLowerCase().includes(filterPropertyType.toLowerCase())
    ) {
      return false;
    }
    if (
      filterLocation !== "Location" &&
      filterLocation !== "All" &&
      !item.location.toLowerCase().includes(filterLocation.toLowerCase())
    ) {
      return false;
    }
    if (filterStatus !== "Status" && filterStatus !== "All" && item.status !== filterStatus) {
      return false;
    }
    if (
      filterPriority !== "Priority" &&
      filterPriority !== "All" &&
      item.priority !== filterPriority
    ) {
      return false;
    }

    if (filterLastActive !== "Last Active") {
      if (!item.rawCreatedAt) return false;
      const createdDate = new Date(item.rawCreatedAt);
      const now = new Date();
      if (filterLastActive === "Today" && !isSameDay(createdDate, now)) return false;
      if (filterLastActive === "Yesterday") {
        const yesterday = new Date(now);
        yesterday.setDate(now.getDate() - 1);
        if (!isSameDay(createdDate, yesterday)) return false;
      }
      if (filterLastActive === "Last 7 Days") {
        const sevenDaysAgo = new Date(now);
        sevenDaysAgo.setDate(now.getDate() - 7);
        if (createdDate < sevenDaysAgo) return false;
      }
    }

    if (filterFollowUp !== "Follow Up") {
      if (filterFollowUp === "Pending") {
        if (item.followUpDate !== "Pending") return false;
      } else {
        if (!item.rawFollowUpTime) return false;
        const fuDate = new Date(item.rawFollowUpTime);
        const now = new Date();
        if (filterFollowUp === "Today" && !isSameDay(fuDate, now)) return false;
        if (filterFollowUp === "Tomorrow") {
          const tomorrow = new Date(now);
          tomorrow.setDate(now.getDate() + 1);
          if (!isSameDay(fuDate, tomorrow)) return false;
        }
      }
    }

    if (activeTab === "All Leads") return true;
    if (activeTab === "New") return item.status === "New";
    if (activeTab === "Contacted") return item.status === "Contacted";
    if (activeTab === "Site Visit") return item.status === "Site Visit";
    if (activeTab === "Negotiation") return item.status === "Negotiation";
    if (activeTab === "Converted") return item.status === "Converted";
    if (activeTab === "Not Respond")
      return item.status === "0 Respond" || item.status === "Not Respond";
    return true;
  });

  const resetAllFilters = () => {
    setSearchVal("");
    setFilterPropertyType("Property Type");
    setFilterLocation("Location");
    setFilterStatus("Status");
    setFilterPriority("Priority");
    setFilterLastActive("Last Active");
    setFilterFollowUp("Follow Up");
    toast.success("Filters cleared");
  };

  return (
    <div className="space-y-6 font-jakarta pb-12 antialiased">
      {/* 1. Header Banner & Buttons (Figma 1:1) */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-0.5">
          <h1 className="text-lg sm:text-[20px] font-bold text-[#0B132B] leading-tight">
            Leads
          </h1>
          <p className="text-xs text-slate-500 font-normal">
            Manage And Convert Your Property Enquiries. Respond Faster And Never Miss An Opportunity.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Import Leads Button */}
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className={`px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors ${
              can("lead.update") ? "" : "hidden"
            }`}
          >
            <Upload size={14} className="text-slate-500" />
            <span>Import Leads</span>
          </button>

          {/* Export Button */}
          <Can action="lead.export">
            <button
              type="button"
              onClick={() => {
                if (filteredLeads.length === 0) {
                  toast("No leads to export", { icon: "ℹ️" });
                  return;
                }
                toast.success("Exporting leads to CSV...");
                const headers = "ID,Name,Phone,Property,Project,Price,Location,Status,Priority\n";
                const rows = filteredLeads
                  .map(
                    (l) =>
                      `${l.id},"${l.name}","${l.phone}","${l.property}","${l.project}","${l.price}","${l.location}",${l.status},${l.priority}`
                  )
                  .join("\n");
                const blob = new Blob([headers + rows], { type: "text/csv" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `leads-export-${new Date().toISOString().slice(0, 10)}.csv`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download size={14} className="text-slate-500" />
              <span>Export</span>
            </button>
          </Can>

          {/* Add Notes Button */}
          <button
            type="button"
            onClick={() => {
              const targetLead =
                leads.find((l) => l.id === selectedLeads[0]) ??
                filteredLeads[0] ??
                leads[0];
              if (!targetLead) {
                toast("Add or import a lead first.", { icon: "ℹ️" });
                return;
              }
              setActiveLead(targetLead);
              setNoteModalOpen(true);
            }}
            className={`px-4 py-2 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer ${
              can("lead.update") ? "" : "hidden"
            }`}
          >
            <Plus size={14} />
            <span>Add Notes</span>
          </button>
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
            onClick={() => setFilterFollowUp("Today")}
            className="text-xs font-bold text-[#1865F2] hover:underline cursor-pointer shrink-0"
          >
            Filter Today →
          </button>
        </div>
      )}

      {/* 2. 5 KPI Metric Cards (Figma 1:1) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {/* Total Leads */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-4.5 shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EAF2FF] flex items-center justify-center shrink-0">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="#1865F2"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
              <path d="M18.5 10c1.38 0 2.5-1.12 2.5-2.5S19.88 5 18.5 5c-.32 0-.62.07-.9.18 1.15.79 1.9 2.1 1.9 3.57s-.75 2.78-1.9 3.57c.28.11.58.18.9.18zm1.5 4c-.18 0-.41.02-.68.06 1.34.98 2.18 2.37 2.18 3.94v2H24v-2c0-2.21-3.58-4-4-4zM5.5 10c1.38 0 2.5-1.12 2.5-2.5S6.88 5 5.5 5c-.32 0-.62.07-.9.18 1.15.79 1.9 2.1 1.9 3.57s-.75 2.78-1.9 3.57c.28.11.58.18.9.18zm-1.5 4c-.18 0-.41.02-.68.06 1.34.98 2.18 2.37 2.18 3.94v2H0v-2c0-2.21 3.58-4 4-4z" />
            </svg>
          </div>
          <div>
            <span className="text-[22px] font-black text-[#0B132B] block tracking-tight leading-tight">
              {stats.total}
            </span>
            <span className="text-[11px] font-semibold text-slate-400">Total Leads</span>
          </div>
        </div>

        {/* New Leads */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-4.5 shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#F5EEFF] flex items-center justify-center shrink-0">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle cx="8" cy="5" r="1.8" fill="#9333EA" />
              <circle cx="12" cy="4" r="1.8" fill="#9333EA" />
              <circle cx="16" cy="5" r="1.8" fill="#9333EA" />
              <path d="M3 8h18l-7 8v5l-4-2v-3L3 8z" fill="#9333EA" />
            </svg>
          </div>
          <div>
            <span className="text-[22px] font-black text-[#0B132B] block tracking-tight leading-tight">
              {stats.new}
            </span>
            <span className="text-[11px] font-semibold text-slate-400">New Leads</span>
          </div>
        </div>

        {/* Site Visit */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-4.5 shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#E6F8F0] flex items-center justify-center shrink-0">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"
                stroke="#00B887"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="9" r="2.5" fill="#00B887" />
            </svg>
          </div>
          <div>
            <span className="text-[22px] font-black text-[#0B132B] block tracking-tight leading-tight">
              {stats.siteVisit}
            </span>
            <span className="text-[11px] font-semibold text-slate-400">Site Visit</span>
          </div>
        </div>

        {/* Conversions */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-4.5 shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#FFF0ED] flex items-center justify-center shrink-0">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle cx="9" cy="4" r="1.3" fill="#EF4444" />
              <circle cx="12" cy="3" r="1.3" fill="#EF4444" />
              <circle cx="15" cy="4" r="1.3" fill="#EF4444" />
              <circle cx="10.5" cy="6" r="1.1" fill="#EF4444" />
              <circle cx="13.5" cy="6" r="1.1" fill="#EF4444" />
              <path d="M4 8.5h16l-6.5 7.5v5l-3-1.5v-3.5L4 8.5z" fill="#EF4444" />
            </svg>
          </div>
          <div>
            <span className="text-[22px] font-black text-[#0B132B] block tracking-tight leading-tight">
              {stats.converted}
            </span>
            <span className="text-[11px] font-semibold text-slate-400">Conversions</span>
          </div>
        </div>

        {/* Cancelled */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-4.5 shadow-2xs flex items-center gap-3.5 col-span-2 sm:col-span-1">
          <div className="w-11 h-11 rounded-xl bg-[#FDF2F8] flex items-center justify-center shrink-0">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle cx="12" cy="12" r="9" stroke="#EC4899" strokeWidth="2.2" />
              <path d="M5.6 18.4L18.4 5.6" stroke="#EC4899" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <span className="text-[22px] font-black text-[#0B132B] block tracking-tight leading-tight">
              {stats.cancelled}
            </span>
            <span className="text-[11px] font-semibold text-slate-400">Cancelled</span>
          </div>
        </div>
      </div>

      {/* 3. Filter Tabs (Figma 1:1) */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {[
          { label: "All Leads", count: leads.length },
          { label: "New", count: leads.filter((l) => l.status === "New").length },
          { label: "Contacted", count: leads.filter((l) => l.status === "Contacted").length },
          { label: "Site Visit", count: leads.filter((l) => l.status === "Site Visit").length },
          { label: "Negotiation", count: leads.filter((l) => l.status === "Negotiation").length },
          { label: "Converted", count: leads.filter((l) => l.status === "Converted").length },
          {
            label: "Not Respond",
            count: leads.filter(
              (l) => l.status === "Not Respond" || l.status === "0 Respond"
            ).length,
          },
        ].map((tab) => {
          const isActive = activeTab === tab.label;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => {
                setSelectedTab(tab.label);
                onTabChange?.(tab.label);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-all shrink-0 cursor-pointer flex items-center gap-2 ${
                isActive
                  ? "bg-white text-[#1865F2] border-[#1865F2] shadow-2xs font-bold"
                  : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-bold ${
                  isActive
                    ? "bg-[#EAF2FF] text-[#1865F2]"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* 4. Search & Filters Bar (Figma 1:1) */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[260px]">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            placeholder="Search leads by name , phone, location or property"
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2]"
          />
        </div>

        <select
          value={filterPropertyType}
          onChange={(e) => setFilterPropertyType(e.target.value)}
          className="h-10 px-3 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white cursor-pointer focus:outline-none focus:border-[#1865F2]"
        >
          <option value="Property Type">Property Type</option>
          <option value="Apartment">Apartment</option>
          <option value="House">House / Villa</option>
          <option value="Commercial">Commercial</option>
          <option value="Plot">Plot / Land</option>
        </select>

        <select
          value={filterLocation}
          onChange={(e) => setFilterLocation(e.target.value)}
          className="h-10 px-3 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white cursor-pointer focus:outline-none focus:border-[#1865F2]"
        >
          <option value="Location">Location</option>
          {Array.from(new Set(leads.map((l) => l.location).filter(Boolean))).map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="h-10 px-3 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white cursor-pointer focus:outline-none focus:border-[#1865F2]"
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
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
          className="h-10 px-3 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white cursor-pointer focus:outline-none focus:border-[#1865F2]"
        >
          <option value="Priority">Priority</option>
          <option value="Hot">Hot</option>
          <option value="Warm">Warm</option>
          <option value="Cold">Cold</option>
          <option value="Medium">Medium</option>
        </select>

        <select
          value={filterLastActive}
          onChange={(e) => setFilterLastActive(e.target.value)}
          className="h-10 px-3 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white cursor-pointer focus:outline-none focus:border-[#1865F2]"
        >
          <option value="Last Active">Last Active</option>
          <option value="Today">Today</option>
          <option value="Yesterday">Yesterday</option>
          <option value="Last 7 Days">Last 7 Days</option>
        </select>

        <select
          value={filterFollowUp}
          onChange={(e) => setFilterFollowUp(e.target.value)}
          className="h-10 px-3 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white cursor-pointer focus:outline-none focus:border-[#1865F2]"
        >
          <option value="Follow Up">Follow Up</option>
          <option value="Today">Today</option>
          <option value="Tomorrow">Tomorrow</option>
          <option value="Pending">Pending</option>
        </select>

        <Can action="lead.update">
          <button
            type="button"
            onClick={() => setBulkAssignModalOpen(true)}
            className="h-10 px-3.5 rounded-lg border border-slate-200 hover:border-slate-300 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            Bulk Assign
          </button>
        </Can>

        <button
          type="button"
          onClick={resetAllFilters}
          className="w-10 h-10 rounded-lg bg-[#EAF2FF] text-[#1865F2] hover:bg-blue-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          title="Reset filters"
        >
          <RotateCcw size={15} />
        </button>
      </div>

      {/* 5. Leads Table (Figma 1:1 - Exactly 10 Columns Matching Screenshot) */}
      <div className="rounded-xl border border-slate-200/80 bg-white shadow-2xs overflow-visible">
        <div className="overflow-x-auto overflow-y-visible">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-700 font-semibold text-[11.5px]">
              <tr>
                <th className="py-3 px-3 w-14">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={
                        selectedLeads.length === filteredLeads.length &&
                        filteredLeads.length > 0
                      }
                      onChange={handleSelectAll}
                      className="w-3.5 h-3.5 rounded border-slate-300 text-[#1865F2] focus:ring-[#1865F2] cursor-pointer"
                    />
                    <span>No.</span>
                  </div>
                </th>
                <th className="py-3 px-3">Lead</th>
                <th className="py-3 px-3">Property Interest</th>
                <th className="py-3 px-3">Location</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">Assigned To</th>
                <th className="py-3 px-3">Last Active</th>
                <th className="py-3 px-3">Follow-Up</th>
                <th className="py-3 px-3 text-center">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-xs text-slate-500">
                    Loading leads...
                  </td>
                </tr>
              ) : filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-xs text-slate-500">
                    No leads found matching your filters.
                  </td>
                </tr>
              ) : (
                filteredLeads.map((row) => (
                <tr
                  key={row.id}
                  className="hover:bg-slate-50/70 transition-colors relative"
                >
                  {/* 1. Checkbox + No. */}
                  <td className="py-3.5 px-3 font-medium text-slate-500 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedLeads.includes(row.id)}
                        onChange={() => handleToggleSelect(row.id)}
                        className="w-3.5 h-3.5 rounded border-slate-300 text-[#1865F2] focus:ring-[#1865F2] cursor-pointer"
                      />
                      <span>{row.no}</span>
                    </div>
                  </td>

                  {/* 2. Lead */}
                  <td className="py-3.5 px-3">
                    <div
                      onClick={() => onSelectLead?.(row.id)}
                      className="flex items-center gap-2.5 cursor-pointer group"
                    >
                      <div className="w-8 h-8 rounded-full bg-[#EAF2FF] text-[#1865F2] font-bold text-[11px] flex items-center justify-center shrink-0 border border-[#BFDBFE]">
                        {row.initials}
                      </div>
                      <div className="min-w-0">
                        <span className="font-bold text-slate-800 block text-[11.5px] group-hover:text-[#1865F2] transition-colors truncate">
                          {row.name}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium block truncate">
                          {row.phone}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* 3. Property Interest */}
                  <td className="py-3.5 px-3">
                    <div className="flex items-center gap-2">
                      <div className="relative w-11 h-9 rounded-md overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                        <Image
                          src={row.propertyImage}
                          alt={row.property}
                          fill
                          unoptimized={isUnoptimizedPropertyImage(row.propertyImage)}
                          sizes="44px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="font-bold text-slate-800 block text-[11px] truncate leading-tight">
                          {row.property}
                        </span>
                        <span className="text-[10px] text-slate-400 block truncate leading-tight">
                          {row.project}
                        </span>
                        <span className="text-[10px] font-bold text-slate-700 block leading-tight">
                          {row.price}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* 4. Location */}
                  <td className="py-3.5 px-3 text-[11.5px] text-slate-600 font-medium whitespace-nowrap">
                    {row.location}
                  </td>

                  {/* 5. Status */}
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    {can("lead.update") ? (
                      <select
                        aria-label={`Status for ${row.name}`}
                        value={
                          LEAD_STATUS_PIPELINE_OPTIONS.includes(
                            row.status as (typeof LEAD_STATUS_PIPELINE_OPTIONS)[number]
                          )
                            ? row.status
                            : "New"
                        }
                        onChange={(e) => void handleUpdateStatus(row.id, e.target.value)}
                        className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer focus:outline-none ${getStatusBadge(
                          row.status
                        )}`}
                      >
                        {LEAD_STATUS_PIPELINE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt} className="bg-white text-slate-800">
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span
                        className={`px-3 py-1 rounded-md border text-[11px] font-semibold inline-block ${getStatusBadge(
                          row.status
                        )}`}
                      >
                        {row.status}
                      </span>
                    )}
                  </td>

                  {/* 6. Priority */}
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveLead(row);
                        setPriorityModalOpen(true);
                      }}
                      className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold flex items-center gap-1 cursor-pointer hover:opacity-85 transition-opacity ${getPriorityBadge(
                        row.priority
                      )}`}
                    >
                      {row.priority === "Hot" && <span>🔥</span>}
                      {row.priority === "Warm" && <span>🔥</span>}
                      {row.priority === "Cold" && <span>❄</span>}
                      <span>{row.priority}</span>
                    </button>
                  </td>

                  {/* 7. Assigned To */}
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    {row.assignedTo === "Unassigned" || row.assignedTo === "Reassigne" ? (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveLead(row);
                          setBulkAssignModalOpen(true);
                        }}
                        className="px-2.5 py-1 rounded-md bg-[#EAF2FF] text-[#1865F2] hover:bg-blue-100 font-semibold text-[11px] transition-colors cursor-pointer"
                      >
                        Assign
                      </button>
                    ) : (
                      <span className="text-[11.5px] font-medium text-slate-700">
                        {row.assignedTo}
                      </span>
                    )}
                  </td>

                  {/* 8. Last Active */}
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <span className="font-bold text-slate-800 block text-[11px] leading-tight">
                      {row.lastActive}
                    </span>
                    <span className="text-[10px] text-slate-400 block leading-tight">
                      {row.lastActiveAction}
                    </span>
                  </td>

                  {/* 9. Follow Up */}
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    {row.followUpDate === "-" || row.followUpDate === "—" ? (
                      <span className="text-slate-400 text-[11px]">—</span>
                    ) : (
                      <div className={`text-[11px] leading-tight ${row.followUpColor}`}>
                        <span className="block">{row.followUpDate}</span>
                        <span className="block">{row.followUpTime}</span>
                      </div>
                    )}
                  </td>

                  {/* 10. Actions (Phone, WhatsApp, More...) */}
                  <td className="py-3.5 px-3 whitespace-nowrap text-center">
                    <div className="inline-flex items-center gap-1.5 relative">
                      {row.phone.replace(/[^0-9]/g, "") ? (
                        <>
                          <a
                            href={`tel:${row.phone.replace(/[^\d+]/g, "")}`}
                            className="w-7 h-7 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#1865F2] flex items-center justify-center transition-colors"
                            title="Call"
                          >
                            <Phone size={13} />
                          </a>

                          <a
                            href={`https://wa.me/${row.phone.replace(/[^0-9]/g, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-7 h-7 rounded-lg bg-[#E6F8F0] hover:bg-emerald-100 text-[#10B981] flex items-center justify-center transition-colors"
                            title="WhatsApp"
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2m.01 1.67c2.2 0 4.26.86 5.82 2.42a8.225 8.225 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24M8.53 7.33c-.16 0-.36.03-.54.27-.18.24-.7.69-.7 1.67 0 .98.72 1.93.82 2.07.1.13 1.39 2.19 3.42 3.03 1.7.7 2.05.56 2.42.53.37-.04 1.2-.49 1.37-.97.17-.47.17-.88.12-.97-.05-.08-.19-.13-.4-.24s-1.2-.59-1.39-.66-.32-.1-.46.1-.53.66-.65.8-.24.15-.45.05c-.21-.1-.89-.33-1.69-1.05-.62-.56-1.04-1.25-1.16-1.46-.12-.21-.01-.32.09-.43.1-.1.21-.24.32-.36.1-.12.14-.2.21-.34.07-.13.04-.25-.02-.35-.06-.1-.53-1.28-.73-1.75-.19-.46-.39-.4-.53-.4z" />
                            </svg>
                          </a>
                        </>
                      ) : (
                        <span className="text-[10px] text-slate-400 px-2">No phone</span>
                      )}

                      <div className="relative">
                        <button
                          type="button"
                          onClick={() =>
                            setContextMenuLeadId((prev) =>
                              prev === row.id ? null : row.id
                            )
                          }
                          className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
                          title="More options"
                        >
                          <MoreHorizontal size={14} />
                        </button>

                        {/* Figma 1:1 Context Menu Popup */}
                        {contextMenuLeadId === row.id && (
                          <div className="absolute right-0 top-full mt-1.5 z-50 w-52 bg-white rounded-xl shadow-xl border border-slate-100 py-1.5 text-left animate-in fade-in zoom-in-95 duration-150">
                            {/* 1. customer profile */}
                            <button
                              type="button"
                              onClick={() => {
                                setContextMenuLeadId(null);
                                onSelectLead?.(row.id);
                              }}
                              className="w-full px-3.5 py-2 hover:bg-blue-50 text-[#1865F2] text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer"
                            >
                              <User size={14} className="text-[#1865F2]" />
                              <span>customer profile</span>
                            </button>

                            {/* 2. Schedule Follow-up */}
                            <button
                              type="button"
                              onClick={() => {
                                setContextMenuLeadId(null);
                                setActiveLead(row);
                                setFollowUpModalOpen(true)
                              }}
                              className={`w-full px-3.5 py-2 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
                                can("lead.update") ? "" : "hidden"
                              }`}
                            >
                              <RotateCw size={14} className="text-slate-500" />
                              <span>Schedule Follow-up</span>
                            </button>

                            {/* 3. Schedule Site Visit */}
                            <button
                              type="button"
                              onClick={() => {
                                setContextMenuLeadId(null);
                                setActiveLead(row);
                                setSiteVisitModalOpen(true);
                              }}
                              className={`w-full px-3.5 py-2 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
                                can("lead.update") ? "" : "hidden"
                              }`}
                            >
                              <ClipboardList size={14} className="text-slate-500" />
                              <span>Schedule Site Visit</span>
                            </button>

                            {/* 4. Change Priority */}
                            <button
                              type="button"
                              onClick={() => {
                                setContextMenuLeadId(null);
                                setActiveLead(row);
                                setPriorityModalOpen(true);
                              }}
                              className={`w-full px-3.5 py-2 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
                                can("lead.update") ? "" : "hidden"
                              }`}
                            >
                              <Target size={14} className="text-slate-500" />
                              <span>Change Priority</span>
                            </button>

                            {/* 5. Add Note */}
                            <button
                              type="button"
                              onClick={() => {
                                setContextMenuLeadId(null);
                                setActiveLead(row);
                                setNoteModalOpen(true);
                              }}
                              className={`w-full px-3.5 py-2 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
                                can("lead.update") ? "" : "hidden"
                              }`}
                            >
                              <Edit3 size={14} className="text-slate-500" />
                              <span>Add Note</span>
                            </button>

                            {/* 7. Delete */}
                            <Can action="lead.delete">
                              <button
                                type="button"
                                onClick={() => void handleDeleteLead(row.id)}
                                className="w-full px-3.5 py-2 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer"
                              >
                                <Trash2 size={14} className="text-slate-500" />
                                <span>Delete</span>
                              </button>
                            </Can>
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals Mounted */}
      <LeadsPriorityModal
        isOpen={priorityModalOpen}
        onClose={() => setPriorityModalOpen(false)}
        lead={
          activeLead
            ? {
                name: activeLead.name,
                phone: activeLead.phone,
                priority: activeLead.priority,
              }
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
        onAssign={async (payload) => {
          if (!can("lead.update")) {
            toast.error("You do not have permission to assign leads.");
            return;
          }
          const assigneeLabel = payload?.selectedMembers?.[0] || "Team Member";
          const assigneeMemberId = payload?.selectedMemberIds?.[0];
          const targetIds =
            selectedLeads.length > 0
              ? selectedLeads
              : activeLead
              ? [activeLead.id]
              : [];
          if (targetIds.length === 0) {
            toast.error("No leads selected.");
            return;
          }
          try {
            await Promise.all(
              targetIds.map((id) =>
                assigneeMemberId
                  ? crmApi.assignLead(id, assigneeMemberId)
                  : crmApi.updateEnquiryComment(id, `Assigned to: ${assigneeLabel}`)
              )
            );
            setLeads((prev) =>
              prev.map((l) =>
                targetIds.includes(l.id) ? { ...l, assignedTo: assigneeLabel } : l
              )
            );
            setSelectedLeads([]);
            setBulkAssignModalOpen(false);
            await invalidateCrmCaches();
            toast.success(`Assigned ${targetIds.length} lead(s) to ${assigneeLabel}!`);
          } catch {
            toast.error("Could not assign selected leads.");
          }
        }}
      />
    </div>
  );
};
