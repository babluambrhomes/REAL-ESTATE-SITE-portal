"use client";

import { useState, type ReactNode } from "react";
import { Upload, Download } from "lucide-react";
import { crmApi, type ApiEnquiry } from "@/modules/crm/crm.api";
import {
  detectPriorityFromComment,
  ENQUIRY_STATUS_LABELS as LEAD_STATUS_MAP,
  getInitials,
  resolveAssignee,
} from "@/modules/crm/crm.service";
import {
  formatPriceInr,
  resolvePropertyImageUrl,
} from "@/modules/property/property.helpers";
import { propertyApi } from "@/modules/property/property.api";
import { ImportLeadsModal, type ImportedLeadInput } from "@/modules/crm/ImportLeadsModal";
import { usePermissions } from "@/helpers/usePermissions";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

export { LEAD_STATUS_MAP };

export interface NormalizedCrmLead {
  id: string;
  no: string;
  name: string;
  initials: string;
  phone: string;
  email: string;
  message?: string;
  comment?: string;
  source?: string;
  propertyId?: string;
  propertyImage: string;
  property: string;
  project: string;
  price: string;
  location: string;
  status: string;
  rawStatus: string;
  priority: "Hot" | "Warm" | "Cold" | "Medium";
  assignedTo: string;
  rawCreatedAt: string;
  visitDate?: string | null;
  startTime?: string | null;
  lastActive: string;
  lastActiveAction: string;
  followUpDate: string;
  followUpTime: string;
  followUpsCount: number;
}

export function mapApiEnquiryToLead(item: ApiEnquiry, idx: number): NormalizedCrmLead {
  const commentText = item.comment || "";
  const priority = detectPriorityFromComment(commentText);
  const assignedTo = resolveAssignee(item, commentText);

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

  const firstFollowUp = item.followUps?.[0];
  const fuDate = firstFollowUp?.followUpTime
    ? new Date(firstFollowUp.followUpTime).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      })
    : "—";
  const fuTime = firstFollowUp?.followUpTime
    ? new Date(firstFollowUp.followUpTime).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  const displayName = item.name || "Unnamed Lead";
  const initials = getInitials(displayName);

  return {
    id: item.id,
    no: `${idx + 1}.`,
    name: displayName,
    initials,
    phone: item.phone || "—",
    email: item.email || "",
    message: item.message,
    comment: item.comment,
    source: item.source,
    propertyId: item.property?.id,
    propertyImage: resolvePropertyImageUrl(
      item.property?.featuredImage,
      "/images/properties/tower-popular-figma.jpg"
    ),
    property: item.property?.title || "Property Enquiry",
    project: item.property?.propertyType || "Enquiry",
    price: !Number.isNaN(numericMinPrice) ? formatPriceInr(numericMinPrice) : "—",
    location: item.property?.city || "—",
    status: LEAD_STATUS_MAP[item.status] || item.status || "New",
    rawStatus: item.status,
    priority,
    assignedTo,
    rawCreatedAt: item.createdAt || "",
    visitDate: item.visitDate,
    startTime: item.startTime,
    lastActive: createdLabel,
    lastActiveAction: item.type === "SITE_VISIT" ? "Site Visit Requested" : "Enquiry Submitted",
    followUpDate: fuDate,
    followUpTime: fuTime,
    followUpsCount: Array.isArray(item.followUps) ? item.followUps.length : 0,
  };
}

export async function fetchNormalizedEnquiries(): Promise<{
  leads: NormalizedCrmLead[];
  stats: Record<string, number>;
}> {
  const [leadsRes, statsRes] = await Promise.allSettled([
    crmApi.getEnquiries({ limit: 50 }),
    crmApi.getEnquiryStats(),
  ]);

  let leads: NormalizedCrmLead[] = [];
  if (leadsRes.status === "fulfilled") {
    const payload = leadsRes.value?.data;
    const rawList: ApiEnquiry[] = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.data)
        ? payload.data
        : [];
    leads = rawList.map(mapApiEnquiryToLead);
  }

  const stats =
    statsRes.status === "fulfilled" && statsRes.value?.data ? statsRes.value.data : {};

  return { leads, stats };
}

export function exportCsvRows(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escapeCell = (val: string | number) => `"${String(val ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.map(escapeCell).join(","), ...rows.map((r) => r.map(escapeCell).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const PRIORITY_BADGE_STYLE: Record<string, { icon: string; cls: string }> = {
  Hot: { icon: "🔥", cls: "bg-[#FFE4E6] text-[#E11D48]" },
  Warm: { icon: "🌡️", cls: "bg-[#FEF3C7] text-[#D97706]" },
  Cold: { icon: "❄️", cls: "bg-[#EDE9FE] text-[#7C3AED]" },
  Medium: { icon: "📊", cls: "bg-[#DBEAFE] text-[#2563EB]" },
};

interface CrmPageHeaderProps {
  title: string;
  subtitle: string;
  onExport?: () => void;
  extraAction?: ReactNode;
}

export const CrmPageHeader = ({
  title,
  subtitle,
  onExport,
  extraAction,
}: CrmPageHeaderProps) => {
  const [importOpen, setImportOpen] = useState(false);
  const { can } = usePermissions();
  const queryClient = useQueryClient();

  const handleImport = async (rows: ImportedLeadInput[]) => {
    try {
      await Promise.all(
        rows.map((item) =>
          propertyApi.submitEnquiry({
            name: item.name,
            phone: item.phone,
            email: item.email,
            message: item.message || "Imported via Portal CRM",
            source: "ENQUIRY_FORM",
            ...(item.propertyId ? { propertyId: item.propertyId } : {}),
          })
        )
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["crm-leads-data"] }),
        queryClient.invalidateQueries({ queryKey: ["crm-site-visits"] }),
        queryClient.invalidateQueries({ queryKey: ["crm-follow-ups"] }),
      ]);
      toast.success(`Imported ${rows.length} lead(s) successfully.`);
    } catch {
      toast.error("Could not import leads right now.");
    }
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-100 px-6 py-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-[#0B132B] tracking-tight leading-tight">
            {title}
          </h1>
          <p className="text-[12px] text-slate-500 mt-1">{subtitle}</p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {can("lead.create") && (
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="h-9 px-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[12px] font-medium text-[#0B132B] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Upload size={13} className="text-slate-500" />
              <span>Import Leads</span>
            </button>
          )}
          <button
            type="button"
            onClick={onExport}
            className="h-9 px-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[12px] font-medium text-[#0B132B] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download size={13} className="text-slate-500" />
            <span>Export</span>
          </button>
          {extraAction}
        </div>
      </div>

      <ImportLeadsModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={handleImport}
      />
    </>
  );
};

interface CrmStatTileProps {
  icon: ReactNode;
  iconBg: string;
  value: string | number;
  label: string;
}

export const CrmStatTile = ({ icon, iconBg, value, label }: CrmStatTileProps) => (
  <div className="bg-white rounded-2xl border border-slate-100 px-4 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center gap-3.5">
    <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
      {icon}
    </div>
    <div className="min-w-0">
      <div className="text-[20px] font-bold text-[#0B132B] leading-tight truncate">
        {value}
      </div>
      <div className="text-[11.5px] font-medium text-slate-500 mt-0.5 truncate">
        {label}
      </div>
    </div>
  </div>
);
