"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock, RefreshCw, ShieldCheck, Trash2, UserPlus, Users } from "lucide-react";
import toast from "react-hot-toast";
import { Can } from "@/components/auth/Can";
import { apiClient } from "@/lib/axios";
import { usePermissions } from "@/lib/auth/usePermissions";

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

  const enabled = Boolean(isOrganization && organizationId);

  const membersQuery = useQuery<OrgMember[]>({
    queryKey: ["org", organizationId, "members"],
    enabled,
    queryFn: async () => {
      try {
        const res = await apiClient.get(`/organizations/${organizationId}/members`);
        return extractList<OrgMember>(res.data);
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
        const res = await apiClient.get(`/organizations/${organizationId}/roles`);
        return extractList<OrgRole>(res.data);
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
        const res = await apiClient.get(`/organizations/${organizationId}/invitations`);
        return extractList<OrgInvitation>(res.data);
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
      queryClient.invalidateQueries({ queryKey: ["org", organizationId, "members"] }),
      queryClient.invalidateQueries({ queryKey: ["org", organizationId, "roles"] }),
      queryClient.invalidateQueries({ queryKey: ["org", organizationId, "invitations"] }),
    ]);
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
      await apiClient.post(`/organizations/${organizationId}/invitations`, {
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
      await apiClient.delete(`/organizations/${organizationId}/invitations/${invitationId}`);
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
                        <span className="px-2.5 py-1 rounded-md bg-[#EAF2FF] text-[#1865F2] font-semibold text-[11px]">
                          {roleName}
                        </span>
                        {member.status && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold text-[10px]">
                            {member.status}
                          </span>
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
        </div>
      </div>
    </div>
  );
}
