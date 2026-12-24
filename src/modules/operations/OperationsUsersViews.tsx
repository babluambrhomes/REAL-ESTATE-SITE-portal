"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Ban,
  Building2,
  CheckCircle2,
  Clock,
  MoreHorizontal,
  Plus,
  Search,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  extractOperationsList,
  formatShortDate,
  operationsApi,
  type PlatformAdminProperty,
  type PlatformUserRecord,
} from "./operations.api";

interface OperationsUsersViewProps {
  mode: "buyers" | "sellers" | "organisations";
}

export function OperationsUsersView({ mode }: OperationsUsersViewProps) {
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [filterOne, setFilterOne] = useState("ALL");
  const [filterTwo, setFilterTwo] = useState("ALL");
  const [selectedRecord, setSelectedRecord] = useState<PlatformUserRecord | null>(null);
  const [infoModalOpen, setInfoModalOpen] = useState(false);

  const usersQuery = useQuery<PlatformUserRecord[]>({
    queryKey: ["operations", "users", mode],
    queryFn: async () => {
      try {
        const res = await operationsApi.listUsers({ page: 1, limit: 100 });
        return extractOperationsList<PlatformUserRecord>(res);
      } catch {
        return [];
      }
    },
  });

  const propsQuery = useQuery<PlatformAdminProperty[]>({
    queryKey: ["operations", "properties", "counts"],
    queryFn: async () => {
      try {
        const res = await operationsApi.listPropertiesAdmin({ page: 1, limit: 100 });
        return extractOperationsList<PlatformAdminProperty>(res);
      } catch {
        return [];
      }
    },
  });

  const summaryQuery = useQuery({
    queryKey: ["platform", "dashboard", "summary"],
    queryFn: async () => {
      try {
        const res = await operationsApi.getPlatformDashboard();
        return res?.data ?? null;
      } catch {
        return null;
      }
    },
  });

  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);
  const properties = useMemo(() => propsQuery.data ?? [], [propsQuery.data]);
  const summary = summaryQuery.data;

  const listingCountByUser = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of properties) {
      if (p.user?.id) map.set(p.user.id, (map.get(p.user.id) ?? 0) + 1);
      if (p.organization?.id) map.set(p.organization.id, (map.get(p.organization.id) ?? 0) + 1);
    }
    return map;
  }, [properties]);

  const buyers = useMemo(
    () =>
      users.filter(
        (u) => !u.sellerProfile && !(u.memberships?.some((m) => m.scope === "ORGANIZATION"))
      ),
    [users]
  );

  const sellers = useMemo(
    () =>
      users.filter(
        (u) => Boolean(u.sellerProfile) || (u.memberships?.some((m) => m.scope === "ORGANIZATION"))
      ),
    [users]
  );

  const organisations = useMemo(() => {
    const seen = new Map<
      string,
      {
        id: string;
        name: string;
        owner: string;
        ownerRecord: PlatformUserRecord;
        verificationStatus: string;
        listings: number;
      }
    >();
    for (const u of users) {
      for (const m of u.memberships ?? []) {
        if (m.scope !== "ORGANIZATION" || !m.organization?.id) continue;
        if (!seen.has(m.organization.id)) {
          const owner =
            [u.person?.firstName, u.person?.lastName].filter(Boolean).join(" ") ||
            u.email ||
            "Owner";
          seen.set(m.organization.id, {
            id: m.organization.id,
            name: m.organization.name || "Organisation",
            owner,
            ownerRecord: u,
            verificationStatus: m.organization.verificationStatus || "PENDING",
            listings: listingCountByUser.get(m.organization.id) ?? 0,
          });
        }
      }
    }
    return Array.from(seen.values());
  }, [users, listingCountByUser]);

  const filteredBuyers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return buyers.filter((u) => {
      const name = [u.person?.firstName, u.person?.lastName].filter(Boolean).join(" ").toLowerCase();
      const status = (u.status || "ACTIVE").toUpperCase();
      if (activeTab === "active" && status !== "ACTIVE") return false;
      if (activeTab === "suspended" && status !== "SUSPENDED") return false;
      if (filterOne !== "ALL" && (u.person?.city || "").toLowerCase() !== filterOne.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return name.includes(q) || (u.email || "").toLowerCase().includes(q) || (u.phone || "").includes(q);
    });
  }, [buyers, search, activeTab, filterOne]);

  const filteredSellers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sellers.filter((u) => {
      const isOrg = Boolean(u.memberships?.some((m) => m.scope === "ORGANIZATION"));
      if (activeTab === "agents" && isOrg) return false;
      if (activeTab === "builders" && !isOrg) return false;
      if (activeTab === "owners" && (isOrg || u.sellerProfile?.sellerType !== "INDIVIDUAL")) {
        return false;
      }
      const verStatus = (u.sellerProfile?.verificationStatus || "PENDING").toUpperCase();
      const accStatus = (u.status || "ACTIVE").toUpperCase();
      if (filterOne !== "ALL" && verStatus !== filterOne) return false;
      if (filterTwo !== "ALL" && accStatus !== filterTwo) return false;
      if (!q) return true;
      const name = [u.person?.firstName, u.person?.lastName, u.sellerProfile?.name]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return name.includes(q) || (u.email || "").toLowerCase().includes(q);
    });
  }, [sellers, search, activeTab, filterOne, filterTwo]);

  const filteredOrgs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return organisations.filter((o) => {
      const ver = o.verificationStatus.toUpperCase();
      if (activeTab === "verified" && ver !== "VERIFIED") return false;
      if (activeTab === "pending" && ver === "VERIFIED") return false;
      if (!q) return true;
      return o.name.toLowerCase().includes(q) || o.owner.toLowerCase().includes(q);
    });
  }, [organisations, search, activeTab]);

  const headerConfig =
    mode === "buyers"
      ? {
          title: "Buyers",
          subtitle: "Manage registered buyers and their account status.",
          cta: "+ Add Buyers",
          cardTitle: "All Buyers",
        }
      : mode === "sellers"
        ? {
            title: "Sellers",
            subtitle: "Manage seller accounts, types and verification.",
            cta: "+ Add Seller",
            cardTitle: "All sellers",
          }
        : {
            title: "Organisations",
            subtitle: "View seller organisations, team sizes and account ownership.",
            cta: "+ Add organisation",
            cardTitle: "All organisations",
          };

  const kpiCards =
    mode === "buyers"
      ? [
          { label: "Total Buyers", val: buyers.length, icon: Users, bg: "bg-[#EAF1FF] text-[#1865F2]" },
          {
            label: "Active",
            val: buyers.filter((b) => b.status !== "SUSPENDED").length,
            icon: CheckCircle2,
            bg: "bg-purple-50 text-purple-600",
          },
          { label: "New this month", val: buyers.length, icon: Clock, bg: "bg-emerald-50 text-emerald-600" },
          {
            label: "Suspended",
            val: buyers.filter((b) => b.status === "SUSPENDED").length,
            icon: Ban,
            bg: "bg-rose-50 text-rose-500",
          },
        ]
      : mode === "sellers"
        ? [
            { label: "Total Seller", val: sellers.length, icon: Users, bg: "bg-[#EAF1FF] text-[#1865F2]" },
            {
              label: "Verified",
              val: sellers.filter((s) => s.sellerProfile?.verificationStatus === "VERIFIED").length,
              icon: CheckCircle2,
              bg: "bg-purple-50 text-purple-600",
            },
            {
              label: "Pending verification",
              val: summary?.verification.pendingIndividuals ?? sellers.filter((s) => s.sellerProfile?.verificationStatus !== "VERIFIED").length,
              icon: Clock,
              bg: "bg-emerald-50 text-emerald-600",
            },
            {
              label: "Suspended",
              val: sellers.filter((s) => s.status === "SUSPENDED").length,
              icon: Ban,
              bg: "bg-rose-50 text-rose-500",
            },
          ]
        : [
            {
              label: "Registered companies",
              val: summary?.metrics.organizations.total ?? organisations.length,
              icon: Building2,
              bg: "bg-[#EAF1FF] text-[#1865F2]",
            },
            {
              label: "Across organisations",
              val: summary?.metrics.team.activeMembers ?? organisations.length,
              icon: Users,
              bg: "bg-emerald-50 text-emerald-600",
            },
            {
              label: "Verified",
              val: organisations.filter((o) => o.verificationStatus === "VERIFIED").length,
              icon: CheckCircle2,
              bg: "bg-amber-50 text-amber-600",
            },
            {
              label: "Awaiting verification",
              val: summary?.verification.pendingOrganizations ?? organisations.filter((o) => o.verificationStatus !== "VERIFIED").length,
              icon: Clock,
              bg: "bg-purple-50 text-purple-600",
            },
          ];

  return (
    <div className="space-y-5 font-jakarta pb-10">
      {/* Header Banner */}
      <div className="rounded-2xl bg-white border border-slate-100 px-6 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] border-l-[3.5px] border-l-[#1865F2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[19px] font-bold text-[#0B132B]">{headerConfig.title}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{headerConfig.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setInfoModalOpen(true)}
          className="h-9 px-4 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <Plus size={14} />
          <span>{headerConfig.cta.replace(/^\+\s*/, "")}</span>
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((k) => {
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
                <div className="text-[20px] font-extrabold text-[#0B132B] leading-tight">
                  {k.val}
                </div>
                <div className="text-[11px] font-medium text-slate-500">{k.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Table Card */}
      <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
        <h3 className="text-[16px] font-bold text-[#0B132B]">{headerConfig.cardTitle}</h3>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-5 border-b border-slate-100 text-xs font-semibold">
          {(mode === "buyers"
            ? [
                { id: "all", label: "All buyers" },
                { id: "active", label: "Active" },
                { id: "suspended", label: "Suspended" },
              ]
            : mode === "sellers"
              ? [
                  { id: "all", label: "All sellers" },
                  { id: "agents", label: "Agents" },
                  { id: "builders", label: "Builders" },
                  { id: "owners", label: "Individual owners" },
                ]
              : [
                  { id: "all", label: "All" },
                  { id: "verified", label: "Verified" },
                  { id: "pending", label: "Pending" },
                ]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
                activeTab === t.id
                  ? "border-[#1865F2] text-[#1865F2]"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Search + Dropdown Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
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

          <div className="flex flex-wrap items-center gap-2">
            {mode === "sellers" && (
              <>
                <select
                  value={filterOne}
                  onChange={(e) => setFilterOne(e.target.value)}
                  className="h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-600 bg-white"
                >
                  <option value="ALL">Verification</option>
                  <option value="VERIFIED">Verified</option>
                  <option value="PENDING">Pending</option>
                </select>
                <select
                  value={filterTwo}
                  onChange={(e) => setFilterTwo(e.target.value)}
                  className="h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-600 bg-white"
                >
                  <option value="ALL">Account status</option>
                  <option value="ACTIVE">Active</option>
                  <option value="SUSPENDED">Suspended</option>
                </select>
              </>
            )}

            {mode === "buyers" && (
              <select
                value={filterOne}
                onChange={(e) => setFilterOne(e.target.value)}
                className="h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-600 bg-white"
              >
                <option value="ALL">All locations</option>
                {Array.from(new Set(buyers.map((b) => b.person?.city).filter(Boolean))).map((c) => (
                  <option key={c!} value={c!}>
                    {c}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Tables */}
        <div className="overflow-x-auto">
          {mode === "sellers" && (
            <table className="w-full text-left text-xs min-w-[700px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold">
                <tr>
                  <th className="py-3 px-3">Seller</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3">Location</th>
                  <th className="py-3 px-3">Listings</th>
                  <th className="py-3 px-3">Verification</th>
                  <th className="py-3 px-3">Account</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersQuery.isLoading ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">Loading sellers...</td>
                  </tr>
                ) : filteredSellers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">No sellers found.</td>
                  </tr>
                ) : (
                  filteredSellers.map((u) => {
                    const name =
                      u.sellerProfile?.name ||
                      [u.person?.firstName, u.person?.lastName].filter(Boolean).join(" ") ||
                      u.email ||
                      "Seller";
                    const initials = name.slice(0, 2).toUpperCase();
                    const isOrg = Boolean(u.memberships?.some((m) => m.scope === "ORGANIZATION"));
                    const verStatus = u.sellerProfile?.verificationStatus || "PENDING";
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <span className="w-8 h-8 rounded-lg bg-[#EAF1FF] text-[#1865F2] font-bold text-[11px] flex items-center justify-center shrink-0">
                              {initials}
                            </span>
                            <div>
                              <div className="font-bold text-[#0B132B]">{name}</div>
                              <div className="text-[10.5px] text-slate-400">{u.email || u.id.slice(0, 8)}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-600">{isOrg ? "Builder / Org" : "Agent / Owner"}</td>
                        <td className="py-3 px-3 text-slate-600">{u.person?.city || "—"}</td>
                        <td className="py-3 px-3 font-semibold text-[#0B132B]">
                          {listingCountByUser.get(u.id) ?? 0}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold ${
                              verStatus === "VERIFIED"
                                ? "bg-emerald-50 text-emerald-600"
                                : "bg-amber-50 text-amber-600"
                            }`}
                          >
                            {verStatus}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[10.5px] font-semibold">
                            {u.status || "Active"}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedRecord(u)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                            title="Inspect seller"
                          >
                            <MoreHorizontal size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}

          {mode === "buyers" && (
            <table className="w-full text-left text-xs min-w-[680px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold">
                <tr>
                  <th className="py-3 px-3">Buyer</th>
                  <th className="py-3 px-3">Contact</th>
                  <th className="py-3 px-3">Location</th>
                  <th className="py-3 px-3">Joined on</th>
                  <th className="py-3 px-3">Account</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersQuery.isLoading ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">Loading buyers...</td>
                  </tr>
                ) : filteredBuyers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">No buyers found.</td>
                  </tr>
                ) : (
                  filteredBuyers.map((u) => {
                    const name =
                      [u.person?.firstName, u.person?.lastName].filter(Boolean).join(" ") ||
                      u.email ||
                      "Buyer";
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <span className="w-8 h-8 rounded-lg bg-[#EAF1FF] text-[#1865F2] font-bold text-[11px] flex items-center justify-center shrink-0">
                              {name.slice(0, 2).toUpperCase()}
                            </span>
                            <div>
                              <div className="font-bold text-[#0B132B]">{name}</div>
                              <div className="text-[10.5px] text-slate-400">{u.email || "—"}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-600">{u.phone || u.email || "—"}</td>
                        <td className="py-3 px-3 text-slate-600">{u.person?.city || "—"}</td>
                        <td className="py-3 px-3 text-slate-600">{formatShortDate(u.createdAt)}</td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold ${
                              u.status === "SUSPENDED"
                                ? "bg-rose-50 text-rose-600"
                                : "bg-emerald-50 text-emerald-600"
                            }`}
                          >
                            {u.status || "Active"}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedRecord(u)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                            title="Inspect buyer"
                          >
                            <MoreHorizontal size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}

          {mode === "organisations" && (
            <table className="w-full text-left text-xs min-w-[680px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold">
                <tr>
                  <th className="py-3 px-3">Organisation</th>
                  <th className="py-3 px-3">Account owner</th>
                  <th className="py-3 px-3">Team</th>
                  <th className="py-3 px-3">Plan</th>
                  <th className="py-3 px-3">Listings</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersQuery.isLoading ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">Loading organisations...</td>
                  </tr>
                ) : filteredOrgs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">No organisations found.</td>
                  </tr>
                ) : (
                  filteredOrgs.map((org) => (
                    <tr key={org.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-lg bg-[#EAF1FF] text-[#1865F2] font-bold text-[11px] flex items-center justify-center shrink-0">
                            {org.name.slice(0, 2).toUpperCase()}
                          </span>
                          <div>
                            <div className="font-bold text-[#0B132B]">{org.name}</div>
                            <div className="text-[10.5px] text-slate-400">{org.id.slice(0, 10)}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600">{org.owner}</td>
                      <td className="py-3 px-3 text-slate-600">Organisation</td>
                      <td className="py-3 px-3 text-slate-600">Business</td>
                      <td className="py-3 px-3 font-semibold text-[#0B132B]">{org.listings}</td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold ${
                            org.verificationStatus === "VERIFIED"
                              ? "bg-emerald-50 text-emerald-600"
                              : "bg-amber-50 text-amber-600"
                          }`}
                        >
                          • {org.verificationStatus}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedRecord(org.ownerRecord)}
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                          title="Inspect organisation"
                        >
                          <MoreHorizontal size={15} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Inspect User Modal */}
      {selectedRecord && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedRecord(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-5 border border-slate-200 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <UserCheck size={16} className="text-[#1865F2]" />
                <h4 className="text-sm font-bold text-[#0B132B]">Account Details</h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-slate-400">Name</dt>
                <dd className="font-bold text-[#0B132B]">
                  {[selectedRecord.person?.firstName, selectedRecord.person?.lastName]
                    .filter(Boolean)
                    .join(" ") || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Status</dt>
                <dd className="font-bold text-[#1865F2]">{selectedRecord.status || "ACTIVE"}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-400">Email</dt>
                <dd className="font-semibold text-[#0B132B]">{selectedRecord.email || "—"}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Phone</dt>
                <dd className="font-semibold text-[#0B132B]">{selectedRecord.phone || "—"}</dd>
              </div>
              <div>
                <dt className="text-slate-400">City</dt>
                <dd className="font-semibold text-[#0B132B]">{selectedRecord.person?.city || "—"}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {/* Info Modal for + Add action */}
      {infoModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setInfoModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 border border-slate-200 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#0B132B]">{headerConfig.cta}</h4>
              <button
                type="button"
                onClick={() => setInfoModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Users register through the portal onboarding flow or invitations. Refresh or inspect existing accounts directly in the directory above.
            </p>
            <button
              type="button"
              onClick={() => {
                setInfoModalOpen(false);
                void usersQuery.refetch();
                toast.success("Directory synced.");
              }}
              className="w-full h-9 rounded-xl bg-[#1865F2] text-white text-xs font-bold cursor-pointer"
            >
              Sync Latest Records
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
