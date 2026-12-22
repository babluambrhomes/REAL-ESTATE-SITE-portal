"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  UserPlus,
  Target,
  TrendingUp,
  Search,
  Calendar,
  Download,
  Eye,
  MapPin,
  Phone,
  Mail,
  ArrowRight,
} from "lucide-react";
import { usePermissions } from "@/helpers/usePermissions";
import {
  AudiencePageHeader,
  exportAudienceCsv,
  type AudienceDataset,
  type AudienceFollowerRow,
} from "./audience.helpers";

interface AudienceFollowersTabProps {
  dataset: AudienceDataset;
  rangeDays: number;
  onRangeChange: (days: number) => void;
}

export function AudienceFollowersTab({
  dataset,
  rangeDays,
  onRangeChange,
}: AudienceFollowersTabProps) {
  const router = useRouter();
  const { userScope } = usePermissions();
  const scopePrefix = userScope === "ORGANIZATION" ? "/organization" : "/seller";

  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [inspectedFollower, setInspectedFollower] = useState<AudienceFollowerRow | null>(null);
  const [referenceNow] = useState(() => Date.now());

  const pageSize = 8;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = dataset.followersList.filter(
      (f) =>
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.location.toLowerCase().includes(q) ||
        f.interestedIn.toLowerCase().includes(q)
    );
    return [...list].sort((a, b) => {
      const ta = new Date(a.rawCreatedAt || 0).getTime();
      const tb = new Date(b.rawCreatedAt || 0).getTime();
      return sortOrder === "newest" ? tb - ta : ta - tb;
    });
  }, [dataset.followersList, search, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const activeFollower = inspectedFollower ?? pagedRows[0] ?? null;

  const newFollowersCount = useMemo(() => {
    const weekAgo = referenceNow - 7 * 86400000;
    return dataset.followersList.filter((f) => {
      if (!f.rawCreatedAt) return false;
      return new Date(f.rawCreatedAt).getTime() >= weekAgo;
    }).length;
  }, [dataset.followersList, referenceNow]);

  const handleExport = () => {
    exportAudienceCsv(
      "audience-followers.csv",
      ["Follower", "Phone", "Email", "Location", "Follow Date", "Interest"],
      filtered.map((f) => [
        f.name,
        f.phone || "—",
        f.email || "—",
        f.location,
        f.followDate,
        f.interestedIn,
      ])
    );
  };

  const allOnPageSelected =
    pagedRows.length > 0 && pagedRows.every((r) => selectedIds.includes(r.id));

  return (
    <div className="space-y-4 font-jakarta pb-8">
      <AudiencePageHeader
        title="Followers"
        subtitle="People Who Follow Your Roofin Profile And Get Your Latest Updates."
        rangeDays={rangeDays}
        onRangeChange={onRangeChange}
        onExport={handleExport}
      />

      {/* 4 Alternating Pastel KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-[#F4F8FF] border border-[#E4EDFF] p-4 flex items-center gap-3.5">
          <span className="w-11 h-11 rounded-xl bg-[#1865F2] text-white flex items-center justify-center shrink-0">
            <Users size={19} />
          </span>
          <div>
            <div className="text-[11px] font-medium text-slate-600">Total Followers</div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[20px] font-extrabold text-[#0B132B]">
                {dataset.totalFollowers.toLocaleString("en-IN")}
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-bold">
                Total
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F0FDF4] border border-[#DCFCE7] p-4 flex items-center gap-3.5">
          <span className="w-11 h-11 rounded-xl bg-[#16A34A] text-white flex items-center justify-center shrink-0">
            <UserPlus size={19} />
          </span>
          <div>
            <div className="text-[11px] font-medium text-slate-600">New Followers</div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[20px] font-extrabold text-[#0B132B]">
                {newFollowersCount}
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-bold">
                7d
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F4F8FF] border border-[#E4EDFF] p-4 flex items-center gap-3.5">
          <span className="w-11 h-11 rounded-xl bg-[#1865F2] text-white flex items-center justify-center shrink-0">
            <Target size={19} />
          </span>
          <div>
            <div className="text-[11px] font-medium text-slate-600">Engagement Rate</div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[20px] font-extrabold text-[#0B132B]">
                {dataset.engagementRate}
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-bold">
                Rate
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F0FDF4] border border-[#DCFCE7] p-4 flex items-center gap-3.5">
          <span className="w-11 h-11 rounded-xl bg-[#16A34A] text-white flex items-center justify-center shrink-0">
            <TrendingUp size={19} />
          </span>
          <div>
            <div className="text-[11px] font-medium text-slate-600">Returning Ratio</div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[20px] font-extrabold text-[#0B132B]">
                {dataset.totalFollowers > 0
                  ? `${Math.round((dataset.returningVisitors / dataset.totalFollowers) * 100)}%`
                  : "0%"}
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-bold">
                Repeat
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2-Column Split: Followers Table + Follower Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: All Followers Table */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <h2 className="text-[14px] font-bold text-[#0B132B]">
              All Followers ({filtered.length})
            </h2>

            <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
              <div className="relative min-w-[180px] flex-1 max-w-[240px]">
                <Search
                  size={13}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search followers by name, location..."
                  className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-slate-200 text-[11px] text-[#0B132B] placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2]"
                />
              </div>

              <div className="relative flex items-center">
                <Calendar
                  size={12}
                  className="absolute left-2.5 text-slate-400 pointer-events-none"
                />
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as "newest" | "oldest")}
                  className="h-8 pl-7 pr-3 rounded-lg border border-slate-200 text-[11px] font-medium text-[#0B132B] bg-white focus:outline-none cursor-pointer"
                >
                  <option value="newest">Joined</option>
                  <option value="oldest">Oldest</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleExport}
                className="h-8 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-medium text-[#0B132B] inline-flex items-center gap-1 cursor-pointer"
              >
                <Download size={12} className="text-slate-500" />
                <span>Export</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-100">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#F4F8FF] text-[11.5px] font-bold text-[#0B132B]">
                <tr>
                  <th className="py-2.5 px-3 w-8">
                    <input
                      type="checkbox"
                      checked={allOnPageSelected}
                      onChange={() =>
                        setSelectedIds(
                          allOnPageSelected ? [] : pagedRows.map((r) => r.id)
                        )
                      }
                      className="w-3.5 h-3.5 rounded accent-[#1865F2] cursor-pointer"
                    />
                  </th>
                  <th className="py-2.5 px-3">Follower</th>
                  <th className="py-2.5 px-3">Follow Date</th>
                  <th className="py-2.5 px-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[12px]">
                {pagedRows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-slate-400">
                      No followers match your filter.
                    </td>
                  </tr>
                ) : (
                  pagedRows.map((row) => {
                    const isActive = activeFollower?.id === row.id;
                    return (
                      <tr
                        key={row.id}
                        onClick={() => setInspectedFollower(row)}
                        className={`cursor-pointer transition-colors ${
                          isActive ? "bg-[#F4F8FF]" : "hover:bg-slate-50/70"
                        }`}
                      >
                        <td
                          className="py-3 px-3"
                          onClick={(e) => e.stopPropagation()}
                        >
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
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <span className="w-8 h-8 rounded-full bg-[#B48A78] text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                              {row.initials}
                            </span>
                            <span className="font-semibold text-[#0B132B]">{row.name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-[11.5px] text-slate-600">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar size={12} className="text-slate-400" />
                            <span>{row.followDate}</span>
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setInspectedFollower(row);
                            }}
                            className="text-slate-600 hover:text-[#1865F2] cursor-pointer"
                            title="Inspect follower"
                          >
                            <Eye size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
            <span>
              Showing {pagedRows.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
              {(safePage - 1) * pageSize + pagedRows.length} of {filtered.length} followers
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="w-7 h-7 rounded-md border border-slate-200 flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                &lt;
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={`w-7 h-7 rounded-md text-[11px] font-semibold cursor-pointer ${
                    p === safePage
                      ? "bg-[#1865F2] text-white"
                      : "border border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {p}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="w-7 h-7 rounded-md border border-slate-200 flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                &gt;
              </button>
            </div>
          </div>
        </div>

        {/* Right: Framed Follower Detail Preview Card */}
        <div className="lg:col-span-5 bg-white rounded-2xl border-2 border-[#38BDF8]/60 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col justify-between space-y-5">
          {!activeFollower ? (
            <div className="my-auto text-center text-xs text-slate-400 py-16">
              Select a follower on the left to inspect profile &amp; enquiry context.
            </div>
          ) : (
            <>
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <span className="w-12 h-12 rounded-full bg-[#B48A78] text-white font-bold text-base flex items-center justify-center shrink-0">
                      {activeFollower.initials}
                    </span>
                    <div>
                      <h3 className="text-[15px] font-bold text-[#0B132B]">
                        {activeFollower.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <MapPin size={11} className="text-[#1865F2]" />
                        <span>{activeFollower.location}</span>
                      </p>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10.5px] font-bold">
                    {activeFollower.status}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11.5px]">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase block">
                      Phone
                    </span>
                    <span className="font-semibold text-[#0B132B] flex items-center gap-1.5">
                      <Phone size={12} className="text-[#1865F2]" />
                      {activeFollower.phone || "—"}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase block">
                      Email
                    </span>
                    <span className="font-semibold text-[#0B132B] flex items-center gap-1.5 truncate">
                      <Mail size={12} className="text-[#1865F2] shrink-0" />
                      <span className="truncate">{activeFollower.email || "—"}</span>
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-[#E4EDFF] space-y-1.5">
                  <span className="text-[10.5px] font-bold text-[#1865F2] uppercase block">
                    Property Interest
                  </span>
                  <div className="text-[12.5px] font-bold text-[#0B132B]">
                    {activeFollower.interestedIn}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Joined {activeFollower.followDate} • Source: {activeFollower.source}
                  </p>
                </div>

                {activeFollower.notes && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                    <span className="text-[10.5px] font-bold text-slate-500 uppercase block">
                      Latest Enquiry Note
                    </span>
                    <p className="text-[11.5px] text-slate-700 leading-relaxed">
                      {activeFollower.notes}
                    </p>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => router.push(`${scopePrefix}/crm/${activeFollower.id}`)}
                className="w-full h-10 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-[12px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <span>Open Buyer Lead Profile</span>
                <ArrowRight size={14} />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
