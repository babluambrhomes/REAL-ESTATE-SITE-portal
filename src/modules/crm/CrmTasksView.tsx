"use client";

import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Hourglass,
  Clock,
  AlertCircle,
  Search,
  MoreHorizontal,
  SlidersHorizontal,
  User,
  CalendarClock,
  FilePlus2,
  XCircle,
  Trash2,
} from "lucide-react";
import { crmApi, type ApiFollowUp } from "@/modules/crm/crm.api";
import {
  CrmPageHeader,
  CrmStatTile,
  PRIORITY_BADGE_STYLE,
  exportCsvRows,
  fetchNormalizedEnquiries,
} from "@/modules/crm/crm.helpers";
import { ScheduleFollowUpModal, type FollowUpPayload } from "@/modules/crm/ScheduleFollowUpModal";
import { AddNoteModal } from "@/modules/crm/AddNoteModal";
import { usePermissions } from "@/helpers/usePermissions";
import { ConfirmDeleteModal } from "@/components/ui/ConfirmDeleteModal";
import toast from "react-hot-toast";

interface TaskRowItem {
  id: string;
  leadId: string;
  no: string;
  task: string;
  leadName: string;
  leadInitials: string;
  leadPhone: string;
  property: string;
  location: string;
  priority: "Hot" | "Warm" | "Cold" | "Medium";
  dueRelative: string;
  dueSub: string;
  dueColor: string;
  isOverdue: boolean;
  status: "Pending" | "In Progress" | "Completed";
  assignedTo: string;
}

const TASK_STATUS_BADGE: Record<TaskRowItem["status"], string> = {
  Pending: "bg-[#FEF3C7] text-[#B45309]",
  "In Progress": "bg-[#DCEAFE] text-[#1D4ED8]",
  Completed: "bg-[#DCFCE7] text-[#15803D]",
};

function mapFollowUpTypeToTitle(type?: string, message?: string | null): string {
  if (message && message.trim().length > 0 && message.length < 48) return message.trim();
  const t = (type || "").toUpperCase();
  if (t === "CALL") return "Call For Follow-Up";
  if (t === "WHATSAPP") return "Send Property Details";
  if (t === "SITE_VISIT") return "Schedule Site Visit";
  if (t === "MEETING") return "Prepare Final Proposal";
  if (t === "EMAIL") return "Follow Up On Documents";
  return "Update CRM Notes";
}

function formatDueDate(isoTime?: string) {
  if (!isoTime) {
    return { rel: "Today At", sub: "4:00 PM", color: "text-[#E11D48]", overdue: false };
  }
  const d = new Date(isoTime);
  if (Number.isNaN(d.getTime())) {
    return { rel: "Upcoming", sub: "4:00 PM", color: "text-slate-600", overdue: false };
  }
  const now = new Date();
  const overdue = d.getTime() < now.getTime();
  const timeStr = d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);

  if (d.toDateString() === now.toDateString()) {
    return { rel: "Today At", sub: timeStr, color: "text-[#E11D48]", overdue };
  }
  if (d.toDateString() === tomorrow.toDateString()) {
    return { rel: "Tomorrow At", sub: timeStr, color: "text-[#059669]", overdue: false };
  }
  return {
    rel: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    sub: timeStr,
    color: overdue ? "text-[#E11D48]" : "text-slate-700",
    overdue,
  };
}

interface PortalCrmTasksProps {
  onSelectLead?: (leadId: string) => void;
}

export const PortalCrmTasks = ({ onSelectLead }: PortalCrmTasksProps) => {
  const { can } = usePermissions();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState("");
  const [propertyFilter, setPropertyFilter] = useState("All");
  const [locationFilter, setLocationFilter] = useState("All");
  const [assigneeFilter, setAssigneeFilter] = useState("All");
  const [dueFilter, setDueFilter] = useState("All");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [statusOverrides, setStatusOverrides] = useState<Record<string, TaskRowItem["status"]>>({});
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [activeTask, setActiveTask] = useState<TaskRowItem | null>(null);
  const [followUpModalOpen, setFollowUpModalOpen] = useState(false);
  const [noteModalOpen, setNoteModalOpen] = useState(false);

  const { data: taskRows = [], isLoading } = useQuery<TaskRowItem[]>({
    queryKey: ["crm-follow-ups"],
    queryFn: async () => {
      const [fuRes, leadsBundle] = await Promise.all([
        crmApi.getFollowUps({ limit: 50 }).catch(() => null),
        fetchNormalizedEnquiries().catch(() => ({ leads: [], stats: {} })),
      ]);

      const rawFu = fuRes?.data as ApiFollowUp[] | { data?: ApiFollowUp[] } | undefined;
      const fuList: ApiFollowUp[] = Array.isArray(rawFu)
        ? rawFu
        : Array.isArray(rawFu?.data)
          ? rawFu.data
          : [];

      const leadMap = new Map(leadsBundle.leads.map((l) => [l.id, l]));
      const items: TaskRowItem[] = [];

      fuList.forEach((fu, idx) => {
        const linked = leadMap.get(fu.leadInquiryId);
        const due = formatDueDate(fu.followUpTime);
        const statusRaw = (fu.status || "PENDING").toUpperCase();
        const mappedStatus: TaskRowItem["status"] =
          statusRaw === "COMPLETED" || statusRaw === "DONE"
            ? "Completed"
            : statusRaw === "IN_PROGRESS"
              ? "In Progress"
              : "Pending";

        const leadName = fu.leadInquiry?.name || linked?.name || "Buyer";
        items.push({
          id: fu.id,
          leadId: fu.leadInquiryId,
          no: `${idx + 1}.`,
          task: mapFollowUpTypeToTitle(fu.type, fu.message),
          leadName,
          leadInitials: (leadName[0] || "B").toUpperCase(),
          leadPhone: fu.leadInquiry?.phone || linked?.phone || "—",
          property: fu.leadInquiry?.property?.title || linked?.property || "Property",
          location: linked?.location || "—",
          priority: linked?.priority || "Hot",
          dueRelative: due.rel,
          dueSub: due.sub,
          dueColor: due.color,
          isOverdue: due.overdue && mappedStatus !== "Completed",
          status: mappedStatus,
          assignedTo: linked?.assignedTo || "Unassigned",
        });
      });

      if (items.length === 0) {
        leadsBundle.leads.slice(0, 15).forEach((l, idx) => {
          const defaultTitle =
            l.status === "New"
              ? "Call For Follow-Up"
              : l.status === "Site Visit"
                ? "Schedule Site Visit"
                : l.status === "Negotiation"
                  ? "Prepare Final Proposal"
                  : l.status === "Converted"
                    ? "Follow Up On Documents"
                    : "Send Property Details";
          const derivedStatus: TaskRowItem["status"] =
            l.status === "Converted"
              ? "Completed"
              : l.status === "Contacted" || l.status === "Negotiation"
                ? "In Progress"
                : "Pending";
          items.push({
            id: `lead-task-${l.id}`,
            leadId: l.id,
            no: `${idx + 1}.`,
            task: defaultTitle,
            leadName: l.name,
            leadInitials: l.initials,
            leadPhone: l.phone,
            property: l.property,
            location: l.location,
            priority: l.priority,
            dueRelative: l.followUpDate === "—" ? "Today At" : l.followUpDate,
            dueSub: l.followUpTime || "4:00 PM",
            dueColor: l.status === "New" ? "text-[#E11D48]" : "text-[#0B132B]",
            isOverdue: false,
            status: derivedStatus,
            assignedTo: l.assignedTo,
          });
        });
      }

      return items;
    },
  });

  const rowsWithOverrides = useMemo(
    () =>
      taskRows.map((row) => ({
        ...row,
        status: statusOverrides[row.id] ?? row.status,
      })),
    [taskRows, statusOverrides]
  );

  const stats = useMemo(() => {
    const total = rowsWithOverrides.length;
    const pending = rowsWithOverrides.filter((r) => r.status === "Pending").length;
    const inProgress = rowsWithOverrides.filter((r) => r.status === "In Progress").length;
    const completed = rowsWithOverrides.filter((r) => r.status === "Completed").length;
    const overdue = rowsWithOverrides.filter((r) => r.isOverdue).length;
    return { total, pending, inProgress, completed, overdue };
  }, [rowsWithOverrides]);

  const propertyOptions = useMemo(
    () => Array.from(new Set(rowsWithOverrides.map((r) => r.property).filter(Boolean))),
    [rowsWithOverrides]
  );
  const locationOptions = useMemo(
    () =>
      Array.from(
        new Set(rowsWithOverrides.map((r) => r.location).filter((v) => v && v !== "—"))
      ),
    [rowsWithOverrides]
  );
  const assigneeOptions = useMemo(
    () =>
      Array.from(new Set(rowsWithOverrides.map((r) => r.assignedTo).filter(Boolean))),
    [rowsWithOverrides]
  );

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rowsWithOverrides.filter((row) => {
      if (propertyFilter !== "All" && row.property !== propertyFilter) return false;
      if (locationFilter !== "All" && row.location !== locationFilter) return false;
      if (assigneeFilter !== "All" && row.assignedTo !== assigneeFilter) return false;
      if (dueFilter === "today" && !row.dueRelative.toLowerCase().includes("today"))
        return false;
      if (dueFilter === "overdue" && !row.isOverdue) return false;
      if (
        q &&
        !row.task.toLowerCase().includes(q) &&
        !row.leadName.toLowerCase().includes(q) &&
        !row.leadPhone.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    rowsWithOverrides,
    propertyFilter,
    locationFilter,
    assigneeFilter,
    dueFilter,
    searchQuery,
  ]);

  const isSyntheticTask = (id: string) => id.startsWith("lead-task-");

  const handleCompleteFollowUp = async (row: TaskRowItem) => {
    if (!isSyntheticTask(row.id)) {
      try {
        await crmApi.completeFollowUp(row.id, "Completed");
        await queryClient.invalidateQueries({ queryKey: ["crm-follow-ups"] });
      } catch {
        toast.error("Could not mark follow-up completed.");
        return;
      }
    }
    setStatusOverrides((prev) => ({ ...prev, [row.id]: "Completed" }));
    toast.success("Task marked completed.");
  };

  const handleCancelFollowUp = async (row: TaskRowItem) => {
    if (!isSyntheticTask(row.id)) {
      try {
        await crmApi.cancelFollowUp(row.id, "Cancelled by seller");
        await queryClient.invalidateQueries({ queryKey: ["crm-follow-ups"] });
        toast.success("Follow-up cancelled.");
      } catch {
        toast.error("Could not cancel follow-up.");
      }
    } else {
      setStatusOverrides((prev) => ({ ...prev, [row.id]: "Pending" }));
      toast.success("Task updated.");
    }
  };

  const [pendingDeleteTask, setPendingDeleteTask] = useState<TaskRowItem | null>(null);
  const [isDeletingTask, setIsDeletingTask] = useState(false);

  const handleConfirmDeleteFollowUp = async () => {
    if (!pendingDeleteTask || isSyntheticTask(pendingDeleteTask.id)) return;
    setIsDeletingTask(true);
    try {
      await crmApi.deleteFollowUp(pendingDeleteTask.id);
      await queryClient.invalidateQueries({ queryKey: ["crm-follow-ups"] });
      setPendingDeleteTask(null);
      toast.success("Follow-up deleted.");
    } catch {
      toast.error("Could not delete follow-up.");
    } finally {
      setIsDeletingTask(false);
    }
  };

  const cycleTaskStatus = async (row: TaskRowItem) => {
    const order: TaskRowItem["status"][] = ["Pending", "In Progress", "Completed"];
    const next = order[(order.indexOf(row.status) + 1) % order.length];
    if (next === "Completed" && !isSyntheticTask(row.id)) {
      await handleCompleteFollowUp(row);
      return;
    }
    setStatusOverrides((prev) => ({ ...prev, [row.id]: next }));
    toast.success(`Task marked as ${next}`);
  };

  const handleScheduleFollowUp = async (payload: FollowUpPayload) => {
    if (!activeTask) return;
    try {
      await crmApi.createFollowUp({
        leadInquiryId: activeTask.leadId,
        type: payload.type,
        followUpTime: payload.followUpTime,
        message: payload.message,
      });
      await queryClient.invalidateQueries({ queryKey: ["crm-follow-ups"] });
      await queryClient.invalidateQueries({ queryKey: ["crm-leads-data"] });
      toast.success("Follow-up task scheduled.");
    } catch {
      toast.error("Could not schedule follow-up.");
    }
  };

  const handleSaveNote = async (note: { type: string; details: string }) => {
    if (!activeTask || !can("lead.update")) return;
    try {
      await crmApi.updateEnquiryComment(
        activeTask.leadId,
        `[${note.type}] ${note.details}`.trim()
      );
      await queryClient.invalidateQueries({ queryKey: ["crm-leads-data"] });
      toast.success("Note saved to lead.");
    } catch {
      toast.error("Could not add note.");
    }
  };

  const handleExport = () => {
    exportCsvRows(
      "crm-tasks.csv",
      ["No", "Task", "Related Lead", "Phone", "Priority", "Due Date", "Status", "Assigned To"],
      filteredRows.map((r) => [
        r.no,
        r.task,
        r.leadName,
        r.leadPhone,
        r.priority,
        `${r.dueRelative} ${r.dueSub}`,
        r.status,
        r.assignedTo,
      ])
    );
  };

  const allSelected =
    filteredRows.length > 0 && filteredRows.every((r) => selectedIds.includes(r.id));

  return (
    <div className="space-y-4 font-jakarta pb-8">
      <CrmPageHeader
        title="Tasks"
        subtitle="Manage Follow-Up Tasks, Calls, And Daily Actions Across Leads."
        onExport={handleExport}
      />

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <CrmStatTile
          icon={<CheckCircle2 size={20} className="text-[#1865F2]" />}
          iconBg="bg-[#EAF1FF]"
          value={stats.total}
          label="Total Tasks"
        />
        <CrmStatTile
          icon={<Hourglass size={20} className="text-[#8B5CF6]" />}
          iconBg="bg-[#F3E8FF]"
          value={stats.pending}
          label="Pending"
        />
        <CrmStatTile
          icon={<Clock size={20} className="text-[#10B981]" />}
          iconBg="bg-[#E6F9F1]"
          value={stats.inProgress}
          label="In Progress"
        />
        <CrmStatTile
          icon={<CheckCircle2 size={20} className="text-[#EF4444]" />}
          iconBg="bg-[#FFE4E6]"
          value={stats.completed}
          label="Completed"
        />
        <CrmStatTile
          icon={<AlertCircle size={20} className="text-[#EC4899]" />}
          iconBg="bg-[#FCE7F3]"
          value={stats.overdue}
          label="Overdue"
        />
      </div>

      {/* Filters & Tasks Table */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[210px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search leads"
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-slate-50/40 text-[12px] text-[#0B132B] placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2]"
            />
          </div>

          <select
            value={propertyFilter}
            onChange={(e) => setPropertyFilter(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 text-[11.5px] font-medium text-[#0B132B] bg-white focus:outline-none"
          >
            <option value="All">Property Type</option>
            {propertyOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 text-[11.5px] font-medium text-[#0B132B] bg-white focus:outline-none"
          >
            <option value="All">Location</option>
            {locationOptions.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 text-[11.5px] font-medium text-[#0B132B] bg-white focus:outline-none"
          >
            <option value="All">Assigned To</option>
            {assigneeOptions.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <select
            value={dueFilter}
            onChange={(e) => setDueFilter(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 text-[11.5px] font-medium text-[#0B132B] bg-white focus:outline-none"
          >
            <option value="All">Due Date</option>
            <option value="today">Today</option>
            <option value="overdue">Overdue</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setPropertyFilter("All");
              setLocationFilter("All");
              setAssigneeFilter("All");
              setDueFilter("All");
            }}
            title="Reset filters"
            className="w-9 h-9 rounded-lg bg-[#EBF2FF] text-[#1865F2] flex items-center justify-center hover:bg-blue-100 transition-colors cursor-pointer"
          >
            <SlidersHorizontal size={15} />
          </button>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-100">
          <table className="w-full text-left border-collapse min-w-[880px]">
            <thead className="bg-[#F4F8FF] text-[11.5px] font-bold text-[#0B132B]">
              <tr>
                <th className="py-3 px-3 w-9">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={() =>
                      setSelectedIds(
                        allSelected ? [] : filteredRows.map((r) => r.id)
                      )
                    }
                    className="w-3.5 h-3.5 rounded accent-[#1865F2] cursor-pointer"
                  />
                </th>
                <th className="py-3 px-2">No.</th>
                <th className="py-3 px-3">Task</th>
                <th className="py-3 px-3">Related Lead</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3">Due Date</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Assigned To</th>
                <th className="py-3 px-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[12px]">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    Loading tasks...
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    No tasks found.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const badge =
                    PRIORITY_BADGE_STYLE[row.priority] || PRIORITY_BADGE_STYLE.Medium;
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(row.id)}
                          onChange={() =>
                            setSelectedIds((prev) =>
                              prev.includes(row.id)
                                ? prev.filter((id) => id !== row.id)
                                : [...prev, row.id]
                            )
                          }
                          className="w-3.5 h-3.5 rounded accent-[#1865F2] cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-2 text-slate-500 font-medium">{row.no}</td>
                      <td className="py-3 px-3 font-medium text-[#0B132B]">{row.task}</td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => onSelectLead?.(row.leadId)}
                          className="flex items-center gap-2.5 text-left cursor-pointer group"
                        >
                          <span className="w-8 h-8 rounded-full bg-slate-100 text-[#0B132B] font-bold text-xs flex items-center justify-center shrink-0">
                            {row.leadInitials}
                          </span>
                          <div>
                            <div className="font-semibold text-[#0B132B] group-hover:text-[#1865F2]">
                              {row.leadName}
                            </div>
                            <div className="text-[10.5px] text-slate-400">
                              {row.leadPhone}
                            </div>
                          </div>
                        </button>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold ${badge.cls}`}
                        >
                          <span>{badge.icon}</span>
                          <span>{row.priority}</span>
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className={`text-[11px] font-semibold ${row.dueColor}`}>
                          <span className="block">{row.dueRelative}</span>
                          <span className="block">{row.dueSub}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => cycleTaskStatus(row)}
                          title="Click to cycle status"
                          className={`px-2.5 py-1 rounded-md text-[10.5px] font-semibold cursor-pointer transition-opacity hover:opacity-80 ${TASK_STATUS_BADGE[row.status]}`}
                        >
                          {row.status}
                        </button>
                      </td>
                      <td className="py-3 px-3 text-[11.5px] text-[#0B132B] whitespace-nowrap">
                        {row.assignedTo}
                      </td>
                      <td className="py-3 px-3 text-center relative">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuId((prev) => (prev === row.id ? null : row.id))
                          }
                          className="w-7 h-7 rounded-full hover:bg-slate-100 text-slate-600 inline-flex items-center justify-center cursor-pointer"
                        >
                          <MoreHorizontal size={15} />
                        </button>

                        {openMenuId === row.id && (
                          <div className="absolute right-6 top-10 z-30 w-44 bg-white rounded-xl shadow-xl border border-slate-100 py-1.5 text-[11.5px] text-left">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onSelectLead?.(row.leadId);
                              }}
                              className="w-full px-3 py-2 hover:bg-[#F4F8FF] flex items-center gap-2 text-[#0B132B] cursor-pointer"
                            >
                              <User size={13} className="text-[#1865F2]" />
                              <span>Customer profile</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setActiveTask(row);
                                setFollowUpModalOpen(true);
                              }}
                              className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-[#0B132B] cursor-pointer"
                            >
                              <CalendarClock size={13} className="text-purple-600" />
                              <span>Schedule Follow-up</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setActiveTask(row);
                                setNoteModalOpen(true);
                              }}
                              className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-[#0B132B] cursor-pointer"
                            >
                              <FilePlus2 size={13} className="text-amber-600" />
                              <span>Add Note</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                void handleCompleteFollowUp(row);
                              }}
                              className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-emerald-700 cursor-pointer"
                            >
                              <CheckCircle2 size={13} />
                              <span>Mark Completed</span>
                            </button>
                            {!isSyntheticTask(row.id) && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    void handleCancelFollowUp(row);
                                  }}
                                  className="w-full px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-amber-700 cursor-pointer"
                                >
                                  <XCircle size={13} />
                                  <span>Cancel Follow-up</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    setPendingDeleteTask(row);
                                  }}
                                  className="w-full px-3 py-2 hover:bg-rose-50 flex items-center gap-2 text-rose-600 cursor-pointer"
                                >
                                  <Trash2 size={13} />
                                  <span>Delete Follow-up</span>
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ScheduleFollowUpModal
        isOpen={followUpModalOpen}
        onClose={() => setFollowUpModalOpen(false)}
        leadName={activeTask?.leadName}
        onSave={handleScheduleFollowUp}
      />

      <AddNoteModal
        isOpen={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        onSave={handleSaveNote}
      />
      <ConfirmDeleteModal
        isOpen={Boolean(pendingDeleteTask)}
        title="Delete Follow-up Task?"
        description={
          pendingDeleteTask
            ? `Are you sure you want to delete the follow-up for "${pendingDeleteTask.leadName}"?`
            : ""
        }
        isDeleting={isDeletingTask}
        onCancel={() => setPendingDeleteTask(null)}
        onConfirm={() => void handleConfirmDeleteFollowUp()}
      />
    </div>
  );
};
