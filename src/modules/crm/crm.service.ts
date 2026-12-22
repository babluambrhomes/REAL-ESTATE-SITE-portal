import { crmApi, type ApiEnquiry } from "./crm.api";
import {
  formatPriceInr,
  resolvePropertyImageUrl,
} from "@/modules/property/property.helpers";
import { LeadStatus } from "@/types";

// ============================================================
// Types & Constants
// ============================================================

export interface CrmLeadRow {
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

export interface CrmLeadStats {
  total: string;
  new: number;
  siteVisit: number;
  converted: number;
  cancelled: number;
}

export interface CrmLeadFilters {
  activeTab: string;
  searchVal: string;
  propertyType: string;
  location: string;
  status: string;
  priority: string;
  lastActive: string;
  followUp: string;
}

export const LEAD_STATUS_PIPELINE_OPTIONS = [
  "New",
  "Contacted",
  "Site Visit",
  "Negotiation",
  "Converted",
  "Not Respond",
] as const;

export const LEAD_API_STATUS_MAP: Record<string, string> = {
  New: LeadStatus.NEW,
  Contacted: LeadStatus.CONTACTED,
  "Site Visit": LeadStatus.SITE_VISIT,
  Negotiation: LeadStatus.NEGOTIATION,
  Converted: LeadStatus.WON,
  "0 Respond": LeadStatus.LOST,
  "Not Respond": LeadStatus.LOST,
};

export const ENQUIRY_DETAIL_STATUS_LABELS: Record<string, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  SITE_VISIT: "Site Visit",
  CONFIRMED: "Confirmed",
  RESCHEDULED: "Rescheduled",
  NEGOTIATION: "Negotiation",
  WON: "Converted",
  COMPLETED: "Completed",
  CONVERTED: "Converted",
  LOST: "Not Responding",
  NO_SHOW: "No Show",
  NOT_RESPOND: "Not Responding",
  CANCELLED: "Cancelled",
};

export const ENQUIRY_SOURCE_LABELS: Record<string, string> = {
  ENQUIRY_FORM: "Enquiry Form",
  WHATSAPP: "WhatsApp",
  CALL_NOW: "Call Now",
  REQUEST_CALL_BACK: "Callback Request",
  CONTACT: "Contact Page",
};

export const DETAIL_STATUS_OPTIONS: Array<{ label: string; apiCode: string }> = [
  { label: "New", apiCode: LeadStatus.NEW },
  { label: "Contacted", apiCode: LeadStatus.CONTACTED },
  { label: "Site Visit", apiCode: LeadStatus.SITE_VISIT },
  { label: "Negotiation", apiCode: LeadStatus.NEGOTIATION },
  { label: "Converted", apiCode: LeadStatus.WON },
  { label: "Not Responding", apiCode: LeadStatus.LOST },
];

export const ENQUIRY_STATUS_LABELS: Record<string, string> = {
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

const STATUS_BADGE_MAP: Record<string, string> = {
  New: "bg-[#EAF2FF] text-[#1865F2] border-[#BFDBFE]",
  Contacted: "bg-[#FEF9C3] text-[#A16207] border-[#FDE047]",
  "Site Visit": "bg-[#F3E8FF] text-[#7E22CE] border-[#E9D5FF]",
  Converted: "bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]",
  "0 Respond": "bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]",
  "Not Respond": "bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]",
  Negotiation: "bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]",
};

const PRIORITY_BADGE_MAP: Record<string, string> = {
  Hot: "bg-[#FEE2E2] text-[#EF4444] border-[#FECACA]",
  Warm: "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]",
  Cold: "bg-[#EEF2FF] text-[#6366F1] border-[#E0E7FF]",
  Medium: "bg-[#E0F2FE] text-[#0284C7] border-[#BAE6FD]",
};

// ============================================================
// Badge & Formatting Helpers
// ============================================================

export const getLeadStatusBadgeClass = (status: string): string =>
  STATUS_BADGE_MAP[status] ?? "bg-slate-50 text-slate-700 border-slate-200";

export const getLeadPriorityBadgeClass = (priority: string): string =>
  PRIORITY_BADGE_MAP[priority] ?? "bg-slate-50 text-slate-600 border-slate-200";

export const getInitials = (name: string): string =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "L";

export const detectPriorityFromComment = (comment: string): CrmLeadRow["priority"] => {
  const match = /Priority:\s*(Hot|Warm|Cold|Medium)/i.exec(comment);
  const candidate = match
    ? match[1][0].toUpperCase() + match[1].slice(1).toLowerCase()
    : comment.toLowerCase().includes("hot")
      ? "Hot"
      : "Warm";

  if (candidate === "Hot" || candidate === "Warm" || candidate === "Cold" || candidate === "Medium") {
    return candidate;
  }
  return "Warm";
};

export const resolveAssignee = (item: ApiEnquiry, comment: string): string => {
  const serverAssignee =
    typeof item.assignedTo === "string"
      ? item.assignedTo
      : item.assignedTo
        ? [item.assignedTo.firstName, item.assignedTo.lastName].filter(Boolean).join(" ") ||
          item.assignedTo.name ||
          item.assignedTo.email ||
          ""
        : "";
  if (serverAssignee) return serverAssignee;
  const assignedMatch = /Assigned to:\s*([^\n\r|]+)/i.exec(comment);
  return assignedMatch?.[1]?.trim() || "Unassigned";
};

// ============================================================
// Data Loaders & Mappers
// ============================================================

const loadFollowUpMap = async (): Promise<
  Map<string, { followUpTime: string; type: string }>
> => {
  const followUpMap = new Map<string, { followUpTime: string; type: string }>();
  try {
    const followUpsRes = await crmApi.getFollowUps({ limit: 50 });
    const raw = followUpsRes?.data as
      | Array<{ leadInquiryId?: string; followUpTime?: string; type?: string; status?: string }>
      | { data?: Array<{ leadInquiryId?: string; followUpTime?: string; type?: string; status?: string }> }
      | undefined;
    const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];

    for (const fu of list) {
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
    // Follow-ups optional — list still loads even if follow-ups fail
  }
  return followUpMap;
};

const mapEnquiryToRow = (
  item: ApiEnquiry,
  idx: number,
  followUpMap: Map<string, { followUpTime: string; type: string }>
): CrmLeadRow => {
  const commentText = item.comment || "";
  const numericMinPrice =
    item.property?.minPrice !== undefined && item.property?.minPrice !== null
      ? Number(item.property.minPrice)
      : NaN;

  const createdLabel = item.createdAt
    ? new Date(item.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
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

  const name = item.name || "Unnamed Lead";

  return {
    id: item.id,
    no: `${idx + 1}.`,
    name,
    initials: getInitials(name),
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
    status: ENQUIRY_STATUS_LABELS[item.status] || item.status || "New",
    priority: detectPriorityFromComment(commentText),
    assignedTo: resolveAssignee(item, commentText),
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
};

export const loadCrmLeadsFromApi = async (): Promise<{
  leads: CrmLeadRow[];
  leadsRejected: boolean;
  stats: CrmLeadStats;
}> => {
  const [leadsRes, statsRes] = await Promise.allSettled([
    crmApi.getEnquiries({ limit: 50 }),
    crmApi.getEnquiryStats(),
  ]);

  let mapped: CrmLeadRow[] = [];
  const leadsRejected = leadsRes.status === "rejected";

  if (leadsRes.status === "fulfilled") {
    const payload = leadsRes.value?.data;
    const list: ApiEnquiry[] = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.data)
        ? payload.data
        : [];
    const followUpMap = list.length > 0 ? await loadFollowUpMap() : new Map();
    mapped = list.map((item, idx) => mapEnquiryToRow(item, idx, followUpMap));
  }

  const s = statsRes.status === "fulfilled" && statsRes.value?.data ? statsRes.value.data : null;
  const totalNum = s?.total ?? mapped.length;

  return {
    leads: mapped,
    leadsRejected,
    stats: {
      total: totalNum.toLocaleString("en-IN"),
      new: s?.new ?? s?.NEW ?? mapped.filter((l) => l.status === "New").length,
      siteVisit:
        s?.siteVisit ?? s?.SITE_VISIT ?? mapped.filter((l) => l.status === "Site Visit").length,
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
};

// ============================================================
// Filtering & Export Helpers
// ============================================================

const isSameDay = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export const filterCrmLeads = (
  leads: CrmLeadRow[],
  filters: CrmLeadFilters
): CrmLeadRow[] => {
  const query = filters.searchVal.toLowerCase();

  return leads.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(query) ||
      item.phone.includes(filters.searchVal) ||
      item.property.toLowerCase().includes(query) ||
      item.location.toLowerCase().includes(query);
    if (!matchesSearch) return false;

    if (
      filters.propertyType !== "Property Type" &&
      !item.project.toLowerCase().includes(filters.propertyType.toLowerCase())
    ) {
      return false;
    }

    if (
      filters.location !== "Location" &&
      filters.location !== "All" &&
      !item.location.toLowerCase().includes(filters.location.toLowerCase())
    ) {
      return false;
    }

    if (filters.status !== "Status" && filters.status !== "All" && item.status !== filters.status) {
      return false;
    }

    if (
      filters.priority !== "Priority" &&
      filters.priority !== "All" &&
      item.priority !== filters.priority
    ) {
      return false;
    }

    if (filters.lastActive !== "Last Active") {
      if (!item.rawCreatedAt) return false;
      const createdDate = new Date(item.rawCreatedAt);
      const now = new Date();
      if (filters.lastActive === "Today" && !isSameDay(createdDate, now)) return false;
      if (filters.lastActive === "Yesterday") {
        const yesterday = new Date(now);
        yesterday.setDate(now.getDate() - 1);
        if (!isSameDay(createdDate, yesterday)) return false;
      }
      if (filters.lastActive === "Last 7 Days") {
        const sevenDaysAgo = new Date(now);
        sevenDaysAgo.setDate(now.getDate() - 7);
        if (createdDate < sevenDaysAgo) return false;
      }
    }

    if (filters.followUp !== "Follow Up") {
      if (filters.followUp === "Pending") {
        if (item.followUpDate !== "Pending") return false;
      } else {
        if (!item.rawFollowUpTime) return false;
        const fuDate = new Date(item.rawFollowUpTime);
        const now = new Date();
        if (filters.followUp === "Today" && !isSameDay(fuDate, now)) return false;
        if (filters.followUp === "Tomorrow") {
          const tomorrow = new Date(now);
          tomorrow.setDate(now.getDate() + 1);
          if (!isSameDay(fuDate, tomorrow)) return false;
        }
      }
    }

    if (filters.activeTab === "All Leads") return true;
    if (filters.activeTab === "Not Respond") {
      return item.status === "0 Respond" || item.status === "Not Respond";
    }
    return item.status === filters.activeTab;
  });
};

export const exportLeadsToCsv = (leads: CrmLeadRow[]) => {
  const headers = "ID,Name,Phone,Property,Project,Price,Location,Status,Priority\n";
  const rows = leads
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
};
