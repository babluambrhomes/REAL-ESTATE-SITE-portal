"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  Calendar,
  Check,
  Clock,
  Download,
  Edit3,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { Can } from "@/guards/Can";
import { usePermissions } from "@/helpers/usePermissions";
import {
  organizationApi,
  type OrganizationDetail,
} from "@/modules/organization/organization.api";

export interface OrgRole {
  id: string;
  name?: string;
  roleName?: string;
  description?: string;
  permissions?: string[];
}

export interface OrgMember {
  id: string;
  email?: string;
  status?: string;
  createdAt?: string;
  user?: {
    email?: string | null;
    phone?: string | null;
    person?: {
      firstName?: string;
      lastName?: string;
    };
  };
  role?: OrgRole;
}

export interface OrgInvitation {
  id: string;
  email?: string;
  status?: string;
  createdAt?: string;
  role?: OrgRole;
}

export function extractList<T>(res: unknown): T[] {
  const obj = res as { data?: T[] | { data?: T[] } };
  if (Array.isArray(obj?.data)) return obj.data;
  if (obj?.data && !Array.isArray(obj.data) && Array.isArray(obj.data.data)) {
    return obj.data.data;
  }
  return [];
}

export function extractError(error: unknown, fallback: string): string {
  const apiErr = error as {
    response?: { data?: { message?: string | string[] } };
    message?: string;
  };
  const msg = apiErr?.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(", ");
  return msg || apiErr?.message || fallback;
}


function TeamPageContent() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { can, isOrganization, organizationId, workspace } = usePermissions();
  const scopePrefix = isOrganization ? "/organization" : "/seller";

  const [activeTab, setActiveTab] = useState<"assigned" | "invites" | "permissions">("assigned");
  const [rangeDays, setRangeDays] = useState(30);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [orgModalOpen, setOrgModalOpen] = useState(false);
  const [orgName, setOrgName] = useState("");
  const [orgDesc, setOrgDesc] = useState("");
  const [orgWebsite, setOrgWebsite] = useState("");
  const [orgGst, setOrgGst] = useState("");
  const [orgRegNo, setOrgRegNo] = useState("");
  const [savingOrg, setSavingOrg] = useState(false);

  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<OrgRole | null>(null);
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDesc, setNewRoleDesc] = useState("");
  const [savingRole, setSavingRole] = useState(false);

  const [editingMember, setEditingMember] = useState<OrgMember | null>(null);
  const [editingMemberRoleId, setEditingMemberRoleId] = useState("");

  const enabled = Boolean(isOrganization && organizationId);

  const orgQuery = useQuery<OrganizationDetail | null>({
    queryKey: ["org", organizationId, "detail"],
    enabled,
    queryFn: async () => {
      try {
        const res = await organizationApi.getOrganization(organizationId!);
        const raw = res?.data;
        return (raw?.organization || raw || null) as OrganizationDetail | null;
      } catch {
        return null;
      }
    },
  });

  const membersQuery = useQuery<OrgMember[]>({
    queryKey: ["org", organizationId, "members"],
    enabled,
    queryFn: async () => {
      try {
        const res = await organizationApi.listMembers(organizationId!);
        return extractList<OrgMember>(res);
      } catch {
        return [];
      }
    },
  });

  const rolesQuery = useQuery<OrgRole[]>({
    queryKey: ["org", organizationId, "roles"],
    enabled,
    queryFn: async () => {
      try {
        const res = await organizationApi.listRoles(organizationId!);
        return extractList<OrgRole>(res);
      } catch {
        return [];
      }
    },
  });

  const invitationsQuery = useQuery<OrgInvitation[]>({
    queryKey: ["org", organizationId, "invitations"],
    enabled,
    queryFn: async () => {
      try {
        const res = await organizationApi.listInvitations(organizationId!);
        return extractList<OrgInvitation>(res);
      } catch {
        return [];
      }
    },
  });

  const members = useMemo(() => membersQuery.data ?? [], [membersQuery.data]);
  const roles = useMemo(() => rolesQuery.data ?? [], [rolesQuery.data]);
  const invitations = useMemo(() => invitationsQuery.data ?? [], [invitationsQuery.data]);

  const userLimit = Math.max(3, members.length > 3 ? members.length + 2 : 3);
  const usedPct = Math.min(100, Math.round((members.length / userLimit) * 100));
  const currentUserRole = workspace?.roles?.[0]?.name || "Organization Owner";

  const handleRefreshAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["org", organizationId, "detail"] }),
      queryClient.invalidateQueries({ queryKey: ["org", organizationId, "members"] }),
      queryClient.invalidateQueries({ queryKey: ["org", organizationId, "roles"] }),
      queryClient.invalidateQueries({ queryKey: ["org", organizationId, "invitations"] }),
    ]);
  };

  const openEditOrgModal = () => {
    const org = orgQuery.data;
    setOrgName(org?.name || "");
    setOrgDesc(org?.description || "");
    setOrgWebsite(org?.website || "");
    setOrgGst(org?.gstNumber || "");
    setOrgRegNo(org?.registrationNumber || "");
    setOrgModalOpen(true);
  };

  const handleSaveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!organizationId || !orgName.trim()) {
      toast.error("Organization name is required.");
      return;
    }
    setSavingOrg(true);
    try {
      await organizationApi.updateOrganization(organizationId, {
        name: orgName.trim(),
        description: orgDesc.trim() || undefined,
        website: orgWebsite.trim() || undefined,
        gstNumber: orgGst.trim() || undefined,
        registrationNumber: orgRegNo.trim() || undefined,
      });
      toast.success("Organization profile updated.");
      setOrgModalOpen(false);
      await handleRefreshAll();
    } catch (error) {
      toast.error(extractError(error, "Could not update organization profile."));
    } finally {
      setSavingOrg(false);
    }
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!organizationId || !newRoleName.trim()) {
      toast.error("Role name is required.");
      return;
    }
    setSavingRole(true);
    try {
      if (editingRole) {
        await organizationApi.updateRole(organizationId, editingRole.id, {
          roleName: newRoleName.trim(),
          description: newRoleDesc.trim() || undefined,
        });
        toast.success("Role updated successfully.");
      } else {
        await organizationApi.createRole(organizationId, {
          roleName: newRoleName.trim(),
          description: newRoleDesc.trim() || undefined,
          permissions: ["lead:read", "property:read", "dashboard:read"],
        });
        toast.success("Role created successfully.");
      }
      setNewRoleName("");
      setNewRoleDesc("");
      setEditingRole(null);
      setRoleModalOpen(false);
      await handleRefreshAll();
    } catch (error) {
      toast.error(
        extractError(error, editingRole ? "Could not update role." : "Could not create role.")
      );
    } finally {
      setSavingRole(false);
    }
  };

  const handleDeleteRole = async (targetRoleId: string) => {
    if (!organizationId) return;
    if (!window.confirm("Delete this organization role?")) return;
    try {
      await organizationApi.deleteRole(organizationId, targetRoleId);
      toast.success("Role deleted.");
      await handleRefreshAll();
    } catch (error) {
      toast.error(extractError(error, "Could not delete role."));
    }
  };

  const handleUpdateMemberRole = async (memberId: string, nextRoleId: string) => {
    if (!organizationId || !nextRoleId) return;
    try {
      await organizationApi.updateMember(organizationId, memberId, { roleId: nextRoleId });
      toast.success("Member role updated.");
      setEditingMember(null);
      await handleRefreshAll();
    } catch (error) {
      toast.error(extractError(error, "Could not update member role."));
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!organizationId) return;
    if (!window.confirm("Remove this member from the organization?")) return;
    try {
      await organizationApi.removeMember(organizationId, memberId);
      toast.success("Member removed.");
      await handleRefreshAll();
    } catch (error) {
      toast.error(extractError(error, "Could not remove member."));
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!can("member.invite")) {
      toast.error("You do not have permission to invite members.");
      return;
    }
    if (!isOrganization || !organizationId) {
      toast.error("Team management is available only for organization workspaces.");
      return;
    }

    const chosenRoleId = roleId.trim() || roles[0]?.id || "";
    if (!email.trim() || !chosenRoleId) {
      toast.error("Email and role are required.");
      return;
    }

    setSubmitting(true);
    try {
      await organizationApi.inviteMember(organizationId, {
        email: email.trim(),
        roleId: chosenRoleId,
      });
      toast.success("Invitation sent successfully.");
      setEmail("");
      setRoleId("");
      setInviteModalOpen(false);
      await handleRefreshAll();
    } catch (error) {
      toast.error(extractError(error, "Could not send invitation."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevokeInvitation = async (invitationId: string) => {
    if (!organizationId || !can("member.invite")) return;
    try {
      await organizationApi.cancelInvitation(organizationId, invitationId);
      toast.success("Invitation cancelled.");
      await handleRefreshAll();
    } catch (error) {
      toast.error(extractError(error, "Could not cancel invitation."));
    }
  };

  const handleExportTeam = () => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = members.map((m) => {
      const fullName =
        [m.user?.person?.firstName, m.user?.person?.lastName].filter(Boolean).join(" ") ||
        m.user?.email ||
        m.email ||
        "Team Member";
      const role = m.role?.roleName || m.role?.name || "Member";
      return [fullName, m.user?.email || m.email || "", role, m.status || "Active"].map(esc).join(",");
    });
    const csv = ["Name,Email,Role,Status", ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "team-permissions.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const allSelected =
    members.length > 0 && members.every((m) => selectedIds.includes(m.id));

  return (
    <div className="space-y-4 font-jakarta pb-10">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-100 px-6 py-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-[#0B132B] tracking-tight">
            Team &amp; Permissions
          </h1>
          <p className="text-[12px] text-slate-500 mt-0.5">
            Manage Your Team, Members, Assign Access And Control What They Can Do On Roofin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="relative flex items-center">
            <Calendar size={13} className="absolute left-3 text-slate-500 pointer-events-none" />
            <select
              value={rangeDays}
              onChange={(e) => setRangeDays(Number(e.target.value))}
              className="h-9 pl-8 pr-6 rounded-lg border border-slate-200 bg-white text-[12px] font-medium text-[#0B132B] focus:outline-none cursor-pointer"
            >
              <option value={7}>Last 7 Days</option>
              <option value={30}>Last 30 Days</option>
              <option value={90}>Last 90 Days</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleExportTeam}
            className="h-9 px-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[12px] font-medium text-[#0B132B] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={13} className="text-slate-500" />
            <span>Export</span>
          </button>

          {isOrganization && (
            <button
              type="button"
              onClick={openEditOrgModal}
              className="h-9 px-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[12px] font-semibold text-[#0B132B] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 size={13} className="text-[#1865F2]" />
              <span>Org Info</span>
            </button>
          )}
        </div>
      </div>

      {/* 3 KPI Stat Cards (Figma 1:1) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
            <Users size={22} />
          </div>
          <div>
            <div className="text-[12px] font-semibold text-[#0B132B]">User Limit</div>
            <div className="text-[22px] font-extrabold text-[#0B132B] leading-tight">
              {userLimit}
            </div>
            <div className="text-[11px] text-slate-500">Maximum User You Can Manage</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-2.5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
              <UserCheck size={22} />
            </div>
            <div>
              <div className="text-[12px] font-semibold text-[#0B132B]">Assigned Users</div>
              <div className="text-[22px] font-extrabold text-[#0B132B] leading-tight">
                {members.length} Of {userLimit}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#1865F2] transition-all"
                style={{ width: `${usedPct}%` }}
              />
            </div>
            <span className="text-[11px] font-semibold text-[#0B132B]">{usedPct}% Used</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
            <ShieldCheck size={22} />
          </div>
          <div className="min-w-0">
            <div className="text-[12px] font-semibold text-[#0B132B]">Your Role &amp; Access</div>
            <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-[#EAF1FF] text-[#1865F2] text-[10.5px] font-bold">
              {currentUserRole}
            </span>
            <p className="text-[10.5px] text-slate-500 mt-1 line-clamp-2">
              Manage Leads, Properties And Up To {userLimit} Team Members.
            </p>
          </div>
        </div>
      </div>

      {/* Tab Strip + Add Member Button */}
      <div className="bg-white rounded-2xl border border-slate-100 px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-50 border border-slate-100">
          <button
            type="button"
            onClick={() => setActiveTab("assigned")}
            className={`px-4 h-9 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === "assigned"
                ? "bg-[#1865F2] text-white shadow-xs"
                : "text-[#0B132B] hover:text-[#1865F2]"
            }`}
          >
            <Users size={13} />
            <span>Assigned Users({members.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("invites")}
            className={`px-4 h-9 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === "invites"
                ? "bg-[#1865F2] text-white shadow-xs"
                : "text-[#0B132B] hover:text-[#1865F2]"
            }`}
          >
            <Mail size={13} />
            <span>Invites({invitations.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("permissions")}
            className={`px-4 h-9 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === "permissions"
                ? "bg-[#1865F2] text-white shadow-xs"
                : "text-[#0B132B] hover:text-[#1865F2]"
            }`}
          >
            <Shield size={13} />
            <span>Access &amp; Permissions</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleRefreshAll()}
            className="w-9 h-9 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 flex items-center justify-center cursor-pointer"
            title="Refresh team"
          >
            <RefreshCw size={14} />
          </button>

          <Can action="member.invite">
            <button
              type="button"
              onClick={() => setInviteModalOpen(true)}
              className="h-9 px-4 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-[12px] font-semibold inline-flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
            >
              <Plus size={14} />
              <span>Add Member</span>
            </button>
          </Can>
        </div>
      </div>

      {/* Main Content + Access Limit & Rules Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-9 bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          {activeTab === "assigned" && (
            <>
              <div>
                <h2 className="text-[16px] font-bold text-[#0B132B]">Your Team Members</h2>
                <p className="text-[11px] text-slate-400">
                  People Under Your Hierarchy (Limit {userLimit} Users)
                </p>
              </div>

              {membersQuery.isLoading ? (
                <div className="space-y-2 py-4">
                  <div className="h-12 rounded-xl bg-slate-100 animate-pulse" />
                  <div className="h-12 rounded-xl bg-slate-100 animate-pulse" />
                </div>
              ) : members.length === 0 ? (
                <div className="py-12 text-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                  No team members assigned yet. Click &ldquo;Add Member&rdquo; to send an invite.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-100">
                  <table className="w-full text-left border-collapse min-w-[700px]">
                    <thead className="bg-[#F4F8FF] text-[11.5px] font-bold text-[#0B132B]">
                      <tr>
                        <th className="py-3 px-3 w-9">
                          <input
                            type="checkbox"
                            checked={allSelected}
                            onChange={() =>
                              setSelectedIds(allSelected ? [] : members.map((m) => m.id))
                            }
                            className="w-3.5 h-3.5 rounded accent-[#1865F2] cursor-pointer"
                          />
                        </th>
                        <th className="py-3 px-3">Team Member</th>
                        <th className="py-3 px-3">Role</th>
                        <th className="py-3 px-3">Access</th>
                        <th className="py-3 px-3">Status</th>
                        <th className="py-3 px-3">Added On</th>
                        <th className="py-3 px-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-[12px]">
                      {members.map((member) => {
                        const fullName = [
                          member.user?.person?.firstName,
                          member.user?.person?.lastName,
                        ]
                          .filter(Boolean)
                          .join(" ");
                        const display =
                          fullName || member.user?.email || member.email || "Team Member";
                        const initials = display
                          .split(" ")
                          .filter(Boolean)
                          .slice(0, 2)
                          .map((p) => p[0]?.toUpperCase() ?? "")
                          .join("") || "M";
                        const contact = member.user?.phone || member.user?.email || member.email || "—";
                        const roleName = member.role?.roleName || member.role?.name || "Member";
                        const addedLabel = member.createdAt
                          ? new Date(member.createdAt).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : "Active Member";

                        return (
                          <tr key={member.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-3">
                              <input
                                type="checkbox"
                                checked={selectedIds.includes(member.id)}
                                onChange={() =>
                                  setSelectedIds((prev) =>
                                    prev.includes(member.id)
                                      ? prev.filter((id) => id !== member.id)
                                      : [...prev, member.id]
                                  )
                                }
                                className="w-3.5 h-3.5 rounded accent-[#1865F2] cursor-pointer"
                              />
                            </td>
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-2.5">
                                <span className="w-8 h-8 rounded-full bg-[#B48A78] text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                                  {initials}
                                </span>
                                <div className="min-w-0">
                                  <div className="font-semibold text-[#0B132B] truncate max-w-[140px]">
                                    {display}
                                  </div>
                                  <div className="text-[10.5px] text-slate-400 truncate max-w-[140px]">
                                    {contact}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <span className="px-2.5 py-1 rounded-full bg-[#EAF1FF] text-[#1D4ED8] text-[10.5px] font-semibold whitespace-nowrap">
                                {roleName}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-[11px] text-[#0B132B] font-medium">
                              Lead, Properties, Etc
                            </td>
                            <td className="py-3 px-3">
                              <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10.5px] font-semibold">
                                {member.status || "Active"}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-[11.5px] text-[#0B132B] whitespace-nowrap">
                              {addedLabel}
                            </td>
                            <td className="py-3 px-3">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingMember(member);
                                    setEditingMemberRoleId(member.role?.id || roles[0]?.id || "");
                                  }}
                                  className="w-7 h-7 rounded-lg border border-slate-200 hover:border-[#1865F2] text-slate-600 hover:text-[#1865F2] flex items-center justify-center cursor-pointer"
                                  title="Edit Role"
                                >
                                  <Pencil size={12} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setActiveTab("permissions")}
                                  className="w-7 h-7 rounded-lg border border-slate-200 hover:border-[#1865F2] text-slate-700 hover:text-[#1865F2] flex items-center justify-center cursor-pointer"
                                  title="View Role Permissions"
                                >
                                  <Shield size={12} />
                                </button>
                                {can("member.invite") && (
                                  <button
                                    type="button"
                                    onClick={() => void handleRemoveMember(member.id)}
                                    className="w-7 h-7 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-500 flex items-center justify-center cursor-pointer"
                                    title="Remove Member"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="text-[11px] text-slate-400">
                Showing {members.length > 0 ? 1 : 0}–{members.length} Of {members.length} Users
              </div>
            </>
          )}

          {activeTab === "invites" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[16px] font-bold text-[#0B132B]">
                    Pending Invitations ({invitations.length})
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Track invitations sent to join your organization workspace.
                  </p>
                </div>
              </div>

              {invitations.length === 0 ? (
                <div className="py-12 text-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                  No pending invitations.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                  {invitations.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-3.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#0B132B] truncate">{inv.email || "—"}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <Clock size={11} />
                          <span>{inv.role?.roleName || inv.role?.name || "Member"}</span>
                          {inv.status && <span>• {inv.status}</span>}
                        </div>
                      </div>
                      {can("member.invite") && (
                        <button
                          type="button"
                          onClick={() => void handleRevokeInvitation(inv.id)}
                          className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-[11px] font-semibold cursor-pointer"
                        >
                          Cancel Invite
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "permissions" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[16px] font-bold text-[#0B132B]">
                    Organization Roles & Permissions ({roles.length})
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Define role-based access control for properties, CRM, and reports.
                  </p>
                </div>

                {can("member.invite") && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingRole(null);
                      setNewRoleName("");
                      setNewRoleDesc("");
                      setRoleModalOpen(true);
                    }}
                    className="h-8 px-3.5 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus size={13} />
                    <span>Create Role</span>
                  </button>
                )}
              </div>

              {isOrganization && orgQuery.data && (
                <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-[#E4EDFF] flex items-center gap-3 text-xs">
                  <Building2 size={18} className="text-[#1865F2] shrink-0" />
                  <div className="min-w-0">
                    <span className="font-bold text-[#0B132B]">{orgQuery.data.name}</span>
                    {orgQuery.data.gstNumber && (
                      <span className="text-slate-500 ml-2">• GST: {orgQuery.data.gstNumber}</span>
                    )}
                  </div>
                </div>
              )}

              {roles.length === 0 ? (
                <div className="py-10 text-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                  No custom roles found.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                  {roles.map((r) => (
                    <div
                      key={r.id}
                      className="p-3.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-bold text-[#0B132B]">
                          {r.roleName || r.name || r.id}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {r.permissions?.length
                            ? `${r.permissions.length} permission keys`
                            : "Workspace role"}
                        </div>
                      </div>
                      {can("member.invite") && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRole(r);
                              setNewRoleName(r.roleName || r.name || "");
                              setNewRoleDesc(r.description || "");
                              setRoleModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                            title="Edit role"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteRole(r.id)}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                            title="Delete role"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Card: Access Limit & Rules */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <div className="px-3 py-2.5 rounded-xl bg-[#F4F8FF] text-[12.5px] font-bold text-[#0B132B] flex items-center gap-2">
            <Users size={15} className="text-[#1865F2]" />
            <span>Access Limit & Rules</span>
          </div>

          <ul className="space-y-3.5 text-[11.5px] font-medium text-[#0B132B]">
            {[
              `You Can Add Up To ${userLimit} Team Members.`,
              "Assign Or Edit Their Access Anytime.",
              "Revoke Access When No Longer Needed.",
              "You Can Only Manage Users Under Your Hierarchy.",
            ].map((rule) => (
              <li key={rule} className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0 mt-0.5">
                  <Check size={11} strokeWidth={3} />
                </span>
                <span className="leading-snug">{rule}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Bottom Banner: Need A Larger Team? */}
      <div className="rounded-2xl bg-[#F4F8FF] border border-[#E4EDFF] px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <span className="w-10 h-10 rounded-xl bg-[#DCEAFE] text-[#1865F2] flex items-center justify-center shrink-0">
            <Users size={18} />
          </span>
          <div>
            <h3 className="text-[13.5px] font-bold text-[#0B132B]">Need A Larger Team ?</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Upgrade Your Plan Or Request Higher Access From Your Admin To Add More Team Member.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => router.push(`${scopePrefix}/help-support`)}
            className="h-9 px-4 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-[12px] font-semibold text-[#0B132B] cursor-pointer"
          >
            Request Access
          </button>
          <button
            type="button"
            onClick={() => router.push(`${scopePrefix}/upgrade-plane`)}
            className="h-9 px-4 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-[12px] font-semibold cursor-pointer"
          >
            Upgrade Plan
          </button>
        </div>
      </div>

      {/* Add / Invite Member Modal */}
      {inviteModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold text-[#0B132B]">Add Team Member</h4>
              <button
                type="button"
                onClick={() => setInviteModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleInvite} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="member@company.com"
                  required
                  className="w-full h-10 rounded-xl border border-slate-200 px-3 text-xs focus:outline-none focus:border-[#1865F2]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Role *</label>
                {roles.length > 0 ? (
                  <select
                    value={roleId || roles[0]?.id || ""}
                    onChange={(e) => setRoleId(e.target.value)}
                    className="w-full h-10 rounded-xl border border-slate-200 px-3 text-xs bg-white focus:outline-none focus:border-[#1865F2]"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.roleName || r.name || r.id}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={roleId}
                    onChange={(e) => setRoleId(e.target.value)}
                    placeholder="Role ID"
                    className="w-full h-10 rounded-xl border border-slate-200 px-3 text-xs"
                  />
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setInviteModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {submitting ? "Sending..." : "Send Invitation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Member Role Modal */}
      {editingMember && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#0B132B]">Update Member Role</h4>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="space-y-3">
              <select
                value={editingMemberRoleId}
                onChange={(e) => setEditingMemberRoleId(e.target.value)}
                className="w-full h-10 rounded-xl border border-slate-200 px-3 text-xs bg-white"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.roleName || r.name || r.id}
                  </option>
                ))}
              </select>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleUpdateMemberRole(editingMember.id, editingMemberRoleId)}
                  className="px-4 py-2 rounded-xl bg-[#1865F2] text-white text-xs font-semibold cursor-pointer"
                >
                  Save Role
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Organization Modal */}
      {orgModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#0B132B]">Edit Organization Profile</h4>
              <button
                type="button"
                onClick={() => setOrgModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveOrg} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Organization Name *
                </label>
                <input
                  type="text"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  required
                  className="w-full h-10 rounded-xl border border-slate-200 px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={orgDesc}
                  onChange={(e) => setOrgDesc(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Website</label>
                  <input
                    type="text"
                    value={orgWebsite}
                    onChange={(e) => setOrgWebsite(e.target.value)}
                    placeholder="https://..."
                    className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">GST Number</label>
                  <input
                    type="text"
                    value={orgGst}
                    onChange={(e) => setOrgGst(e.target.value)}
                    className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Reg Number</label>
                  <input
                    type="text"
                    value={orgRegNo}
                    onChange={(e) => setOrgRegNo(e.target.value)}
                    className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setOrgModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingOrg}
                  className="px-4 py-2 rounded-xl bg-[#1865F2] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {savingOrg ? "Saving..." : "Save Organization"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create / Edit Role Modal */}
      {roleModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#0B132B]">
                {editingRole ? "Edit Organization Role" : "Create Organization Role"}
              </h4>
              <button
                type="button"
                onClick={() => {
                  setRoleModalOpen(false);
                  setEditingRole(null);
                }}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveRole} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Role Name *
                </label>
                <input
                  type="text"
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  placeholder="e.g. Sales Manager"
                  required
                  className="w-full h-10 rounded-xl border border-slate-200 px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  placeholder="Role responsibilities..."
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setRoleModalOpen(false);
                    setEditingRole(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRole}
                  className="px-4 py-2 rounded-xl bg-[#1865F2] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {savingRole
                    ? editingRole
                      ? "Updating..."
                      : "Creating..."
                    : editingRole
                      ? "Update Role"
                      : "Create Role"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TeamPage() {
  const params = useParams<{ scope?: string }>();
  if (params?.scope !== "organization") {
    return null;
  }
  return <TeamPageContent />;
}
