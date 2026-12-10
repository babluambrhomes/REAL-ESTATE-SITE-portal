"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, MessageSquare, Phone, RefreshCw, Users } from "lucide-react";
import toast from "react-hot-toast";
import { usePermissions } from "@/lib/auth/usePermissions";
import { crmApi, type ApiEnquiry } from "@/lib/features/crm/crmApi";
import { formatPriceInr } from "@/lib/features/property/propertyAdapter";
import { formatApiErrorMessage } from "../helpers";
import type { PropertyLeadItem } from "../types";

interface PropertiesLeadsTabProps {
  onSelectLead?: (leadId: string) => void;
}

const LEAD_STATUS_FILTERS = ["All", "NEW", "CONTACTED", "SITE_VISIT", "NEGOTIATION", "WON"] as const;

const STATUS_LABELS: Record<string, string> = {
  All: "All",
  NEW: "Fresh",
  CONTACTED: "Follow Up",
  SITE_VISIT: "Visit Scheduled",
  NEGOTIATION: "Negotiation",
  WON: "Converted",
};

function mapEnquiryToLeadItem(enquiry: ApiEnquiry): PropertyLeadItem {
  const budgetNum = Number(enquiry.property?.minPrice || 0);
  return {
    id: enquiry.id,
    name: enquiry.name || "Prospective Buyer",
    phone: enquiry.phone || "",
    email: enquiry.email || "",
    property: enquiry.property?.title || "Property Inquiry",
    budget: budgetNum > 0 ? formatPriceInr(budgetNum) : "Not specified",
    status: enquiry.status,
    date: enquiry.createdAt
      ? new Date(enquiry.createdAt).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
        })
      : "Recent",
  };
}

export function PropertiesLeadsTab({ onSelectLead }: PropertiesLeadsTabProps) {
  const { can } = usePermissions();
  const canReadLeads = can("lead.read");
  const [statusFilter, setStatusFilter] = useState<string>("All");

  const leadsQuery = useQuery<PropertyLeadItem[], Error>({
    queryKey: ["properties", "tab-leads"],
    enabled: canReadLeads,
    queryFn: async () => {
      const res = await crmApi.getEnquiries({ limit: 25 });
      const rows = res?.data?.data ?? [];
      return Array.isArray(rows) ? rows.map(mapEnquiryToLeadItem) : [];
    },
  });

  const leads = leadsQuery.data ?? [];
  const filteredLeads = leads.filter(
    (lead) => statusFilter === "All" || lead.status === statusFilter
  );

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-[20px] font-bold text-[#0B132B]">
            Property Inquiries &amp; Buyer Leads ({leads.length})
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Direct phone, WhatsApp, and meeting requests from interested buyers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {LEAD_STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                statusFilter === st
                  ? "bg-[#1865F2] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {STATUS_LABELS[st] ?? st}
            </button>
          ))}
        </div>
      </div>

      {leadsQuery.isError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/80 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-rose-800">
            <AlertCircle size={16} className="text-rose-600 shrink-0" />
            <span>{formatApiErrorMessage(leadsQuery.error, "Could not load leads.")}</span>
          </div>
          <button
            type="button"
            onClick={() => leadsQuery.refetch()}
            className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw size={12} />
            Retry
          </button>
        </div>
      )}

      {leadsQuery.isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((row) => (
            <div key={row} className="h-20 rounded-xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : filteredLeads.length === 0 ? (
        <div className="py-12 px-4 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 space-y-2">
          <Users size={30} className="mx-auto text-slate-400" />
          <p className="text-sm font-bold text-slate-700">No leads found</p>
          <p className="text-xs text-slate-400">
            {leads.length === 0
              ? "Buyer inquiries for your properties will appear here."
              : "Try switching the status filter above."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredLeads.map((lead) => (
            <div
              key={lead.id}
              className="rounded-xl border border-slate-200/80 bg-white p-4 hover:shadow-xs transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-full bg-[#EAF2FF] text-[#1865F2] font-black text-sm flex items-center justify-center shrink-0">
                  {lead.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-[15px] font-bold text-[#0B132B]">{lead.name}</h4>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-[#1865F2] border border-blue-200">
                      {STATUS_LABELS[lead.status] ?? lead.status}
                    </span>
                    <span className="text-[11px] text-slate-400">• {lead.date}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Interested in: <strong className="text-slate-700">{lead.property}</strong> | Budget:{" "}
                    <strong className="text-[#1865F2]">{lead.budget}</strong>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {lead.phone && (
                  <>
                    <a
                      href={`tel:${lead.phone}`}
                      onClick={() => toast.success(`Calling ${lead.name}...`)}
                      className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:border-blue-400 hover:text-[#1865F2] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Phone size={13} className="text-[#1865F2]" />
                      <span>Call</span>
                    </a>
                    <a
                      href={`https://wa.me/${lead.phone.replace(/[^\d]/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <MessageSquare size={13} />
                      <span>WhatsApp</span>
                    </a>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => onSelectLead?.(lead.id)}
                  className="px-4 py-1.5 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Full Profile
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
