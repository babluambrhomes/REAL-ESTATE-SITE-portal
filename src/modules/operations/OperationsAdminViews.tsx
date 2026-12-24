"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Headphones,
  LogOut,
  Megaphone,
  Plus,
  Search,
  Settings,
  Shield,
  Trash2,
  Users,
  Video,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { getApiErrorMessage } from "@/helpers";
import { logoutPortalSession } from "@/modules/auth/auth.mutations";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  extractOperationsList,
  formatShortDate,
  operationsApi,
  PLATFORM_PERMISSION_KEYS,
  type PlatformAdminProperty,
  type PlatformBlogPostItem,
  type PlatformInvitationItem,
  type PlatformMemberItem,
  type PlatformSupportTicketItem,
} from "./operations.api";

interface OperationsAdminViewProps {
  section: "blogs" | "posts-videos" | "banners-ads" | "admins" | "roles" | "support" | "settings";
}

export function OperationsAdminView({ section }: OperationsAdminViewProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const { user, accessToken } = useAppSelector((s) => s.auth);

  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [invitePhone, setInvitePhone] = useState("");
  const [invitePerms, setInvitePerms] = useState<string[]>([
    "dashboard:read",
    "user:read",
    "property:read",
  ]);

  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [editedPermissions, setEditedPermissions] = useState<string[] | null>(null);

  const [blogModalOpen, setBlogModalOpen] = useState(false);
  const [blogTitle, setBlogTitle] = useState("");
  const [blogCategory, setBlogCategory] = useState("Market Trends");
  const [blogContent, setBlogContent] = useState("");

  const membersQuery = useQuery<PlatformMemberItem[]>({
    queryKey: ["operations", "team", "members"],
    enabled: section === "admins" || section === "roles",
    queryFn: async () => {
      try {
        const res = await operationsApi.listPlatformMembers({ page: 1, limit: 50 });
        return extractOperationsList<PlatformMemberItem>(res);
      } catch {
        return [];
      }
    },
  });

  const invitationsQuery = useQuery<PlatformInvitationItem[]>({
    queryKey: ["operations", "team", "invitations"],
    enabled: section === "admins",
    queryFn: async () => {
      try {
        const res = await operationsApi.listPlatformInvitations();
        return extractOperationsList<PlatformInvitationItem>(res);
      } catch {
        return [];
      }
    },
  });

  const blogsQuery = useQuery<PlatformBlogPostItem[]>({
    queryKey: ["operations", "content", "blogs"],
    enabled: section === "blogs",
    queryFn: async () => {
      try {
        const res = await operationsApi.listPlatformBlogs({ page: 1, limit: 50 });
        return extractOperationsList<PlatformBlogPostItem>(res);
      } catch {
        return [];
      }
    },
  });

  const propsMediaQuery = useQuery<PlatformAdminProperty[]>({
    queryKey: ["operations", "content", "media"],
    enabled: section === "posts-videos",
    queryFn: async () => {
      try {
        const res = await operationsApi.listPropertiesAdmin({ page: 1, limit: 50 });
        return extractOperationsList<PlatformAdminProperty>(res);
      } catch {
        return [];
      }
    },
  });

  const ticketsQuery = useQuery<PlatformSupportTicketItem[]>({
    queryKey: ["operations", "support", "tickets"],
    enabled: section === "support",
    queryFn: async () => {
      try {
        const res = await operationsApi.listPlatformTickets({ page: 1, limit: 50 });
        return extractOperationsList<PlatformSupportTicketItem>(res);
      } catch {
        return [];
      }
    },
  });

  const invalidateTeam = () => queryClient.invalidateQueries({ queryKey: ["operations", "team"] });
  const invalidateBlogs = () =>
    queryClient.invalidateQueries({ queryKey: ["operations", "content", "blogs"] });

  const inviteMutation = useMutation({
    mutationFn: () =>
      operationsApi.invitePlatformEmployee({
        email: inviteEmail.trim(),
        ...(invitePhone.trim() ? { phone: invitePhone.trim() } : {}),
        permissions: invitePerms.length > 0 ? invitePerms : ["dashboard:read"],
      }),
    onSuccess: () => {
      toast.success("Platform admin invitation sent.");
      setInviteOpen(false);
      setInviteEmail("");
      setInvitePhone("");
      void invalidateTeam();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Could not send invitation."));
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ memberId, status }: { memberId: string; status: "ACTIVE" | "SUSPENDED" }) =>
      operationsApi.updatePlatformMemberStatus(memberId, status),
    onSuccess: () => {
      toast.success("Admin status updated.");
      void invalidateTeam();
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not update status.")),
  });

  const removeMemberMutation = useMutation({
    mutationFn: (memberId: string) => operationsApi.removePlatformMember(memberId),
    onSuccess: () => {
      toast.success("Admin member removed.");
      void invalidateTeam();
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not remove admin.")),
  });

  const savePermissionsMutation = useMutation({
    mutationFn: ({ memberId, perms }: { memberId: string; perms: string[] }) =>
      operationsApi.updateEmployeePermissions(memberId, perms),
    onSuccess: () => {
      toast.success("Permissions updated successfully.");
      setEditedPermissions(null);
      void invalidateTeam();
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not update permissions.")),
  });

  const createBlogMutation = useMutation({
    mutationFn: () =>
      operationsApi.createPlatformBlog({
        title: blogTitle.trim(),
        content: blogContent.trim(),
        metaKeywords: blogCategory.trim(),
        status: "PUBLISHED",
      }),
    onSuccess: () => {
      toast.success("Platform blog published!");
      setBlogModalOpen(false);
      setBlogTitle("");
      setBlogContent("");
      void invalidateBlogs();
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not create blog post.")),
  });

  const deleteBlogMutation = useMutation({
    mutationFn: (id: string) => operationsApi.deletePlatformBlog(id),
    onSuccess: () => {
      toast.success("Blog post removed.");
      void invalidateBlogs();
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not delete blog post.")),
  });

  const members = useMemo(() => membersQuery.data ?? [], [membersQuery.data]);
  const invitations = invitationsQuery.data ?? [];
  const blogs = blogsQuery.data ?? [];
  const propMedia = propsMediaQuery.data ?? [];
  const tickets = ticketsQuery.data ?? [];

  if (section === "admins") {
    const filteredMembers = members.filter((m) => {
      if (activeTab === "active" && m.status !== "ACTIVE") return false;
      if (activeTab === "suspended" && m.status !== "SUSPENDED") return false;
      if (!search.trim()) return true;
      const name = [m.user?.person?.firstName, m.user?.person?.lastName, m.user?.email]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return name.includes(search.toLowerCase());
    });

    return (
      <div className="space-y-5 font-jakarta pb-10">
        <div className="rounded-2xl bg-white border border-slate-100 px-6 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] border-l-[3.5px] border-l-[#1865F2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-[19px] font-bold text-[#0B132B]">All Admins</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Create and manage internal administrator accounts and assigned access.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="h-9 px-4 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <Plus size={14} />
            <span>Invite Admin</span>
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Admins", val: members.length, icon: Users, bg: "bg-[#EAF1FF] text-[#1865F2]" },
            { label: "Active Admins", val: members.filter((m) => m.status === "ACTIVE").length, icon: CheckCircle2, bg: "bg-purple-50 text-purple-600" },
            { label: "Pending Invitations", val: invitations.length, icon: Clock, bg: "bg-emerald-50 text-emerald-600" },
            { label: "Suspended", val: members.filter((m) => m.status === "SUSPENDED").length, icon: Ban, bg: "bg-rose-50 text-rose-500" },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div
                key={k.label}
                className="rounded-2xl bg-white border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center gap-3.5"
              >
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${k.bg}`}>
                  <Icon size={18} />
                </span>
                <div>
                  <div className="text-[20px] font-extrabold text-[#0B132B] leading-tight">{k.val}</div>
                  <div className="text-[11px] font-medium text-slate-500">{k.label}</div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <h3 className="text-[16px] font-bold text-[#0B132B]">Admin directory</h3>
          <div className="flex flex-wrap items-center gap-5 border-b border-slate-100 text-xs font-semibold">
            {[
              { id: "all", label: "All Admins" },
              { id: "active", label: "Active" },
              { id: "invited", label: `Invited (${invitations.length})` },
              { id: "suspended", label: "Suspended" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
                  activeTab === t.id ? "border-[#1865F2] text-[#1865F2]" : "border-transparent text-slate-500"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search records..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs outline-none focus:border-[#1865F2]"
            />
          </div>

          {activeTab === "invited" ? (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
              {invitations.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">No pending invitations.</p>
              ) : (
                invitations.map((inv) => (
                  <div key={inv.id} className="p-3.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-[#0B132B]">{inv.email}</div>
                      <div className="text-[11px] text-slate-400">
                        {inv.permissions?.length ?? 0} permission(s) • {inv.status}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => operationsApi.cancelPlatformInvitation(inv.id).then(() => invalidateTeam())}
                      className="px-3 py-1 rounded-lg border border-rose-200 text-rose-600 text-[11px] font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[660px]">
                <thead className="bg-slate-50 text-slate-500 font-semibold">
                  <tr>
                    <th className="py-3 px-3">Admin</th>
                    <th className="py-3 px-3">Role</th>
                    <th className="py-3 px-3">Email/Phone No</th>
                    <th className="py-3 px-3">Joined</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMembers.map((m) => {
                    const name =
                      [m.user?.person?.firstName, m.user?.person?.lastName].filter(Boolean).join(" ") ||
                      m.user?.email ||
                      "Platform Staff";
                    return (
                      <tr key={m.id}>
                        <td className="py-3 px-3 font-bold text-[#0B132B]">{name}</td>
                        <td className="py-3 px-3 text-slate-600">{m.role?.name || "Operations Admin"}</td>
                        <td className="py-3 px-3 text-slate-600">
                          <div>{m.user?.email || "—"}</div>
                          <div className="text-[10.5px] text-slate-400">{m.user?.phone || ""}</div>
                        </td>
                        <td className="py-3 px-3 text-slate-500">{formatShortDate(m.createdAt)}</td>
                        <td className="py-3 px-3">
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[10.5px] font-semibold">
                            {m.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right space-x-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              statusMutation.mutate({
                                memberId: m.id,
                                status: m.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE",
                              })
                            }
                            className="px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-600 cursor-pointer"
                          >
                            {m.status === "ACTIVE" ? "Suspend" : "Activate"}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeMemberMutation.mutate(m.id)}
                            className="px-2.5 py-1 rounded-lg border border-rose-200 text-[11px] font-semibold text-rose-600 cursor-pointer"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {inviteOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 border border-slate-200 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[#0B132B]">Invite Platform Admin</h4>
                <button type="button" onClick={() => setInviteOpen(false)} className="text-slate-400 cursor-pointer">
                  <X size={16} />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  inviteMutation.mutate();
                }}
                className="space-y-3 text-xs"
              >
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="Admin Email *"
                  required
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
                <input
                  type="text"
                  value={invitePhone}
                  onChange={(e) => setInvitePhone(e.target.value)}
                  placeholder="Phone (Optional)"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
                <div className="max-h-40 overflow-y-auto border border-slate-100 rounded-lg p-2.5 space-y-1.5">
                  {PLATFORM_PERMISSION_KEYS.map((perm) => (
                    <label key={perm.key} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={invitePerms.includes(perm.key)}
                        onChange={(e) =>
                          setInvitePerms((prev) =>
                            e.target.checked
                              ? [...prev, perm.key]
                              : prev.filter((k) => k !== perm.key)
                          )
                        }
                      />
                      <span className="font-medium text-slate-700">{perm.label}</span>
                    </label>
                  ))}
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setInviteOpen(false)}
                    className="h-9 px-4 rounded-lg border border-slate-200 font-semibold text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={inviteMutation.isPending}
                    className="h-9 px-5 rounded-lg bg-[#1865F2] text-white font-bold cursor-pointer"
                  >
                    Send Invite
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (section === "roles") {
    const activeMember = members.find((m) => m.id === selectedMemberId) ?? members[0] ?? null;
    const currentPerms = editedPermissions ?? activeMember?.permissions ?? [];

    return (
      <div className="space-y-5 font-jakarta pb-10">
        <div className="rounded-2xl bg-white border border-slate-100 px-6 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] border-l-[3.5px] border-l-[#1865F2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-[19px] font-bold text-[#0B132B]">Roles &amp; permissions</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Control which areas each administrator can access.
            </p>
          </div>
          {activeMember && editedPermissions && (
            <button
              type="button"
              disabled={savePermissionsMutation.isPending}
              onClick={() =>
                savePermissionsMutation.mutate({
                  memberId: activeMember.id,
                  perms: editedPermissions,
                })
              }
              className="h-9 px-4 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
            >
              Save Permissions
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
            <h3 className="text-[16px] font-bold text-[#0B132B]">Admin Members</h3>
            {members.length === 0 ? (
              <p className="text-xs text-slate-400">No admin members found.</p>
            ) : (
              <div className="space-y-2">
                {members.map((m) => {
                  const isSel = activeMember?.id === m.id;
                  const name =
                    [m.user?.person?.firstName, m.user?.person?.lastName].filter(Boolean).join(" ") ||
                    m.user?.email ||
                    "Operations Admin";
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setSelectedMemberId(m.id);
                        setEditedPermissions(null);
                      }}
                      className={`w-full text-left p-3 rounded-xl transition-colors cursor-pointer ${
                        isSel ? "bg-[#EAF1FF] text-[#1865F2]" : "hover:bg-slate-50 text-[#0B132B]"
                      }`}
                    >
                      <div className="text-xs font-bold">{name}</div>
                      <div className="text-[11px] text-slate-500">
                        {m.permissions?.length ?? 0} Permission(s)
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-8 rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
            <h3 className="text-[16px] font-bold text-[#0B132B]">Permission Matrix</h3>
            <div className="rounded-xl overflow-hidden border border-slate-100">
              <div className="bg-[#EAF1FF]/70 px-4 py-2.5 grid grid-cols-12 text-xs font-bold text-[#0B132B]">
                <span className="col-span-8">Permission</span>
                <span className="col-span-4 text-right">Operations</span>
              </div>
              <div className="divide-y divide-slate-100">
                {PLATFORM_PERMISSION_KEYS.map((perm) => {
                  const checked = currentPerms.includes(perm.key);
                  return (
                    <div
                      key={perm.key}
                      className="px-4 py-2.5 grid grid-cols-12 items-center text-xs"
                    >
                      <span className="col-span-8 font-medium text-[#0B132B]">
                        {perm.label}
                        <span className="text-[10px] text-slate-400 ml-2">({perm.group})</span>
                      </span>
                      <div className="col-span-4 text-right">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...new Set([...currentPerms, perm.key])]
                              : currentPerms.filter((k) => k !== perm.key);
                            setEditedPermissions(next);
                          }}
                          className="w-4 h-4 accent-[#1865F2] cursor-pointer"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (section === "blogs") {
    const filteredBlogs = blogs.filter((b) => {
      const st = (b.status || "PUBLISHED").toUpperCase();
      if (activeTab === "published" && st !== "PUBLISHED") return false;
      if (activeTab === "drafts" && st !== "DRAFT") return false;
      if (!search.trim()) return true;
      return b.title.toLowerCase().includes(search.toLowerCase());
    });

    return (
      <div className="space-y-5 font-jakarta pb-10">
        <div className="rounded-2xl bg-white border border-slate-100 px-6 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] border-l-[3.5px] border-l-[#1865F2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-[19px] font-bold text-[#0B132B]">Blogs</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Create, review and manage articles published on roofin.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBlogModalOpen(true)}
            className="h-9 px-4 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <Plus size={14} />
            <span>Create Blog</span>
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total blogs", val: blogs.length, icon: FileText, bg: "bg-[#EAF1FF] text-[#1865F2]" },
            { label: "Published", val: blogs.filter((b) => b.status === "PUBLISHED").length, icon: CheckCircle2, bg: "bg-emerald-50 text-emerald-600" },
            { label: "In review", val: 0, icon: Clock, bg: "bg-amber-50 text-amber-600" },
            { label: "Drafts", val: blogs.filter((b) => b.status === "DRAFT").length, icon: BookOpen, bg: "bg-purple-50 text-purple-600" },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div
                key={k.label}
                className="rounded-2xl bg-white border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center gap-3.5"
              >
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${k.bg}`}>
                  <Icon size={18} />
                </span>
                <div>
                  <div className="text-[20px] font-extrabold text-[#0B132B] leading-tight">{k.val}</div>
                  <div className="text-[11px] font-medium text-slate-500">{k.label}</div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <h3 className="text-[16px] font-bold text-[#0B132B]">Blog articles</h3>
          <div className="flex items-center gap-5 border-b border-slate-100 text-xs font-semibold">
            {[
              { id: "all", label: "All blogs" },
              { id: "published", label: "Published" },
              { id: "drafts", label: "Drafts" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`pb-2.5 border-b-2 cursor-pointer ${
                  activeTab === t.id ? "border-[#1865F2] text-[#1865F2]" : "border-transparent text-slate-500"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[660px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold">
                <tr>
                  <th className="py-3 px-3">Article</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Updated</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBlogs.map((b) => (
                  <tr key={b.id}>
                    <td className="py-3 px-3 font-bold text-[#0B132B]">{b.title}</td>
                    <td className="py-3 px-3 text-slate-600">{b.metaKeywords || "Editorial"}</td>
                    <td className="py-3 px-3 text-slate-600">{formatShortDate(b.updatedAt || b.createdAt)}</td>
                    <td className="py-3 px-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[10.5px] font-semibold">
                        • {b.status || "Published"}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => deleteBlogMutation.mutate(b.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {blogModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 border border-slate-200 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[#0B132B]">Create Platform Blog</h4>
                <button type="button" onClick={() => setBlogModalOpen(false)} className="text-slate-400 cursor-pointer">
                  <X size={16} />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createBlogMutation.mutate();
                }}
                className="space-y-3 text-xs"
              >
                <input
                  type="text"
                  value={blogTitle}
                  onChange={(e) => setBlogTitle(e.target.value)}
                  placeholder="Article Title *"
                  required
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
                <input
                  type="text"
                  value={blogCategory}
                  onChange={(e) => setBlogCategory(e.target.value)}
                  placeholder="Category / Tags"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
                <textarea
                  rows={5}
                  value={blogContent}
                  onChange={(e) => setBlogContent(e.target.value)}
                  placeholder="Article content *"
                  required
                  className="w-full p-3 rounded-lg border border-slate-200"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setBlogModalOpen(false)}
                    className="h-9 px-4 rounded-lg border border-slate-200 font-semibold text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createBlogMutation.isPending}
                    className="h-9 px-5 rounded-lg bg-[#1865F2] text-white font-bold cursor-pointer"
                  >
                    Publish Blog
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (section === "posts-videos") {
    return (
      <div className="space-y-5 font-jakarta pb-10">
        <div className="rounded-2xl bg-white border border-slate-100 px-6 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] border-l-[3.5px] border-l-[#1865F2]">
          <h2 className="text-[19px] font-bold text-[#0B132B]">Posts &amp; Videos</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Moderate seller posts, property videos and public content.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total content", val: propMedia.length, icon: FileText, bg: "bg-[#EAF1FF] text-[#1865F2]" },
            { label: "Video tours", val: 0, icon: Video, bg: "bg-emerald-50 text-emerald-600" },
            { label: "Published", val: propMedia.filter((p) => p.listingStatus === "PUBLISHED").length, icon: CheckCircle2, bg: "bg-amber-50 text-amber-600" },
            { label: "In review", val: propMedia.filter((p) => p.verificationStatus === "PENDING").length, icon: Clock, bg: "bg-purple-50 text-purple-600" },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div
                key={k.label}
                className="rounded-2xl bg-white border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center gap-3.5"
              >
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${k.bg}`}>
                  <Icon size={18} />
                </span>
                <div>
                  <div className="text-[20px] font-extrabold text-[#0B132B] leading-tight">{k.val}</div>
                  <div className="text-[11px] font-medium text-slate-500">{k.label}</div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <h3 className="text-[16px] font-bold text-[#0B132B]">All content</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold">
                <tr>
                  <th className="py-3 px-3">Content</th>
                  <th className="py-3 px-3">Published by</th>
                  <th className="py-3 px-3">Views</th>
                  <th className="py-3 px-3">Created</th>
                  <th className="py-3 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {propMedia.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-3 font-bold text-[#0B132B]">{p.title}</td>
                    <td className="py-3 px-3 text-slate-600">{p.organization?.name || p.user?.email || "Seller"}</td>
                    <td className="py-3 px-3 text-slate-600">{p.viewsCount ?? 0}</td>
                    <td className="py-3 px-3 text-slate-600">{formatShortDate(p.createdAt)}</td>
                    <td className="py-3 px-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[10.5px] font-semibold">
                        • {p.listingStatus || "Published"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (section === "banners-ads") {
    const sampleCampaigns = [
      { id: "AD-104", name: "Find your dream home", placement: "Homepage hero", type: "Banner", schedule: "Active", impressions: "—", status: "Live" },
      { id: "AD-105", name: "Explore new launches", placement: "Search results", type: "Advertisement", schedule: "Active", impressions: "—", status: "Live" },
      { id: "AD-106", name: "Premium seller plans", placement: "Seller portal", type: "Banner", schedule: "Active", impressions: "—", status: "Live" },
    ];
    return (
      <div className="space-y-5 font-jakarta pb-10">
        <div className="rounded-2xl bg-white border border-slate-100 px-6 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] border-l-[3.5px] border-l-[#1865F2] flex items-center justify-between">
          <div>
            <h2 className="text-[19px] font-bold text-[#0B132B]">Banners &amp; Ads</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage website placements, campaigns and publication schedules.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-blue-50 text-[#1865F2] text-xs font-semibold">
            {sampleCampaigns.length} Placements
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Active placements", val: "3", icon: Megaphone, bg: "bg-[#EAF1FF] text-[#1865F2]" },
            { label: "Live campaigns", val: "3", icon: CheckCircle2, bg: "bg-emerald-50 text-emerald-600" },
            { label: "Scheduled", val: "0", icon: Clock, bg: "bg-amber-50 text-amber-600" },
            { label: "Impressions", val: "Live", icon: Eye, bg: "bg-purple-50 text-purple-600" },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div
                key={k.label}
                className="rounded-2xl bg-white border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center gap-3.5"
              >
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${k.bg}`}>
                  <Icon size={18} />
                </span>
                <div>
                  <div className="text-[20px] font-extrabold text-[#0B132B] leading-tight">{k.val}</div>
                  <div className="text-[11px] font-medium text-slate-500">{k.label}</div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <h3 className="text-[16px] font-bold text-[#0B132B]">Campaigns</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold">
                <tr>
                  <th className="py-3 px-3">Campaign</th>
                  <th className="py-3 px-3">Placement</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sampleCampaigns.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 px-3 font-bold text-[#0B132B]">{c.name}</td>
                    <td className="py-3 px-3 text-slate-600">{c.placement}</td>
                    <td className="py-3 px-3 text-slate-600">{c.type}</td>
                    <td className="py-3 px-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[10.5px] font-semibold">
                        • {c.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (section === "support") {
    return (
      <div className="space-y-5 font-jakarta pb-10">
        <div className="rounded-2xl bg-white border border-slate-100 px-6 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] border-l-[3.5px] border-l-[#1865F2]">
          <h2 className="text-[19px] font-bold text-[#0B132B]">Help &amp; Support Queue</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track seller &amp; buyer support tickets raised across Roofin.
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          {tickets.length === 0 ? (
            <div className="py-10 text-center space-y-2 text-xs text-slate-400">
              <Headphones size={28} className="mx-auto text-slate-300" />
              <p>No support tickets queued right now.</p>
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold">
                <tr>
                  <th className="py-3 px-3">Subject</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tickets.map((t) => (
                  <tr key={t.id}>
                    <td className="py-3 px-3 font-bold text-[#0B132B]">{t.subject || t.id}</td>
                    <td className="py-3 px-3 text-slate-600">{t.category || "General"}</td>
                    <td className="py-3 px-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1865F2] text-[10.5px] font-semibold">
                        {t.status || "OPEN"}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-500">{formatShortDate(t.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 font-jakarta pb-10">
      <div className="rounded-2xl bg-white border border-slate-100 px-6 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] border-l-[3.5px] border-l-[#1865F2]">
        <h2 className="text-[19px] font-bold text-[#0B132B]">Platform Settings &amp; Security</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Super Admin workspace account &amp; session security controls.
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-slate-100 p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center">
              <Shield size={18} />
            </span>
            <div>
              <div className="text-sm font-bold text-[#0B132B]">
                {[user?.person?.firstName, user?.person?.lastName].filter(Boolean).join(" ") ||
                  user?.email ||
                  "Super Admin"}
              </div>
              <div className="text-xs text-slate-500">{user?.email || "Platform Scope"}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              logoutPortalSession(dispatch, accessToken);
              router.push("/login");
            }}
            className="h-9 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut size={14} />
            <span>Sign Out</span>
          </button>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
          <Settings size={14} />
          <span>Active workspace: Platform Operations</span>
        </div>
      </div>
    </div>
  );
}
