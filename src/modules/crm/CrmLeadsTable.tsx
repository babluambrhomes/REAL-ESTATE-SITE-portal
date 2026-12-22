"use client";

import Image from "next/image";
import {
  ClipboardList,
  Edit3,
  MoreHorizontal,
  Phone,
  Plus,
  RotateCw,
  Target,
  Trash2,
  User,
  UserCheck,
} from "lucide-react";
import { Can } from "@/guards/Can";
import { isUnoptimizedPropertyImage } from "@/modules/property/property.helpers";
import {
  getLeadPriorityBadgeClass,
  getLeadStatusBadgeClass,
  LEAD_STATUS_PIPELINE_OPTIONS,
  type CrmLeadRow,
} from "@/modules/crm/crm.service";

interface CrmLeadsTableProps {
  leads: CrmLeadRow[];
  loading: boolean;
  isOrganization: boolean;
  canUpdateLead: boolean;
  selectedLeads: string[];
  contextMenuLeadId: string | null;
  onSelectAll: () => void;
  onToggleSelect: (id: string) => void;
  onToggleContextMenu: (id: string) => void;
  onSelectLead?: (id: string) => void;
  onUpdateStatus: (leadId: string, newStatus: string) => void;
  onDeleteLead: (leadId: string) => void;
  onOpenModal: (
    lead: CrmLeadRow,
    modal: "priority" | "note" | "siteVisit" | "followUp" | "assign"
  ) => void;
}

export function CrmLeadsTable({
  leads,
  loading,
  isOrganization,
  canUpdateLead,
  selectedLeads,
  contextMenuLeadId,
  onSelectAll,
  onToggleSelect,
  onToggleContextMenu,
  onSelectLead,
  onUpdateStatus,
  onDeleteLead,
  onOpenModal,
}: CrmLeadsTableProps) {
  return (
    <div className="overflow-x-auto overflow-y-visible">
      <table className="w-full text-left text-xs">
        <thead className="bg-white border-b border-slate-200 text-slate-700 font-semibold text-[11.5px]">
          <tr>
            <th className="py-3 px-3 w-14">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={selectedLeads.length === leads.length && leads.length > 0}
                  onChange={onSelectAll}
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
            {isOrganization ? (
              <th className="py-3 px-3">Assigned To</th>
            ) : (
              <th className="py-3 px-3 text-center">Actions</th>
            )}
            <th className="py-3 px-3">Last Active</th>
            <th className="py-3 px-3">Follow-Up</th>
            {isOrganization ? (
              <th className="py-3 px-3 text-center">Actions</th>
            ) : (
              <th className="py-3 px-3">Notes</th>
            )}
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {loading ? (
            <tr>
              <td colSpan={10} className="py-10 text-center text-xs text-slate-500">
                Loading leads...
              </td>
            </tr>
          ) : leads.length === 0 ? (
            <tr>
              <td colSpan={10} className="py-10 text-center text-xs text-slate-500">
                No leads found matching your filters.
              </td>
            </tr>
          ) : (
            leads.map((row) => {
              const digitsOnly = row.phone.replace(/[^0-9]/g, "");
              const actionsCell = (
                <td className="py-3.5 px-3 whitespace-nowrap text-center">
                  <div className="inline-flex items-center gap-1.5 relative">
                    {digitsOnly ? (
                      <>
                        <a
                          href={`tel:${row.phone.replace(/[^\d+]/g, "")}`}
                          className="w-7 h-7 rounded-full bg-[#EAF2FF] hover:bg-blue-100 text-[#1865F2] flex items-center justify-center transition-colors"
                          title="Call"
                        >
                          <Phone size={12} />
                        </a>
                        <a
                          href={`https://wa.me/${digitsOnly}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-7 h-7 rounded-full bg-[#E6F8F0] hover:bg-emerald-100 text-[#10B981] flex items-center justify-center transition-colors"
                          title="WhatsApp"
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2m.01 1.67c2.2 0 4.26.86 5.82 2.42a8.225 8.225 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24M8.53 7.33c-.16 0-.36.03-.54.27-.18.24-.7.69-.7 1.67 0 .98.72 1.93.82 2.07.1.13 1.39 2.19 3.42 3.03 1.7.7 2.05.56 2.42.53.37-.04 1.2-.49 1.37-.97.17-.47.17-.88.12-.97-.05-.08-.19-.13-.4-.24s-1.2-.59-1.39-.66-.32-.1-.46.1-.53.66-.65.8-.24.15-.45.05c-.21-.1-.89-.33-1.69-1.05-.62-.56-1.04-1.25-1.16-1.46-.12-.21-.01-.32.09-.43.1-.1.21-.24.32-.36.1-.12.14-.2.21-.34.07-.13.04-.25-.02-.35-.06-.1-.53-1.28-.73-1.75-.19-.46-.39-.4-.53-.4z" />
                          </svg>
                        </a>
                      </>
                    ) : (
                      <span className="text-[10px] text-slate-400 px-1.5">—</span>
                    )}

                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => onToggleContextMenu(row.id)}
                        className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
                        title="More options"
                      >
                        <MoreHorizontal size={14} />
                      </button>

                      {contextMenuLeadId === row.id && (
                        <div className="absolute right-0 top-full mt-1.5 z-50 w-52 bg-white rounded-xl shadow-xl border border-slate-100 py-1.5 text-left animate-in fade-in zoom-in-95 duration-150">
                          <button
                            type="button"
                            onClick={() => {
                              onToggleContextMenu(row.id);
                              onSelectLead?.(row.id);
                            }}
                            className="w-full px-3.5 py-2 bg-[#EFF6FF] hover:bg-blue-100/70 text-[#1865F2] text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <User size={14} className="text-[#1865F2]" />
                            <span>customer profile</span>
                          </button>

                          {canUpdateLead && (
                            <>
                              <button
                                type="button"
                                onClick={() => onOpenModal(row, "followUp")}
                                className="w-full px-3.5 py-2 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer"
                              >
                                <RotateCw size={14} className="text-slate-500" />
                                <span>Schedule Follow-up</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onOpenModal(row, "siteVisit")}
                                className="w-full px-3.5 py-2 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer"
                              >
                                <ClipboardList size={14} className="text-slate-500" />
                                <span>Schedule Site Visit</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onOpenModal(row, "priority")}
                                className="w-full px-3.5 py-2 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer"
                              >
                                <Target size={14} className="text-slate-500" />
                                <span>Change Priority</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onOpenModal(row, "assign")}
                                className="w-full px-3.5 py-2 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer"
                              >
                                <UserCheck size={14} className="text-slate-500" />
                                <span>
                                  {row.assignedTo && row.assignedTo !== "Unassigned"
                                    ? `Assigned: ${row.assignedTo}`
                                    : "Assign Lead"}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onOpenModal(row, "note")}
                                className="w-full px-3.5 py-2 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer"
                              >
                                <Edit3 size={14} className="text-slate-500" />
                                <span>Edit Lead / Note</span>
                              </button>
                            </>
                          )}

                          <Can action="lead.delete">
                            <button
                              type="button"
                              onClick={() => onDeleteLead(row.id)}
                              className="w-full px-3.5 py-2 hover:bg-rose-50 text-slate-700 hover:text-rose-600 text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer"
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
              );

              return (
                <tr key={row.id} className="hover:bg-slate-50/70 transition-colors relative">
                  <td className="py-3.5 px-3 font-medium text-slate-500 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedLeads.includes(row.id)}
                        onChange={() => onToggleSelect(row.id)}
                        className="w-3.5 h-3.5 rounded border-slate-300 text-[#1865F2] focus:ring-[#1865F2] cursor-pointer"
                      />
                      <span>{row.no}</span>
                    </div>
                  </td>

                  <td className="py-3.5 px-3">
                    <div
                      onClick={() => onSelectLead?.(row.id)}
                      className="flex items-center gap-2.5 cursor-pointer group max-w-[175px]"
                    >
                      <div className="w-8 h-8 rounded-full bg-[#EAF2FF] text-[#1865F2] font-bold text-[11px] flex items-center justify-center shrink-0 border border-[#BFDBFE]">
                        {row.initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <span
                          className="font-bold text-slate-800 block text-[11.5px] group-hover:text-[#1865F2] transition-colors truncate"
                          title={row.name}
                        >
                          {row.name}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium block truncate">
                          {row.phone}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-3">
                    <div className="flex items-center gap-2 max-w-[230px]">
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
                      <div className="min-w-0 flex-1">
                        <span
                          className="font-bold text-slate-800 block text-[11px] truncate leading-tight"
                          title={row.property}
                        >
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

                  <td
                    className="py-3.5 px-3 text-[11.5px] text-slate-600 font-medium whitespace-nowrap max-w-[120px] truncate"
                    title={row.location}
                  >
                    {row.location}
                  </td>

                  <td className="py-3.5 px-3 whitespace-nowrap">
                    {canUpdateLead ? (
                      <select
                        aria-label={`Status for ${row.name}`}
                        value={
                          LEAD_STATUS_PIPELINE_OPTIONS.includes(
                            row.status as (typeof LEAD_STATUS_PIPELINE_OPTIONS)[number]
                          )
                            ? row.status
                            : "New"
                        }
                        onChange={(e) => onUpdateStatus(row.id, e.target.value)}
                        className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer focus:outline-none ${getLeadStatusBadgeClass(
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
                        className={`px-3 py-1 rounded-md border text-[11px] font-semibold inline-block ${getLeadStatusBadgeClass(
                          row.status
                        )}`}
                      >
                        {row.status}
                      </span>
                    )}
                  </td>

                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onOpenModal(row, "priority")}
                      className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold flex items-center gap-1 cursor-pointer hover:opacity-85 transition-opacity ${getLeadPriorityBadgeClass(
                        row.priority
                      )}`}
                    >
                      {(row.priority === "Hot" || row.priority === "Warm") && <span>🔥</span>}
                      {row.priority === "Cold" && <span>❄</span>}
                      <span>{row.priority}</span>
                    </button>
                  </td>

                  {isOrganization ? (
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {row.assignedTo === "Unassigned" || row.assignedTo === "Reassigne" ? (
                        <button
                          type="button"
                          onClick={() => onOpenModal(row, "assign")}
                          className="px-2.5 py-1 rounded-md bg-[#EAF2FF] text-[#1865F2] hover:bg-blue-100 font-semibold text-[11px] transition-colors cursor-pointer"
                        >
                          Reassign
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenModal(row, "assign")}
                          className="text-[11.5px] font-medium text-slate-700 hover:text-[#1865F2] cursor-pointer"
                          title="Click to reassign"
                        >
                          {row.assignedTo}
                        </button>
                      )}
                    </td>
                  ) : (
                    actionsCell
                  )}

                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <span className="font-bold text-slate-800 block text-[11px] leading-tight">
                      {row.lastActive}
                    </span>
                    <span className="text-[10px] text-slate-400 block leading-tight">
                      {row.lastActiveAction}
                    </span>
                  </td>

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

                  {isOrganization ? (
                    actionsCell
                  ) : (
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {canUpdateLead ? (
                        <button
                          type="button"
                          onClick={() => onOpenModal(row, "note")}
                          className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#0B132B] hover:text-[#1865F2] cursor-pointer transition-colors"
                        >
                          <Plus size={13} />
                          <span>Add Notes</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">—</span>
                      )}
                    </td>
                  )}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
