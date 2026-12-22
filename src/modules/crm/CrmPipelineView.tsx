"use client";

import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Users,
  Filter,
  MapPin,
  TrendingUp,
  Ban,
  MoreVertical,
  Plus,
  User,
  ArrowRightLeft,
} from "lucide-react";
import { crmApi } from "@/modules/crm/crm.api";
import { propertyApi } from "@/modules/property/property.api";
import {
  CrmPageHeader,
  CrmStatTile,
  exportCsvRows,
  fetchNormalizedEnquiries,
  type NormalizedCrmLead,
} from "@/modules/crm/crm.helpers";
import { ImportLeadsModal, type ImportedLeadInput } from "@/modules/crm/ImportLeadsModal";
import { usePermissions } from "@/helpers/usePermissions";
import toast from "react-hot-toast";

const PIPELINE_COLUMNS = [
  {
    key: "New",
    apiStatus: "NEW",
    headerClass: "bg-[#DCEAFE] text-[#1D4ED8]",
  },
  {
    key: "Contacted",
    apiStatus: "CONTACTED",
    headerClass: "bg-[#FEF3C7] text-[#B45309]",
  },
  {
    key: "Converted",
    apiStatus: "CONVERTED",
    headerClass: "bg-[#D1FAE5] text-[#059669]",
  },
  {
    key: "Site Visit",
    apiStatus: "SITE_VISIT",
    headerClass: "bg-[#EDE9FE] text-[#7C3AED]",
  },
  {
    key: "Negotiation",
    apiStatus: "NEGOTIATION",
    headerClass: "bg-[#FFE4E6] text-[#E11D48]",
  },
] as const;

interface PortalCrmPipelineProps {
  onSelectLead?: (leadId: string) => void;
}

export const PortalCrmPipeline = ({ onSelectLead }: PortalCrmPipelineProps) => {
  const { can } = usePermissions();
  const queryClient = useQueryClient();

  const [expandedCols, setExpandedCols] = useState<Record<string, boolean>>({});
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);
  const [addLeadStage, setAddLeadStage] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: ["crm-leads-data"],
    queryFn: fetchNormalizedEnquiries,
  });

  const leads = useMemo(() => data?.leads ?? [], [data]);
  const apiStats = useMemo(() => data?.stats ?? {}, [data]);

  const kpis = useMemo(() => {
    const totalCount = apiStats.total ?? leads.length;
    const newCount = apiStats.new ?? leads.filter((l) => l.status === "New").length;
    const siteVisitCount =
      apiStats.siteVisit ?? leads.filter((l) => l.status === "Site Visit").length;
    const convertedCount =
      apiStats.converted ?? leads.filter((l) => l.status === "Converted").length;
    const cancelledCount =
      apiStats.cancelled ?? leads.filter((l) => l.status === "Not Respond").length;

    return {
      totalCount: Number(totalCount).toLocaleString("en-IN"),
      newCount,
      siteVisitCount,
      convertedCount,
      cancelledCount,
    };
  }, [apiStats, leads]);

  const moveLeadToStage = async (
    lead: NormalizedCrmLead,
    targetApiStatus: string,
    targetLabel: string
  ) => {
    if (!can("lead.update")) {
      toast.error("You do not have permission to move leads.");
      return;
    }
    try {
      await crmApi.updateEnquiryStatus(lead.id, targetApiStatus);
      await queryClient.invalidateQueries({ queryKey: ["crm-leads-data"] });
      toast.success(`Moved ${lead.name} to ${targetLabel}`);
    } catch {
      toast.error("Could not update lead stage.");
    }
  };

  const handleAddLeadSubmit = async (rows: ImportedLeadInput[]) => {
    try {
      await Promise.all(
        rows.map((item) =>
          propertyApi.submitEnquiry({
            name: item.name,
            phone: item.phone,
            email: item.email,
            message: [
              addLeadStage ? `Pipeline Stage: ${addLeadStage}` : "",
              item.message || "Added via Pipeline Board",
            ]
              .filter(Boolean)
              .join(" | "),
            source: "ENQUIRY_FORM",
            ...(item.propertyId ? { propertyId: item.propertyId } : {}),
          })
        )
      );
      setAddLeadStage(null);
      await queryClient.invalidateQueries({ queryKey: ["crm-leads-data"] });
      toast.success("Lead added to pipeline.");
    } catch {
      toast.error("Could not add lead right now.");
    }
  };

  const handleExport = () => {
    exportCsvRows(
      "crm-pipeline.csv",
      ["Lead", "Phone", "Property", "Project", "Price", "Stage", "Assigned To"],
      leads.map((l) => [
        l.name,
        l.phone,
        l.property,
        l.project,
        l.price,
        l.status,
        l.assignedTo,
      ])
    );
  };

  return (
    <div className="space-y-4 font-jakarta pb-8">
      <CrmPageHeader
        title="Pipeline"
        subtitle="Track Leads Through Every Stage And Manage Deals From Enquiry To Closure."
        onExport={handleExport}
      />

      {/* 5 KPI Cards (Figma 1:1) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <CrmStatTile
          icon={<Users size={20} className="text-[#1865F2]" />}
          iconBg="bg-[#EAF1FF]"
          value={kpis.totalCount}
          label="Total Leads"
        />
        <CrmStatTile
          icon={<Filter size={20} className="text-[#8B5CF6]" />}
          iconBg="bg-[#F3E8FF]"
          value={kpis.newCount}
          label="New Leads"
        />
        <CrmStatTile
          icon={<MapPin size={20} className="text-[#10B981]" />}
          iconBg="bg-[#E6F9F1]"
          value={kpis.siteVisitCount}
          label="Site Visit"
        />
        <CrmStatTile
          icon={<TrendingUp size={20} className="text-[#EF4444]" />}
          iconBg="bg-[#FFE4E6]"
          value={kpis.convertedCount}
          label="Conversions"
        />
        <CrmStatTile
          icon={<Ban size={20} className="text-[#EC4899]" />}
          iconBg="bg-[#FCE7F3]"
          value={kpis.cancelledCount}
          label="Cancelled"
        />
      </div>

      {/* 5-Column Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-3.5 items-start">
        {PIPELINE_COLUMNS.map((col) => {
          const colLeads = leads.filter((l) => l.status === col.key);
          const isExpanded = Boolean(expandedCols[col.key]);
          const visibleLeads = isExpanded ? colLeads : colLeads.slice(0, 3);

          return (
            <div key={col.key} className="space-y-2.5">
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (!draggedLeadId) return;
                  const target = leads.find((l) => l.id === draggedLeadId);
                  setDraggedLeadId(null);
                  if (target && target.status !== col.key) {
                    moveLeadToStage(target, col.apiStatus, col.key);
                  }
                }}
                className="bg-white rounded-2xl border border-slate-100 p-2.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-2.5"
              >
                {/* Pastel Stage Pill Header */}
                <div
                  className={`py-2.5 px-3 rounded-xl text-center text-[15px] font-semibold ${col.headerClass}`}
                >
                  {col.key}
                </div>

                {/* Cards Stack */}
                {visibleLeads.length === 0 ? (
                  <div className="py-8 text-center text-[11px] text-slate-400 border border-dashed border-slate-100 rounded-xl">
                    No leads in {col.key}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {visibleLeads.map((lead) => (
                      <div
                        key={lead.id}
                        draggable={can("lead.update")}
                        onDragStart={() => setDraggedLeadId(lead.id)}
                        className="relative rounded-xl border border-slate-100 hover:border-blue-200 bg-white p-2.5 transition-all shadow-2xs"
                      >
                        <div className="flex items-start gap-2.5">
                          <button
                            type="button"
                            onClick={() => onSelectLead?.(lead.id)}
                            className="w-9 h-9 rounded-full bg-slate-100 text-[#0B132B] font-bold text-xs flex items-center justify-center shrink-0 cursor-pointer hover:bg-[#EBF2FF] hover:text-[#1865F2]"
                          >
                            {lead.initials}
                          </button>

                          <div
                            onClick={() => onSelectLead?.(lead.id)}
                            className="flex-1 min-w-0 cursor-pointer"
                          >
                            <div className="text-[12px] font-bold text-[#0B132B] truncate hover:text-[#1865F2]">
                              {lead.name}
                            </div>
                            <div className="text-[10.5px] font-medium text-slate-700 truncate mt-0.5">
                              {lead.property}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {lead.project}
                            </div>
                            <div className="text-[10.5px] font-bold text-[#0B132B] mt-0.5">
                              {lead.price}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenuId((prev) => (prev === lead.id ? null : lead.id))
                            }
                            className="text-slate-400 hover:text-[#0B132B] p-0.5 cursor-pointer"
                          >
                            <MoreVertical size={13} />
                          </button>
                        </div>

                        {openMenuId === lead.id && (
                          <div className="absolute right-2 top-9 z-30 w-44 bg-white rounded-xl shadow-xl border border-slate-100 py-1 text-[11px]">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onSelectLead?.(lead.id);
                              }}
                              className="w-full px-3 py-1.5 text-left hover:bg-[#F4F8FF] flex items-center gap-2 text-[#0B132B] cursor-pointer"
                            >
                              <User size={12} className="text-[#1865F2]" />
                              <span>Customer profile</span>
                            </button>
                            {PIPELINE_COLUMNS.filter((c) => c.key !== col.key).map((target) => (
                              <button
                                key={target.key}
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  moveLeadToStage(lead, target.apiStatus, target.key);
                                }}
                                className="w-full px-3 py-1.5 text-left hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
                              >
                                <ArrowRightLeft size={11} className="text-slate-400" />
                                <span>Move to {target.key}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {colLeads.length > 3 && (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedCols((prev) => ({
                        ...prev,
                        [col.key]: !prev[col.key],
                      }))
                    }
                    className="w-full py-1 text-center text-[11px] font-semibold text-slate-500 hover:text-[#1865F2] cursor-pointer"
                  >
                    {isExpanded ? "Show Less" : `See More (${colLeads.length - 3})`}
                  </button>
                )}
              </div>

              {can("lead.create") && (
                <button
                  type="button"
                  onClick={() => setAddLeadStage(col.key)}
                  className="w-full py-2.5 rounded-xl bg-white border border-slate-200 hover:border-[#1865F2] text-[12px] font-medium text-[#0B132B] hover:text-[#1865F2] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus size={14} />
                  <span>Add Lead</span>
                </button>
              )}
            </div>
          );
        })}
      </div>

      <ImportLeadsModal
        isOpen={Boolean(addLeadStage)}
        onClose={() => setAddLeadStage(null)}
        onImport={handleAddLeadSubmit}
      />
    </div>
  );
};
