"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  Clock,
  Edit3,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { Can } from "@/components/auth/Can";
import { usePermissions } from "@/lib/auth/usePermissions";
import {
  organizationApi,
  type OrganizationDetail,
} from "@/lib/features/organization/organizationApi";

interface OrgRole {
  id: string;
  name?: string;
  roleName?: string;
}

interface OrgMember {
  id: string;
  email?: string;
  status?: string;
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

interface OrgInvitation {
  id: string;
  email?: string;
  status?: string;
  createdAt?: string;
  role?: OrgRole;
}

function extractList<T>(res: unknown): T[] {
  const obj = res as { data?: T[] | { data?: T[] } };
  if (Array.isArray(obj?.data)) return obj.data;
  if (obj?.data && !Array.isArray(obj.data) && Array.isArray(obj.data.data)) {
    return obj.data.data;
  }
  return [];
}

function extractError(error: unknown, fallback: string): string {
  const apiErr = error as {
    response?: { data?: { message?: string | string[] } };
    message?: string;
  };
  const msg = apiErr?.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(", ");
  return msg || apiErr?.message || fallback;
}

export default function TeamPage() {
  const queryClient = useQueryClient();
  const { can, isOrganization, organizationId } = usePermissions();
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
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDesc, setNewRoleDesc] = useState("");
  const [savingRole, setSavingRole] = useState(false);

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

  const members = membersQuery.data ?? [];
  const roles = rolesQuery.data ?? [];
  const invitations = invitationsQuery.data ?? [];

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

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!organizationId || !newRoleName.trim()) {
      toast.error("Role name is required.");
      return;
    }
    setSavingRole(true);
    try {
      await organizationApi.createRole(organizationId, {
        roleName: newRoleName.trim(),
        description: newRoleDesc.trim() || undefined,
        permissions: ["lead:read", "property:read", "dashboard:read"],
      });
      toast.success("Role created successfully.");
      setNewRoleName("");
      setNewRoleDesc("");
      setRoleModalOpen(false);
      await handleRefreshAll();
    } catch (error) {
      toast.error(extractError(error, "Could not create role."));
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

  return (
    <div className="space-y-6 font-jakarta pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0B132B]">Team</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage organization members, invitations, and roles.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRefreshAll()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw size={13} />
          Refresh
        </button>
      </div>

      {/* Organization Profile Card */}
      {isOrganization && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#EAF2FF] text-[#1865F2] flex items-center justify-center shrink-0">
              <Building2 size={20} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#0B132B] truncate">
                {orgQuery.data?.name || "Organization Workspace"}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                {orgQuery.data?.description ||
                  "Manage your company details, GST/RERA registration, and website."}
              </p>
              <div className="flex flex-wrap gap-3 mt-1.5 text-[11px] text-slate-500">
                {orgQuery.data?.website && <span>Website: {orgQuery.data.website}</span>}
                {orgQuery.data?.gstNumber && <span>GST: {orgQuery.data.gstNumber}</span>}
                {orgQuery.data?.registrationNumber && (
                  <span>Reg: {orgQuery.data.registrationNumber}</span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={openEditOrgModal}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 shrink-0 cursor-pointer"
          >
            <Edit3 size={13} />
            Edit Organization
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#1865F2] flex items-center justify-center">
                <Users size={18} />
              </div>
              <div>
                <p className="text-sm font-bold text-[#0B132B]">Members</p>
                <p className="text-xs text-slate-500">Organization access</p>
              </div>
            </div>
            <span className="text-xl font-black text-[#0B132B]">{members.length}</span>
          </div>
        </div>

        <Can any={["member.update", "role.manage"]}>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#0B132B]">Roles</p>
                  <p className="text-xs text-slate-500">Available workspace roles</p>
                </div>
              </div>
              <span className="text-xl font-black text-[#0B132B]">{roles.length}</span>
            </div>
          </div>
        </Can>

        <Can action="member.invite">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <UserPlus size={18} />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#0B132B]">Invitations</p>
                  <p className="text-xs text-slate-500">Pending &amp; sent invites</p>
                </div>
              </div>
              <span className="text-xl font-black text-[#0B132B]">{invitations.length}</span>
            </div>
          </div>
        </Can>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Invite Form */}
        <Can action="member.invite">
          <form
            onSubmit={handleInvite}
            className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4"
          >
            <div>
              <h2 className="text-lg font-bold text-[#0B132B]">Invite Employee</h2>
              <p className="mt-1 text-xs text-slate-500">
                Send an invitation to join this organization workspace.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Email Address *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="employee@example.com"
                required
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-[#1865F2]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Role *
              </label>
              {roles.length > 0 ? (
                <select
                  value={roleId || roles[0]?.id || ""}
                  onChange={(e) => setRoleId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-[#1865F2] bg-white"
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
                  placeholder="Enter role ID (UUID)"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-[#1865F2]"
                />
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#1865F2] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Sending..." : "Send Invitation"}
            </button>
          </form>
        </Can>

        {/* Members & Pending Invitations */}
        <div className="lg:col-span-7 space-y-5">
          {/* Active Members */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <h3 className="text-base font-bold text-[#0B132B]">
              Team Members ({members.length})
            </h3>

            {membersQuery.isLoading ? (
              <div className="space-y-2">
                <div className="h-12 rounded-xl bg-slate-100 animate-pulse" />
                <div className="h-12 rounded-xl bg-slate-100 animate-pulse" />
              </div>
            ) : members.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50">
                No additional members found yet. Send an invitation to grow your team.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {members.map((member) => {
                  const fullName = [
                    member.user?.person?.firstName,
                    member.user?.person?.lastName,
                  ]
                    .filter(Boolean)
                    .join(" ");
                  const display = fullName || member.user?.email || member.email || "Team Member";
                  const roleName = member.role?.roleName || member.role?.name || "Member";

                  return (
                    <div
                      key={member.id}
                      className="py-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#0B132B] truncate">{display}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {member.user?.email || member.email || member.user?.phone || "—"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {roles.length > 0 && can("member.invite") ? (
                          <select
                            value={member.role?.id || ""}
                            onChange={(e) =>
                              void handleUpdateMemberRole(member.id, e.target.value)
                            }
                            className="rounded-md border border-blue-200 bg-[#EAF2FF] text-[#1865F2] font-semibold text-[11px] px-2 py-1 cursor-pointer"
                          >
                            {roles.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.roleName || r.name || r.id}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="px-2.5 py-1 rounded-md bg-[#EAF2FF] text-[#1865F2] font-semibold text-[11px]">
                            {roleName}
                          </span>
                        )}
                        {member.status && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold text-[10px]">
                            {member.status}
                          </span>
                        )}
                        {can("member.invite") && (
                          <button
                            type="button"
                            onClick={() => void handleRemoveMember(member.id)}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                            title="Remove member"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pending Invitations */}
          <Can action="member.invite">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
              <h3 className="text-base font-bold text-[#0B132B]">
                Invitations ({invitations.length})
              </h3>

              {invitationsQuery.isLoading ? (
                <div className="h-12 rounded-xl bg-slate-100 animate-pulse" />
              ) : invitations.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50">
                  No pending invitations.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {invitations.map((inv) => (
                    <div
                      key={inv.id}
                      className="py-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#0B132B] truncate">{inv.email || "—"}</p>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                          <Clock size={11} />
                          <span>{inv.role?.roleName || inv.role?.name || "Member"}</span>
                          {inv.status && <span>• {inv.status}</span>}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleRevokeInvitation(inv.id)}
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                        title="Cancel invitation"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Can>

          {/* Roles Management */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#0B132B]">
                Organization Roles ({roles.length})
              </h3>
              {can("member.invite") && (
                <button
                  type="button"
                  onClick={() => setRoleModalOpen(true)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#1865F2] hover:bg-blue-700 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  <Plus size={13} />
                  Create Role
                </button>
              )}
            </div>

            {roles.length === 0 ? (
              <p className="text-xs text-slate-500 py-3 text-center rounded-xl border border-dashed border-slate-200">
                No custom roles found.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {roles.map((r) => (
                  <div
                    key={r.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <span className="font-bold text-[#0B132B]">
                      {r.roleName || r.name || r.id}
                    </span>
                    {can("member.invite") && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteRole(r.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                        title="Delete role"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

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

      {/* Create Role Modal */}
      {roleModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#0B132B]">Create Organization Role</h4>
              <button
                type="button"
                onClick={() => setRoleModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCreateRole} className="space-y-3">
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
                  onClick={() => setRoleModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRole}
                  className="px-4 py-2 rounded-xl bg-[#1865F2] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {savingRole ? "Creating..." : "Create Role"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
