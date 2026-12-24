"use client";

import { useState } from "react";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import {
  Phone,
  MessageSquare,
  Pencil,
  ChevronRight,
  Building,
  IndianRupee,
  MapPin,
  CheckCircle,
  Calendar,
  Clock,
  Plus,
  RefreshCw,
  Share2,
  Mail,
  Loader2,
  MoreHorizontal,
  MoreVertical,
  PhoneCall,
} from "lucide-react";
import { LeadsPriorityModal } from "@/modules/crm/LeadsPriorityModal";
import { AddNoteModal } from "@/modules/crm/AddNoteModal";
import { ScheduleSiteVisitModal } from "@/modules/crm/ScheduleSiteVisitModal";
import { ScheduleFollowUpModal, type FollowUpPayload } from "@/modules/crm/ScheduleFollowUpModal";
import { BulkAssignLeadsModal } from "@/modules/crm/BulkAssignLeadsModal";
import toast from "react-hot-toast";
import { crmApi, type ApiEnquiry, type ApiFollowUp } from "@/modules/crm/crm.api";
import {
  DETAIL_STATUS_OPTIONS,
  ENQUIRY_DETAIL_STATUS_LABELS as STATUS_LABEL_MAP,
  ENQUIRY_SOURCE_LABELS as SOURCE_LABEL_MAP,
} from "@/modules/crm/crm.service";
import { propertyApi } from "@/modules/property/property.api";
import {
  formatPriceInr,
  isUnoptimizedPropertyImage,
  resolvePropertyImageUrl,
} from "@/modules/property/property.helpers";
import { getScopedPortalPath } from "@/helpers/accessControl";
import { usePermissions } from "@/helpers/usePermissions";
import { type SiteVisitModalPayload } from "@/modules/crm/ScheduleSiteVisitModal";

interface PortalLeadDetailProps {
  leadId?: string;
  onBack?: () => void;
  onScheduleVisit?: () => void;
  onAddNote?: () => void;
  onChangePriority?: () => void;
}


const PortalLeadDetail = ({
  leadId: propLeadId,
  onBack,
  onScheduleVisit,
  onAddNote,
  onChangePriority,
}: PortalLeadDetailProps) => {
  const { can, userScope } = usePermissions();
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams<{ leadId?: string }>();
  const resolvedLeadId = propLeadId || params?.leadId;
  const resolvedBack =
    onBack ?? (() => router.push(getScopedPortalPath(pathname, userScope, "/crm")));
  const queryClient = useQueryClient();

  const [internalFollowUpModalOpen, setInternalFollowUpModalOpen] = useState(false);
  const [internalNoteModalOpen, setInternalNoteModalOpen] = useState(false);
  const [internalVisitModalOpen, setInternalVisitModalOpen] = useState(false);
  const [internalPriorityModalOpen, setInternalPriorityModalOpen] = useState(false);
  const [internalReassignModalOpen, setInternalReassignModalOpen] = useState(false);
  const [overridePriority, setOverridePriority] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const {
    data: enquiry,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["crm-enquiry-detail", resolvedLeadId],
    enabled: Boolean(resolvedLeadId),
    queryFn: async () => {
      if (!resolvedLeadId) return null;
      if (propertyApi.isUUID(resolvedLeadId)) {
        try {
          const singleRes = await crmApi.getEnquiryById(resolvedLeadId);
          if (singleRes?.data) return singleRes.data;
        } catch {
          // Fall back to managed list search
        }
      }
      const res = await crmApi.getEnquiries({ limit: 50 });
      const payload = res?.data;
      const list: ApiEnquiry[] = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.data)
          ? payload.data
          : [];
      return list.find((item) => item.id === resolvedLeadId) ?? null;
    },
  });

  const { data: followUps = [] } = useQuery<ApiFollowUp[]>({
    queryKey: ["crm-follow-ups", resolvedLeadId],
    enabled: Boolean(resolvedLeadId),
    retry: false,
    queryFn: async () => {
      try {
        const res = await crmApi.getFollowUps({ leadInquiryId: resolvedLeadId, limit: 20 });
        const raw = res?.data as ApiFollowUp[] | { data?: ApiFollowUp[] } | undefined;
        return Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
      } catch {
        return [];
      }
    },
  });

  const invalidateDetailCaches = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["crm-enquiry-detail", resolvedLeadId] }),
      queryClient.invalidateQueries({ queryKey: ["crm-follow-ups", resolvedLeadId] }),
      queryClient.invalidateQueries({ queryKey: ["crm-follow-ups"] }),
      queryClient.invalidateQueries({ queryKey: ["header", "recent-enquiries"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard", "leads-chart"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
    ]);
  };

  const nextFollowUp = followUps[0] ?? null;

  if (isLoading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500 font-jakarta">
        <Loader2 className="animate-spin text-[#1865F2]" size={26} />
        <p className="text-xs font-medium">Loading lead details...</p>
      </div>
    );
  }

  if (isError || !enquiry) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-3 font-jakarta">
        <h3 className="text-base font-bold text-[#0B132B]">
          {isError ? "Could not load lead details" : "Lead not found"}
        </h3>
        <p className="text-xs text-slate-500">
          {isError
            ? "Please check your connection and try again."
            : "This enquiry may have been deleted or is outside your current list."}
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={resolvedBack}
            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Back to Leads
          </button>
          {isError && (
            <button
              type="button"
              onClick={() => refetch()}
              className="px-4 py-2 rounded-xl bg-[#1865F2] text-white text-xs font-bold hover:bg-blue-700 cursor-pointer"
            >
              Retry
            </button>
          )}
        </div>
      </div>
    );
  }

  const leadName = enquiry.name || "Unnamed Lead";
  const leadPhone = enquiry.phone || "Not provided";
  const leadEmail = enquiry.email || "Not provided";
  const sanitizedPhone = enquiry.phone ? enquiry.phone.replace(/[^\d+]/g, "") : "";
  const waDigits = sanitizedPhone.replace(/^\+/, "");
  const commentText = enquiry.comment || "";
  const priorityMatch = /Priority:\s*(Hot|Warm|Cold|Medium)/i.exec(commentText);
  const derivedPriority = priorityMatch
    ? priorityMatch[1][0].toUpperCase() + priorityMatch[1].slice(1).toLowerCase()
    : commentText.toLowerCase().includes("hot")
      ? "Hot"
      : "Warm";
  const leadPriority = overridePriority ?? derivedPriority;

  const initials = leadName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "L";

  const createdOn = enquiry.createdAt
    ? new Date(enquiry.createdAt).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
    : "—";

  const leadStatus = STATUS_LABEL_MAP[enquiry.status] || enquiry.status || "New";
  const leadSourceLabel =
    (enquiry.source && SOURCE_LABEL_MAP[enquiry.source]) || "website";
  const propertyTitle = enquiry.property?.title || "Property Enquiry";
  const propertyType = enquiry.property?.propertyType || "Property";
  const propertyCity = enquiry.property?.city || "Not specified";
  const propertyImage = resolvePropertyImageUrl(
    enquiry.property?.featuredImage,
    "/images/properties/property-4-clean.png"
  );
  const assignedMatch = /Assigned to:\s*([^\n\r|]+)/i.exec(commentText);
  const serverAssignee =
    typeof enquiry.assignedTo === "string"
      ? enquiry.assignedTo
      : enquiry.assignedTo
        ? [enquiry.assignedTo.firstName, enquiry.assignedTo.lastName].filter(Boolean).join(" ") ||
          enquiry.assignedTo.name ||
          enquiry.assignedTo.email ||
          ""
        : "";
  const assignedDisplay = serverAssignee || assignedMatch?.[1]?.trim() || "Unassigned";
  const numericBudget =
    enquiry.property?.minPrice !== undefined && enquiry.property?.minPrice !== null
      ? Number(enquiry.property.minPrice)
      : NaN;
  const propertyBudget = !Number.isNaN(numericBudget)
    ? formatPriceInr(numericBudget)
    : "Not specified";
  const commentEntries = commentText
    ? commentText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
    : [];

  const handleStatusChange = async (apiCode: string) => {
    if (!can("lead.update")) {
      toast.error("You do not have permission to update lead status.");
      return;
    }
    setUpdatingStatus(true);
    try {
      await crmApi.updateEnquiryStatus(enquiry.id, apiCode);
      await invalidateDetailCaches();
      toast.success(`Lead status updated to ${STATUS_LABEL_MAP[apiCode] || apiCode}`);
    } catch {
      toast.error("Could not update lead status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <div className="space-y-5 font-jakarta pb-12">
      {/* 1. Breadcrumbs */}
      <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
        <button
          type="button"
          onClick={resolvedBack}
          className="hover:text-[#1865F2] cursor-pointer transition-colors"
        >
          Leads
        </button>
        <ChevronRight size={13} />
        <span className="text-slate-700 font-semibold truncate">{leadName}</span>
      </div>

      {/* 2. Top Lead Profile Card (Figma 1:1) */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          {/* Left: Avatar + Name + Priority + Contact */}
          <div className="flex items-center gap-4">
            <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-full border-2 border-white shadow-md shrink-0 bg-[#EAF2FF] text-[#1865F2] flex items-center justify-center text-xl font-extrabold">
              {initials}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg sm:text-xl font-bold text-[#0B132B]">{leadName}</h3>
                <button
                  type="button"
                  onClick={onChangePriority || (() => setInternalPriorityModalOpen(true))}
                  className={`px-2.5 py-0.5 rounded-md bg-[#FFE4E6] text-[#E11D48] text-[11px] font-bold flex items-center gap-1 cursor-pointer hover:bg-rose-200 transition-colors ${
                    can("lead.update") ? "" : "hidden"
                  }`}
                >
                  <span>{leadPriority === "Cold" ? "❄" : "🔥"}</span>
                  <span>{leadPriority}</span>
                </button>
                {can("lead.update") && (
                  <button
                    type="button"
                    onClick={onChangePriority || (() => setInternalPriorityModalOpen(true))}
                    title="Edit lead priority"
                    className="p-1 rounded-md text-slate-400 hover:text-[#1865F2] hover:bg-slate-50 cursor-pointer"
                  >
                    <Pencil size={13} />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 font-medium">
                <span className="flex items-center gap-1.5">
                  <Phone size={12} className="text-[#0B132B]" />
                  {leadPhone}
                </span>
                <span className="text-slate-300">|</span>
                <span className="flex items-center gap-1.5">
                  <MapPin size={12} className="text-[#0B132B]" />
                  {propertyCity !== "Not specified" ? propertyCity : leadEmail}
                </span>
                {leadEmail !== "Not provided" && propertyCity !== "Not specified" && (
                  <>
                    <span className="text-slate-300">|</span>
                    <span className="flex items-center gap-1.5 text-slate-500">
                      <Mail size={12} className="text-slate-400" />
                      {leadEmail}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right: Action Buttons row + Lead Source / Created On / Assigned To meta boxes */}
          <div className="flex flex-col items-stretch xl:items-end gap-3">
            {/* Call, Whatsapp & ... */}
            <div className="flex items-center gap-2 relative">
              {sanitizedPhone ? (
                <a
                  href={`tel:${sanitizedPhone}`}
                  className="px-4 py-2 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs transition-colors"
                >
                  <Phone size={13} />
                  <span>Call</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="px-4 py-2 rounded-lg bg-slate-200 text-slate-400 font-bold text-xs flex items-center gap-1.5 cursor-not-allowed"
                >
                  <Phone size={13} />
                  <span>Call</span>
                </button>
              )}

              {waDigits ? (
                <a
                  href={`https://wa.me/${waDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-lg bg-[#DCFCE7] hover:bg-emerald-200/70 text-[#15803D] font-bold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <MessageSquare size={13} />
                  <span>Whatsapp</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="px-4 py-2 rounded-lg bg-slate-100 text-slate-400 font-bold text-xs flex items-center gap-1.5 cursor-not-allowed"
                >
                  <MessageSquare size={13} />
                  <span>Whatsapp</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowMoreMenu((prev) => !prev)}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
                title="More lead options"
              >
                <MoreHorizontal size={16} />
              </button>

              {showMoreMenu && (
                <div className="absolute right-0 top-full mt-1.5 w-48 rounded-xl border border-slate-200 bg-white shadow-lg p-1.5 z-30 text-xs">
                  {can("lead.update") && (
                    <div className="px-2.5 py-1.5">
                      <span className="text-[10px] font-bold text-slate-400 block mb-1">
                        Update Status
                      </span>
                      <select
                        aria-label="Update Lead Status"
                        disabled={updatingStatus}
                        value={enquiry.status}
                        onChange={(e) => {
                          setShowMoreMenu(false);
                          void handleStatusChange(e.target.value);
                        }}
                        className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-800 bg-white"
                      >
                        {!DETAIL_STATUS_OPTIONS.some((opt) => opt.apiCode === enquiry.status) && (
                          <option value={enquiry.status}>{leadStatus}</option>
                        )}
                        {DETAIL_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.apiCode} value={opt.apiCode}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreMenu(false);
                      setInternalFollowUpModalOpen(true);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer"
                  >
                    Schedule Follow-up
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreMenu(false);
                      (onAddNote || (() => setInternalNoteModalOpen(true)))();
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer"
                  >
                    Add Note
                  </button>
                </div>
              )}
            </div>

            {/* Lead Source | Created On | Assigned To cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200/70 min-w-[110px]">
                <span className="text-[10px] text-slate-400 block font-medium">Lead Source</span>
                <span className="font-bold text-[#0B132B]">{leadSourceLabel}</span>
              </div>

              <div className="px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200/70 min-w-[115px]">
                <span className="text-[10px] text-slate-400 block font-medium">Created On</span>
                <span className="font-bold text-[#0B132B]">{createdOn}</span>
              </div>

              <div className="px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200/70 min-w-[155px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-slate-400 font-medium">Assigned To</span>
                  <button
                    type="button"
                    onClick={() => setInternalReassignModalOpen(true)}
                    className={`text-[10px] font-bold text-[#1865F2] hover:underline cursor-pointer ${
                      can("lead.update") ? "" : "hidden"
                    }`}
                  >
                    Reassign
                  </button>
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-4.5 h-4.5 rounded-full bg-[#EAF2FF] text-[#1865F2] text-[9px] font-bold flex items-center justify-center shrink-0">
                    {assignedDisplay[0]?.toUpperCase() || "U"}
                  </span>
                  <span className="font-bold text-[#0B132B] truncate">{assignedDisplay}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Main Grid: Left Details + Right Timeline (Figma 1:1) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column (Span 8) */}
        <div className="lg:col-span-8 space-y-5">
          {/* Customer Requirement */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h4 className="text-[15px] font-bold text-[#0B132B]">Customer Requirement</h4>
              {can("lead.update") && (
                <select
                  aria-label="Lead Status Inline"
                  disabled={updatingStatus}
                  value={enquiry.status}
                  onChange={(e) => void handleStatusChange(e.target.value)}
                  className="h-7 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-bold text-[#0B132B] cursor-pointer focus:outline-none focus:border-[#1865F2]"
                >
                  {!DETAIL_STATUS_OPTIONS.some((opt) => opt.apiCode === enquiry.status) && (
                    <option value={enquiry.status}>{leadStatus}</option>
                  )}
                  {DETAIL_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.apiCode} value={opt.apiCode}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
              {/* Left 2x2 requirement cards matching Figma */}
              <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div className="p-2.5 rounded-xl bg-white border border-slate-100 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F3E8FF] flex items-center justify-center text-[#9333EA] shrink-0">
                    <Building size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] text-slate-500 block font-medium mb-1">
                      Property Type
                    </span>
                    <span className="block px-2.5 py-1 rounded-lg border border-slate-200/90 bg-white font-semibold text-[#0B132B] text-[11px] truncate">
                      {propertyType}
                    </span>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-slate-100 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] flex items-center justify-center text-[#10B981] shrink-0">
                    <IndianRupee size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] text-slate-500 block font-medium mb-1">
                      Budget
                    </span>
                    <span className="block px-2.5 py-1 rounded-lg border border-slate-200/90 bg-white font-semibold text-[#0B132B] text-[11px] truncate">
                      {propertyBudget}
                    </span>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-slate-100 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#DBEAFE] flex items-center justify-center text-[#1865F2] shrink-0">
                    <MapPin size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] text-slate-500 block font-medium mb-1">
                      Preferred Location
                    </span>
                    <span className="block px-2.5 py-1 rounded-lg border border-slate-200/90 bg-white font-semibold text-[#0B132B] text-[11px] truncate">
                      {propertyCity}
                    </span>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-slate-100 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FFEDD5] flex items-center justify-center text-[#F97316] shrink-0">
                    <CheckCircle size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] text-slate-500 block font-medium mb-1">
                      Property Status
                    </span>
                    <span className="block px-2.5 py-1 rounded-lg border border-slate-200/90 bg-white font-semibold text-[#0B132B] text-[11px] truncate">
                      {leadStatus}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right: Lined Requirement details notepad matching Figma */}
              <div className="md:col-span-5 rounded-xl bg-[#F4F8FF] border border-blue-100 p-4 flex flex-col justify-between">
                <span className="block text-[11px] font-bold text-[#0B132B] mb-2">
                  Requirement details
                </span>
                <div
                  className="flex-1 min-h-[96px] text-[11.5px] text-slate-700 leading-[26px] whitespace-pre-wrap"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(to bottom, transparent 0px, transparent 25px, rgba(148, 163, 184, 0.25) 25px, rgba(148, 163, 184, 0.25) 26px)",
                  }}
                >
                  {enquiry.message || "No specific requirement message provided by lead."}
                </div>
              </div>
            </div>
          </div>

          {/* Interested Properties (Horizontal Card matching Figma) */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-[15px] font-bold text-[#0B132B]">
                Interested Properties ({enquiry.property ? 1 : 0})
              </h4>
              {enquiry.property && (
                <span className="text-xs font-bold text-[#1865F2]">View all</span>
              )}
            </div>

            {enquiry.property ? (
              <div className="flex gap-4 overflow-x-auto pb-1">
                <div className="w-full sm:w-[340px] shrink-0 rounded-2xl border border-slate-200/90 bg-white p-2.5 shadow-2xs flex items-center gap-3">
                  <div className="relative w-24 h-24 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                    <Image
                      src={propertyImage}
                      alt={propertyTitle}
                      fill
                      unoptimized={isUnoptimizedPropertyImage(propertyImage)}
                      sizes="96px"
                      className="object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-[#EAF2FF] text-[#1865F2] text-[9.5px] font-semibold">
                      {propertyType}
                    </span>
                    <h5 className="text-xs font-bold text-[#0B132B] truncate leading-tight">
                      {propertyTitle}
                    </h5>
                    <p className="text-[10.5px] text-slate-500 flex items-center gap-1 truncate">
                      <MapPin size={10} className="text-[#1865F2] shrink-0" />
                      <span>{propertyCity}</span>
                    </p>
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-xs font-extrabold text-[#0B132B]">
                        {propertyBudget}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md border border-blue-200 bg-[#EAF2FF] text-[#1865F2] text-[10px] font-bold shrink-0">
                        {leadStatus}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-2">
                General enquiry — no specific property attached.
              </p>
            )}
          </div>

          {/* Note & Comment */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-[15px] font-bold text-[#0B132B]">Note &amp; Comment</h4>
              <button
                type="button"
                onClick={onAddNote || (() => setInternalNoteModalOpen(true))}
                className={`text-xs font-bold text-[#1865F2] hover:underline flex items-center gap-1 cursor-pointer ${can("lead.update") ? "" : "hidden"
                  }`}
              >
                <Plus size={13} />
                <span>Add Note</span>
              </button>
            </div>

            {commentEntries.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {commentEntries.map((entry, idx) => (
                  <div key={idx} className="py-3 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-[#EAF2FF] text-[#1865F2] flex items-center justify-center text-xs font-bold shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#0B132B]">{leadName}</span>
                          <span className="text-[10px] text-slate-400">{createdOn}</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed break-words">
                          {entry}
                        </p>
                      </div>
                    </div>
                    {can("lead.update") && (
                      <button
                        type="button"
                        onClick={onAddNote || (() => setInternalNoteModalOpen(true))}
                        className="p-1 rounded hover:bg-slate-100 text-slate-400 cursor-pointer shrink-0"
                        title="Add follow-up note"
                      >
                        <MoreVertical size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic py-2">
                No notes or comments saved yet.
              </p>
            )}
          </div>
        </div>

        {/* Right Column (Span 4) */}
        <div className="lg:col-span-4 space-y-5">
          {/* Quick Actions (2x2 Grid matching Figma) */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3">
            <h4 className="text-xs font-bold text-[#0B132B]">Quick Actions</h4>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setInternalFollowUpModalOpen(true)}
                className={`p-3 rounded-xl border border-slate-200 hover:border-[#1865F2] hover:bg-blue-50/40 flex flex-col items-center justify-center text-center gap-1.5 transition-all cursor-pointer shadow-2xs ${can("lead.update") ? "" : "hidden"
                  }`}
              >
                <Calendar size={17} className="text-[#1865F2]" />
                <span className="text-[10.5px] font-bold text-[#0B132B] leading-tight">
                  Schedule follow-up
                </span>
              </button>

              <button
                type="button"
                onClick={onScheduleVisit || (() => setInternalVisitModalOpen(true))}
                className={`p-3 rounded-xl border border-slate-200 hover:border-[#1865F2] hover:bg-blue-50/40 flex flex-col items-center justify-center text-center gap-1.5 transition-all cursor-pointer shadow-2xs ${can("siteVisit.update") ? "" : "hidden"
                  }`}
              >
                <Building size={17} className="text-[#1865F2]" />
                <span className="text-[10.5px] font-bold text-[#0B132B] leading-tight">
                  Schedule Site Visit
                </span>
              </button>

              <button
                type="button"
                onClick={() => setInternalReassignModalOpen(true)}
                className={`p-3 rounded-xl border border-slate-200 hover:border-[#1865F2] hover:bg-blue-50/40 flex flex-col items-center justify-center text-center gap-1.5 transition-all cursor-pointer shadow-2xs ${can("lead.update") ? "" : "hidden"
                  }`}
              >
                <Share2 size={17} className="text-[#1865F2]" />
                <span className="text-[10.5px] font-bold text-[#0B132B] leading-tight">
                  Assign/Reassign
                </span>
              </button>

              <button
                type="button"
                onClick={onAddNote || (() => setInternalNoteModalOpen(true))}
                className={`p-3 rounded-xl border border-slate-200 hover:border-[#1865F2] hover:bg-blue-50/40 flex flex-col items-center justify-center text-center gap-1.5 transition-all cursor-pointer shadow-2xs ${can("lead.update") ? "" : "hidden"
                  }`}
              >
                <Plus size={17} className="text-[#1865F2]" />
                <span className="text-[10.5px] font-bold text-[#0B132B] leading-tight">
                  Add Notes
                </span>
              </button>
            </div>
          </div>

          {/* Recent Activity Timeline (Figma colored circles) */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-4">
            <h4 className="text-xs font-bold text-[#0B132B]">Recent Activity</h4>

            <div className="relative pl-8 space-y-5 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-[1.5px] before:bg-slate-200">
              {[
                {
                  title: "Enquiry Submitted",
                  time: createdOn,
                  icon: PhoneCall,
                  color: "bg-[#1865F2]",
                },
                {
                  title: "Follow-up Scheduled",
                  time: nextFollowUp?.followUpTime
                    ? new Date(nextFollowUp.followUpTime).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })
                    : "Pending",
                  icon: RefreshCw,
                  color: "bg-[#8B5CF6]",
                },
                ...(enquiry.comment
                  ? [
                      {
                        title: "Notes Added",
                        time: "Saved",
                        icon: Plus,
                        color: "bg-[#FACC15]",
                      },
                    ]
                  : []),
                {
                  title: `Status: ${leadStatus}`,
                  time: "Current",
                  icon: CheckCircle,
                  color: "bg-[#EA580C]",
                },
              ].map((act, i) => {
                const Icon = act.icon;
                return (
                  <div key={i} className="relative flex items-center justify-between gap-2">
                    <div
                      className={`absolute -left-8 w-6 h-6 rounded-full ${act.color} text-white flex items-center justify-center ring-4 ring-white shadow-xs`}
                    >
                      <Icon size={12} />
                    </div>
                    <span className="text-xs font-bold text-[#0B132B] leading-tight">
                      {act.title}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium shrink-0">
                      {act.time}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Next Follow up Card (Figma rose highlight) */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-[#0B132B]">Next Follow up</h4>
              <button
                type="button"
                onClick={() => setInternalFollowUpModalOpen(true)}
                className={`w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-[#1865F2] hover:bg-blue-50 transition-colors cursor-pointer ${
                  can("lead.update") ? "" : "hidden"
                }`}
              >
                <Pencil size={12} />
              </button>
            </div>

            <div className="flex items-center gap-2.5 py-1">
              <div className="w-7 h-7 rounded-full bg-rose-50 flex items-center justify-center text-[#E11D48] shrink-0">
                <Clock size={14} />
              </div>
              <span className="text-sm font-bold text-[#E11D48]">
                {nextFollowUp?.followUpTime
                  ? `${nextFollowUp.type || "CALL"} • ${new Date(
                    nextFollowUp.followUpTime
                  ).toLocaleString("en-IN", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}`
                  : leadStatus === "Site Visit"
                    ? "Site Visit Scheduled"
                    : "Follow-up Pending"}
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {nextFollowUp?.message ||
                "Schedule a follow-up call or add a note to track your next customer touchpoint."}
            </p>

            {followUps.length > 1 && (
              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 block">
                  Scheduled History ({followUps.length})
                </span>
                <div className="space-y-1 max-h-28 overflow-y-auto">
                  {followUps.slice(1, 5).map((fu) => (
                    <div
                      key={fu.id}
                      className="flex items-center justify-between text-[11px] text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded-lg"
                    >
                      <span className="font-semibold truncate">{fu.type || "CALL"}</span>
                      <span className="text-slate-400 shrink-0">
                        {fu.followUpTime
                          ? new Date(fu.followUpTime).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                          })
                          : "—"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Modals */}
      <AddNoteModal
        isOpen={internalNoteModalOpen}
        onClose={() => setInternalNoteModalOpen(false)}
        onSave={async (note: string | { type?: string; details?: string }) => {
          if (!can("lead.update")) {
            toast.error("You do not have permission to update leads.");
            return;
          }
          const noteText =
            typeof note === "string"
              ? note.trim()
              : `${note?.type || "Note"}: ${note?.details || ""}`.trim();
          if (!noteText || noteText === "Note:") {
            toast.error("Please enter note details.");
            return;
          }
          try {
            await crmApi.updateEnquiryComment(enquiry.id, noteText);
            await Promise.all([
              queryClient.invalidateQueries({
                queryKey: ["crm-enquiry-detail", resolvedLeadId],
              }),
              queryClient.invalidateQueries({
                queryKey: ["crm-follow-ups", resolvedLeadId],
              }),
              queryClient.invalidateQueries({ queryKey: ["crm-follow-ups"] }),
              queryClient.invalidateQueries({ queryKey: ["header", "recent-enquiries"] }),
              queryClient.invalidateQueries({ queryKey: ["dashboard", "leads-chart"] }),
            ]);
            setInternalNoteModalOpen(false);
            toast.success("Note saved to lead profile!");
          } catch {
            toast.error("Could not save note.");
          }
        }}
      />

      <ScheduleSiteVisitModal
        isOpen={internalVisitModalOpen}
        onClose={() => setInternalVisitModalOpen(false)}
        onSave={async (data: SiteVisitModalPayload) => {
          if (!can("siteVisit.update")) {
            toast.error("You do not have permission to schedule site visits.");
            return;
          }
          try {
            if (enquiry.property?.id) {
              await propertyApi.bookSiteVisit({
                propertyId: enquiry.property.id,
                visitDate:
                  data?.visitDate || data?.date || new Date().toISOString().slice(0, 10),
                startTime:
                  data?.startTime ||
                  (data?.timeSlot ? data.timeSlot.split(" - ")[0] : "14:00"),
                ...(data?.endTime ? { endTime: data.endTime } : {}),
                name: leadName,
                phone: sanitizedPhone || "0000000000",
                message: data?.meetingPoint || "Site Visit Scheduled via Portal",
              });
            }
            await crmApi.updateEnquiryStatus(enquiry.id, "SITE_VISIT");
            await invalidateDetailCaches();
            setInternalVisitModalOpen(false);
            toast.success("Site visit scheduled & lead status updated!");
          } catch {
            toast.error("Could not schedule site visit.");
          }
        }}
      />

      <ScheduleFollowUpModal
        isOpen={internalFollowUpModalOpen}
        onClose={() => setInternalFollowUpModalOpen(false)}
        leadName={leadName}
        onSave={async (data: FollowUpPayload) => {
          if (!can("lead.update")) {
            toast.error("You do not have permission to schedule follow-ups.");
            return;
          }
          try {
            await crmApi.createFollowUp({
              leadInquiryId: enquiry.id,
              type: data.type,
              followUpTime: data.followUpTime,
              message: data.message,
            });
            await invalidateDetailCaches();
            setInternalFollowUpModalOpen(false);
            toast.success("Follow-up scheduled!");
          } catch {
            toast.error("Could not schedule follow-up.");
          }
        }}
      />

      <LeadsPriorityModal
        isOpen={internalPriorityModalOpen}
        onClose={() => setInternalPriorityModalOpen(false)}
        lead={{
          name: leadName,
          phone: leadPhone,
          priority:
            leadPriority === "Hot" ||
              leadPriority === "Warm" ||
              leadPriority === "Cold" ||
              leadPriority === "Medium"
              ? leadPriority
              : "Warm",
        }}
        currentPriority={leadPriority}
        onSelectPriority={async (p: string) => {
          if (!can("lead.update")) {
            toast.error("You do not have permission to update leads.");
            return;
          }
          const prev = overridePriority;
          setOverridePriority(p);
          setInternalPriorityModalOpen(false);
          try {
            await crmApi.updateEnquiryComment(enquiry.id, `Priority: ${p}`);
            await Promise.all([
              queryClient.invalidateQueries({
                queryKey: ["crm-enquiry-detail", resolvedLeadId],
              }),
              queryClient.invalidateQueries({
                queryKey: ["crm-follow-ups", resolvedLeadId],
              }),
              queryClient.invalidateQueries({ queryKey: ["crm-follow-ups"] }),
              queryClient.invalidateQueries({ queryKey: ["header", "recent-enquiries"] }),
              queryClient.invalidateQueries({ queryKey: ["dashboard", "leads-chart"] }),
            ]);
            toast.success(`Lead priority updated to ${p}!`);
          } catch {
            setOverridePriority(prev);
            toast.error("Could not update lead priority.");
          }
        }}
      />

      <BulkAssignLeadsModal
        isOpen={internalReassignModalOpen}
        onClose={() => setInternalReassignModalOpen(false)}
        selectedCount={1}
        onAssign={async (payload) => {
          if (!can("lead.update")) {
            toast.error("You do not have permission to reassign leads.");
            return;
          }
          const agentLabel =
            typeof payload === "string"
              ? payload
              : payload?.selectedMembers?.join(", ") || "Team Member";
          const assigneeMemberId =
            typeof payload === "object" ? payload?.selectedMemberIds?.[0] : undefined;
          try {
            if (assigneeMemberId) {
              await crmApi.assignLead(enquiry.id, assigneeMemberId);
            } else {
              await crmApi.updateEnquiryComment(enquiry.id, `Assigned to: ${agentLabel}`);
            }
            await Promise.all([
              queryClient.invalidateQueries({
                queryKey: ["crm-enquiry-detail", resolvedLeadId],
              }),
              queryClient.invalidateQueries({
                queryKey: ["crm-follow-ups", resolvedLeadId],
              }),
              queryClient.invalidateQueries({ queryKey: ["crm-follow-ups"] }),
              queryClient.invalidateQueries({ queryKey: ["header", "recent-enquiries"] }),
              queryClient.invalidateQueries({ queryKey: ["dashboard", "leads-chart"] }),
            ]);
            setInternalReassignModalOpen(false);
            toast.success(`Lead assigned to ${agentLabel}!`);
          } catch {
            toast.error("Could not assign lead.");
          }
        }}
      />
    </div>
  );
};

export default function LeadDetailPage() {
  return <PortalLeadDetail />;
}
