"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import {
  Phone,
  MessageSquare,
  Pencil,
  ChevronRight,
  Building,
  DollarSign,
  MapPin,
  CheckCircle,
  Calendar,
  Clock,
  Plus,
  RefreshCw,
  Share2,
  Mail,
  Loader2,
} from "lucide-react";
import {
  LeadsPriorityModal,
  AddNoteModal,
  ScheduleSiteVisitModal,
  ScheduleFollowUpModal,
  BulkAssignLeadsModal,
   type FollowUpPayload,
} from "@/components/shared/PortalModals";
import toast from "react-hot-toast";
import { crmApi, type ApiEnquiry, type ApiFollowUp } from "@/lib/features/crm/crmApi";
import { propertyApi } from "@/lib/features/property/propertyApi";
import {
  formatPriceInr,
  isUnoptimizedPropertyImage,
  resolvePropertyImageUrl,
} from "@/lib/features/property/propertyAdapter";
import { LeadStatus } from "@/types";
import { usePermissions } from "@/lib/auth/usePermissions";
import type { SiteVisitModalPayload } from "@/components/shared/PortalModals";

interface PortalLeadDetailProps {
  leadId?: string;
  onBack?: () => void;
  onScheduleVisit?: () => void;
  onAddNote?: () => void;
  onChangePriority?: () => void;
}

const STATUS_LABEL_MAP: Record<string, string> = {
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

const SOURCE_LABEL_MAP: Record<string, string> = {
  ENQUIRY_FORM: "Enquiry Form",
  WHATSAPP: "WhatsApp",
  CALL_NOW: "Call Now",
  REQUEST_CALL_BACK: "Callback Request",
  CONTACT: "Contact Page",
};

const DETAIL_STATUS_OPTIONS: Array<{ label: string; apiCode: string }> = [
  { label: "New", apiCode: LeadStatus.NEW },
  { label: "Contacted", apiCode: LeadStatus.CONTACTED },
  { label: "Site Visit", apiCode: LeadStatus.SITE_VISIT },
  { label: "Negotiation", apiCode: LeadStatus.NEGOTIATION },
  { label: "Converted", apiCode: LeadStatus.WON },
  { label: "Not Responding", apiCode: LeadStatus.LOST },
];

export const PortalLeadDetail = ({
  leadId: propLeadId,
  onBack,
  onScheduleVisit,
  onAddNote,
  onChangePriority,
}: PortalLeadDetailProps) => {
  const { can } = usePermissions();
  const params = useParams<{ leadId?: string }>();
  const resolvedLeadId = propLeadId || params?.leadId;
  const queryClient = useQueryClient();

  const [internalFollowUpModalOpen, setInternalFollowUpModalOpen] = useState(false);
  const [internalNoteModalOpen, setInternalNoteModalOpen] = useState(false);
  const [internalVisitModalOpen, setInternalVisitModalOpen] = useState(false);
  const [internalPriorityModalOpen, setInternalPriorityModalOpen] = useState(false);
  const [internalReassignModalOpen, setInternalReassignModalOpen] = useState(false);
  const [overridePriority, setOverridePriority] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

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
    queryFn: async () => {
      const res = await crmApi.getFollowUps({ leadInquiryId: resolvedLeadId, limit: 20 });
      const raw = res?.data as ApiFollowUp[] | { data?: ApiFollowUp[] } | undefined;
      return Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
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
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Back to Leads
            </button>
          )}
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
    (enquiry.source && SOURCE_LABEL_MAP[enquiry.source]) || "Website Enquiry";
  const propertyTitle = enquiry.property?.title || "Property Enquiry";
  const propertyType = enquiry.property?.propertyType || "Property";
  const propertyCity = enquiry.property?.city || "Not specified";
  const propertyImage = resolvePropertyImageUrl(
    enquiry.property?.featuredImage,
    "/images/properties/tower-popular-figma.jpg"
  );
  const numericBudget =
    enquiry.property?.minPrice !== undefined && enquiry.property?.minPrice !== null
      ? Number(enquiry.property.minPrice)
      : NaN;
  const propertyBudget = !Number.isNaN(numericBudget)
    ? formatPriceInr(numericBudget)
    : "Not specified";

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
    <div className="space-y-6 font-jakarta pb-12">
      {/* 1. Breadcrumbs */}
      <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
        <button
          type="button"
          onClick={onBack}
          className="hover:text-[#1865F2] cursor-pointer transition-colors"
        >
          Leads
        </button>
        <ChevronRight size={13} />
        <span className="text-slate-700 font-semibold truncate">
          {leadName}
        </span>
      </div>

      {/* 2. Top Lead Profile Card (Figma 1:1) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Avatar & Identity */}
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full border-2 border-white shadow-md shrink-0 bg-[#EAF2FF] text-[#1865F2] flex items-center justify-center text-lg font-extrabold">
              {initials}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-[#0B132B]">
                  {leadName}
                </h3>
                <button
                  type="button"
                  onClick={onChangePriority || (() => setInternalPriorityModalOpen(true))}
                  className={`px-2.5 py-0.5 rounded-full bg-[#FFE4E6] text-[#E11D48] text-[11px] font-bold flex items-center gap-1 cursor-pointer hover:bg-rose-200 transition-colors ${
                    can("lead.update") ? "" : "hidden"
                  }`}
                >
                  <span>{leadPriority === "Cold" ? "❄" : "🔥"}</span>
                  <span>{leadPriority}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                <span className="flex items-center gap-1">
                  <Phone size={12} className="text-slate-400" />
                  {leadPhone}
                </span>
                <span className="text-slate-300">•</span>
                <span className="flex items-center gap-1">
                  <Mail size={12} className="text-slate-400" />
                  {leadEmail}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5 self-start md:self-auto">
            {sanitizedPhone ? (
              <a
                href={`tel:${sanitizedPhone}`}
                className="px-4 py-2 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <Phone size={13} />
                <span>Call</span>
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="px-4 py-2 rounded-xl bg-slate-200 text-slate-400 font-bold text-xs flex items-center gap-1.5 cursor-not-allowed"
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
                className="px-4 py-2 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <MessageSquare size={13} />
                <span>Whatsapp</span>
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="px-4 py-2 rounded-xl bg-slate-200 text-slate-400 font-bold text-xs flex items-center gap-1.5 cursor-not-allowed"
              >
                <MessageSquare size={13} />
                <span>Whatsapp</span>
              </button>
            )}
          </div>
        </div>

        {/* Lead Source, Created On, Lead Status Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-xs">
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-[10px] text-slate-400 block font-medium">Lead Source</span>
            <span className="font-bold text-slate-800">{leadSourceLabel}</span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-[10px] text-slate-400 block font-medium">Created On</span>
            <span className="font-bold text-slate-800">{createdOn}</span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[10px] text-slate-400 block font-medium">Lead Status</span>
              {can("lead.update") ? (
                <select
                  aria-label="Update Lead Status"
                  disabled={updatingStatus}
                  value={enquiry.status}
                  onChange={(e) => void handleStatusChange(e.target.value)}
                  className="mt-0.5 font-bold text-slate-800 bg-transparent text-xs cursor-pointer focus:outline-none"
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
              ) : (
                <span className="font-bold text-slate-800 mt-0.5 block">{leadStatus}</span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setInternalReassignModalOpen(true)}
              className={`text-xs font-bold text-[#1865F2] hover:underline cursor-pointer shrink-0 ${
                can("lead.update") ? "" : "hidden"
              }`}
            >
              Reassign
            </button>
          </div>
        </div>
      </div>

      {/* 3. Main Grid: Left Details + Right Timeline (Figma 1:1) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (Span 8) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Customer Requirement (Figma 1:1 Side-by-Side) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
            <h4 className="text-sm font-bold text-[#0B132B]">
              Customer Requirement
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
              {/* Left: 4 Cards (2x2 grid) */}
              <div className="md:col-span-7 grid grid-cols-2 gap-3 text-xs">
                {/* Property Type */}
                <div className="p-3 rounded-xl bg-slate-50/70 border border-slate-100 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#F5EEFF] flex items-center justify-center text-[#9333EA] shrink-0">
                    <Building size={16} />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">Property Type</span>
                    <span className="font-bold text-slate-800 text-xs">{propertyType}</span>
                  </div>
                </div>

                {/* Budget */}
                <div className="p-3 rounded-xl bg-slate-50/70 border border-slate-100 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#E6F8F0] flex items-center justify-center text-[#10B981] shrink-0">
                    <DollarSign size={16} />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">Budget</span>
                    <span className="font-bold text-slate-800 text-xs">{propertyBudget}</span>
                  </div>
                </div>

                {/* Preferred Location */}
                <div className="p-3 rounded-xl bg-slate-50/70 border border-slate-100 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#EAF2FF] flex items-center justify-center text-[#1865F2] shrink-0">
                    <MapPin size={16} />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">Location</span>
                    <span className="font-bold text-slate-800 text-xs">{propertyCity}</span>
                  </div>
                </div>

                {/* Lead Status */}
                <div className="p-3 rounded-xl bg-slate-50/70 border border-slate-100 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#FFF7ED] flex items-center justify-center text-[#EA580C] shrink-0">
                    <CheckCircle size={16} />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">Enquiry Status</span>
                    <span className="font-bold text-slate-800 text-xs">{leadStatus}</span>
                  </div>
                </div>
              </div>

              {/* Right: Requirement details */}
              <div className="md:col-span-5 flex flex-col justify-between">
                <span className="block text-[11px] font-bold text-slate-700 mb-1.5">Requirement details</span>
                <div className="flex-1 min-h-[90px] rounded-xl border border-slate-200/90 bg-white p-3.5 text-xs text-slate-700 leading-relaxed shadow-2xs">
                  {enquiry.message ? (
                    <p className="text-[11.5px] text-slate-600 whitespace-pre-wrap">{enquiry.message}</p>
                  ) : (
                    <p className="text-[11px] text-slate-400 italic">No requirement message provided by lead.</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Interested Properties */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#0B132B]">
                Interested Property {enquiry.property ? "(1)" : "(0)"}
              </h4>
            </div>

            {enquiry.property ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-2xs group flex flex-col justify-between">
                  <div className="relative h-36 w-full bg-slate-100">
                    <Image
                      src={propertyImage}
                      alt={propertyTitle}
                      fill
                      unoptimized={isUnoptimizedPropertyImage(propertyImage)}
                      sizes="(max-width: 640px) 100vw, 40vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/60 text-white text-[10px] font-semibold">
                      {propertyType}
                    </span>
                  </div>

                  <div className="p-3.5 space-y-2">
                    <div>
                      <h5 className="text-xs font-bold text-[#0B132B]">
                        {propertyTitle}
                      </h5>
                      <span className="text-[11px] text-slate-500 flex items-center gap-1">
                        📍 {propertyCity}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-sm font-extrabold text-[#0B132B]">
                        {propertyBudget}
                      </span>

                      <span className="px-3 py-1 rounded-lg border text-xs font-bold bg-blue-50 text-[#1865F2] border-blue-200">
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
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#0B132B]">
                Note &amp; Comment
              </h4>
              <button
                type="button"
                onClick={onAddNote || (() => setInternalNoteModalOpen(true))}
                className={`text-xs font-bold text-[#1865F2] hover:underline flex items-center gap-1 cursor-pointer ${
                  can("lead.update") ? "" : "hidden"
                }`}
              >
                <Plus size={13} />
                <span>Add Note</span>
              </button>
            </div>

            {enquiry.comment ? (
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-[#EAF2FF] text-[#1865F2] flex items-center justify-center text-[10px] font-bold shrink-0">
                    {initials}
                  </div>
                  <span className="text-xs font-bold text-[#0B132B]">
                    Latest Note
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed pl-8 whitespace-pre-wrap">
                  {enquiry.comment}
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">
                No notes or comments saved yet.
              </p>
            )}
          </div>
        </div>

        {/* Right Column (Span 4) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Quick Actions */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
            <h4 className="text-xs font-bold text-[#0B132B]">Quick Actions</h4>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setInternalFollowUpModalOpen(true)}
                className={`p-3 rounded-xl border border-slate-200 hover:border-[#1865F2] hover:bg-blue-50/40 flex flex-col items-center justify-center text-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
                  can("lead.update") ? "" : "hidden"
                }`}
              >
                <Calendar size={18} className="text-[#1865F2]" />
                <span className="text-[10px] font-bold text-slate-700 leading-tight">
                  Schedule follow-up
                </span>
              </button>

              <button
                type="button"
                onClick={onScheduleVisit || (() => setInternalVisitModalOpen(true))}
                className={`p-3 rounded-xl border border-slate-200 hover:border-[#1865F2] hover:bg-blue-50/40 flex flex-col items-center justify-center text-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
                  can("siteVisit.update") ? "" : "hidden"
                }`}
              >
                <Building size={18} className="text-[#1865F2]" />
                <span className="text-[10px] font-bold text-slate-700 leading-tight">
                  Schedule Site Visit
                </span>
              </button>

              <button
                type="button"
                onClick={() => setInternalReassignModalOpen(true)}
                className={`p-3 rounded-xl border border-slate-200 hover:border-[#1865F2] hover:bg-blue-50/40 flex flex-col items-center justify-center text-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
                  can("lead.update") ? "" : "hidden"
                }`}
              >
                <Share2 size={18} className="text-[#1865F2]" />
                <span className="text-[10px] font-bold text-slate-700 leading-tight">
                  Assign/Reassign
                </span>
              </button>

              <button
                type="button"
                onClick={onAddNote || (() => setInternalNoteModalOpen(true))}
                className={`p-3 rounded-xl border border-slate-200 hover:border-[#1865F2] hover:bg-blue-50/40 flex flex-col items-center justify-center text-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
                  can("lead.update") ? "" : "hidden"
                }`}
              >
                <Plus size={18} className="text-[#1865F2]" />
                <span className="text-[10px] font-bold text-slate-700 leading-tight">
                  + Add Notes
                </span>
              </button>
            </div>
          </div>

          {/* Recent Activity Timeline */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <h4 className="text-xs font-bold text-[#0B132B]">Recent Activity</h4>

            <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {[
                {
                  title: "Enquiry Submitted",
                  time: createdOn,
                  icon: CheckCircle,
                  color: "bg-blue-500",
                },
                {
                  title: `Status: ${leadStatus}`,
                  time: "Current",
                  icon: RefreshCw,
                  color: "bg-emerald-500",
                },
                ...(enquiry.comment
                  ? [
                      {
                        title: "Notes Updated",
                        time: "Saved",
                        icon: Plus,
                        color: "bg-amber-500",
                      },
                    ]
                  : []),
              ].map((act, i) => {
                const Icon = act.icon;
                return (
                  <div key={i} className="relative flex items-start justify-between gap-2">
                    <div
                      className={`absolute -left-6 w-5 h-5 rounded-full ${act.color} text-white flex items-center justify-center text-[10px] ring-4 ring-white shadow-xs`}
                    >
                      <Icon size={11} />
                    </div>
                    <div>
                      <span className="block text-xs font-bold text-slate-800 leading-tight">
                        {act.title}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-medium shrink-0">
                      {act.time}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Next Follow Up Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-[#0B132B]">Next Follow Up</h4>
              <button
                type="button"
                onClick={() => setInternalFollowUpModalOpen(true)}
                className={`text-slate-400 hover:text-slate-600 transition-colors cursor-pointer ${
                  can("lead.update") ? "" : "hidden"
                }`}
              >
                <Pencil size={13} />
              </button>
            </div>

            <div className="flex items-center gap-2.5 py-1">
              <div className="w-7 h-7 rounded-full bg-[#EAF2FF] flex items-center justify-center text-[#1865F2] shrink-0 font-bold text-xs">
                <Clock size={14} />
              </div>
              <span className="text-xs font-bold text-[#0B132B]">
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

            <p className="text-[11.5px] text-slate-500 leading-snug">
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
