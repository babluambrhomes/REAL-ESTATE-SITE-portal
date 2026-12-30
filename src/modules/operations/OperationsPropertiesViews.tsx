"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  MoreHorizontal,
  Plus,
  Search,
  X,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { getApiErrorMessage } from "@/helpers";
import { formatPriceInr, resolvePropertyImageUrl } from "@/modules/property/property.helpers";
import {
  extractOperationsList,
  formatShortDate,
  operationsApi,
  type PlatformAdminProperty,
} from "./operations.api";

interface OperationsPropertiesViewProps {
  mode: "all" | "approvals";
}

export function OperationsPropertiesView({ mode }: OperationsPropertiesViewProps) {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [activeTab, setActiveTab] = useState(mode === "approvals" ? "pending" : "all");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [reviewTarget, setReviewTarget] = useState<PlatformAdminProperty | null>(null);

  const propsQuery = useQuery<PlatformAdminProperty[]>({
    queryKey: ["operations", "properties", "admin"],
    queryFn: async () => {
      try {
        const res = await operationsApi.listPropertiesAdmin({ page: 1, limit: 100 });
        return extractOperationsList<PlatformAdminProperty>(res);
      } catch {
        return [];
      }
    },
  });

  const invalidateProps = () =>
    queryClient.invalidateQueries({ queryKey: ["operations", "properties"] });

  const verifyMutation = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: "VERIFIED" | "REJECTED";
    }) => {
      await operationsApi.verifyProperty(id, status);
      if (status === "VERIFIED") {
        await operationsApi.setPropertyListingStatus(id, "PUBLISHED").catch(() => null);
      }
    },
    onSuccess: (_, vars) => {
      toast.success(
        vars.status === "VERIFIED"
          ? "Property verified and published!"
          : "Property verification rejected."
      );
      setReviewTarget(null);
      void invalidateProps();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Could not update property verification."));
    },
  });

  const listingStatusMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: "PUBLISHED" | "PAUSED" | "REJECTED";
    }) => operationsApi.setPropertyListingStatus(id, status),
    onSuccess: () => {
      toast.success("Listing status updated.");
      setReviewTarget(null);
      void invalidateProps();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Could not update listing status."));
    },
  });

  const properties = useMemo(() => propsQuery.data ?? [], [propsQuery.data]);

  const filteredProperties = useMemo(() => {
    const q = search.trim().toLowerCase();
    return properties.filter((p) => {
      const lStatus = (p.listingStatus || "").toUpperCase();
      const vStatus = (p.verificationStatus || "").toUpperCase();

      if (mode === "all") {
        if (activeTab === "published" && lStatus !== "PUBLISHED") return false;
        if (activeTab === "pending" && vStatus !== "PENDING") return false;
        if (activeTab === "reported" && lStatus !== "REJECTED") return false;
        if (activeTab === "drafts" && lStatus !== "DRAFT") return false;
      } else {
        if (activeTab === "pending" && vStatus !== "PENDING") return false;
        if (activeTab === "approved" && vStatus !== "VERIFIED") return false;
        if (activeTab === "rejected" && vStatus !== "REJECTED") return false;
      }

      if (typeFilter !== "ALL") {
        const pt = (p.listingType || p.propertyType || "").toUpperCase();
        if (typeFilter === "COMMERCIAL" && !pt.includes("COMMERCIAL")) return false;
        if (typeFilter === "PLOT" && !pt.includes("PLOT") && !pt.includes("LAND")) return false;
        if (typeFilter === "RESIDENTIAL" && (pt.includes("COMMERCIAL") || pt.includes("PLOT"))) return false;
      }

      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        (p.city || "").toLowerCase().includes(q) ||
        (p.listingCode || p.propertyCode || "").toLowerCase().includes(q)
      );
    });
  }, [properties, mode, activeTab, typeFilter, search]);

  const totalCount = properties.length;
  const publishedCount = properties.filter((p) => p.listingStatus === "PUBLISHED").length;
  const pendingCount = properties.filter((p) => p.verificationStatus === "PENDING").length;
  const approvedCount = properties.filter((p) => p.verificationStatus === "VERIFIED").length;
  const rejectedCount = properties.filter(
    (p) => p.verificationStatus === "REJECTED" || p.listingStatus === "REJECTED"
  ).length;

  const handleExportCsv = () => {
    const rows = filteredProperties.map((p) =>
      `"${p.title.replace(/"/g, '""')}","${p.listingType || p.propertyType || ""}","${p.verificationStatus || ""}","${p.listingStatus || ""}"`
    );
    const blob = new Blob([["Title,Type,Verification,Status", ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = mode === "approvals" ? "property-approvals.csv" : "all-properties.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 font-jakarta pb-10">
      {/* Banner */}
      <div className="rounded-2xl bg-white border border-slate-100 px-6 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] border-l-[3.5px] border-l-[#1865F2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[19px] font-bold text-[#0B132B]">
            {mode === "approvals" ? "Approvals" : "All Properties"}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {mode === "approvals"
              ? "Review and approve new listings, projects and seller verification requests."
              : "Manage property listings across the roofin market place."}
          </p>
        </div>

        {mode === "all" && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="h-9 px-4 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <Plus size={14} />
            <span>Export Properties</span>
          </button>
        )}
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {(mode === "all"
          ? [
              { label: "Total Properties", val: totalCount, icon: Building2, bg: "bg-[#EAF1FF] text-[#1865F2]" },
              { label: "Published", val: publishedCount, icon: CheckCircle2, bg: "bg-purple-50 text-purple-600" },
              { label: "Pending review", val: pendingCount, icon: Clock, bg: "bg-emerald-50 text-emerald-600" },
              { label: "Rejected / Reported", val: rejectedCount, icon: AlertTriangle, bg: "bg-rose-50 text-rose-500" },
            ]
          : [
              { label: "Pending review", val: pendingCount, icon: Clock, bg: "bg-[#EAF1FF] text-[#1865F2]" },
              { label: "Approved listings", val: approvedCount, icon: CheckCircle2, bg: "bg-purple-50 text-purple-600" },
              { label: "Rejected", val: rejectedCount, icon: XCircle, bg: "bg-emerald-50 text-emerald-600" },
              { label: "Avg. review SLA", val: "5.10 min", icon: Building2, bg: "bg-rose-50 text-rose-500" },
            ]
        ).map((k) => {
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
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-[16px] font-bold text-[#0B132B]">
            {mode === "approvals" ? "Approval Requested" : "Property listing"}
          </h3>
          {mode === "approvals" && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="h-8 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download size={12} />
              <span>Export</span>
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-5 border-b border-slate-100 text-xs font-semibold">
          {(mode === "all"
            ? [
                { id: "all", label: "All Properties" },
                { id: "published", label: "Published" },
                { id: "pending", label: "Pending" },
                { id: "reported", label: "Reported" },
                { id: "drafts", label: "Drafts" },
              ]
            : [
                { id: "pending", label: "Pending" },
                { id: "approved", label: "Approved" },
                { id: "rejected", label: "Rejected" },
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

        {/* Filter Row */}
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

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-600 bg-white"
          >
            <option value="ALL">Property Type</option>
            <option value="RESIDENTIAL">Residential</option>
            <option value="COMMERCIAL">Commercial</option>
            <option value="PLOT">Plot / Land</option>
          </select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[760px]">
            <thead className="bg-slate-50 text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-3">{mode === "approvals" ? "Requested" : "Property"}</th>
                <th className="py-3 px-3">{mode === "approvals" ? "Submitted By" : "Seller"}</th>
                <th className="py-3 px-3">Type</th>
                {mode === "approvals" && <th className="py-3 px-3">Submitted</th>}
                {mode === "approvals" && <th className="py-3 px-3">Priority</th>}
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {propsQuery.isLoading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">Loading properties...</td>
                </tr>
              ) : filteredProperties.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">No listings match the current filter.</td>
                </tr>
              ) : (
                filteredProperties.map((prop) => {
                  const firstVar = prop.variants?.[0];
                  const firstConfig = prop.configurations?.[0];
                  const cfgBedrooms =
                    firstVar?.bedrooms ??
                    firstConfig?.apartmentDetails?.bedrooms ??
                    firstConfig?.villaDetails?.bedrooms ??
                    firstConfig?.houseDetails?.bedrooms;
                  const thumbUrl = resolvePropertyImageUrl(
                    prop.featuredImage || firstVar?.images?.[0]?.url
                  );
                  const priceNum = Number(
                    prop.minPrice ??
                      firstVar?.price ??
                      firstConfig?.saleDetails?.price ??
                      firstConfig?.rentDetails?.monthlyRent ??
                      firstConfig?.leaseDetails?.leaseAmount ??
                      0
                  );
                  const sellerName =
                    prop.organization?.name ||
                    [prop.user?.person?.firstName, prop.user?.person?.lastName]
                      .filter(Boolean)
                      .join(" ") ||
                    prop.user?.email ||
                    "Seller";
                  const statusLabel = prop.listingStatus || prop.verificationStatus || "PENDING";
                  const statusBadgeClass =
                    statusLabel === "PUBLISHED" || statusLabel === "VERIFIED"
                      ? "bg-emerald-50 text-emerald-600"
                      : statusLabel === "REJECTED"
                        ? "bg-rose-50 text-rose-600"
                        : statusLabel === "DRAFT"
                          ? "bg-slate-100 text-slate-600"
                          : "bg-blue-50 text-[#1865F2]";

                  return (
                    <tr key={prop.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3">
                          <div className="relative w-14 h-10 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                            <Image
                              src={thumbUrl}
                              alt={prop.title}
                              fill
                              sizes="56px"
                              unoptimized
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-[#0B132B] truncate max-w-[200px]">
                              {prop.title}
                            </div>
                            <div className="text-[10.5px] text-slate-500">
                              {cfgBedrooms ? `${cfgBedrooms} BHK • ` : ""}
                              {prop.listingType || prop.propertyType || "Property"}
                            </div>
                            {priceNum > 0 && (
                              <div className="text-[10.5px] font-bold text-[#0B132B]">
                                {formatPriceInr(priceNum)}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-700">{sellerName}</td>
                      <td className="py-3 px-3 text-slate-600">{prop.listingType || prop.propertyType || "Residential"}</td>
                      {mode === "approvals" && (
                        <td className="py-3 px-3 text-slate-600">{formatShortDate(prop.createdAt)}</td>
                      )}
                      {mode === "approvals" && (
                        <td className="py-3 px-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                              prop.verificationStatus === "PENDING"
                                ? "bg-rose-50 text-rose-500"
                                : "bg-amber-50 text-amber-600"
                            }`}
                          >
                            {prop.verificationStatus === "PENDING" ? "High" : "Medium"}
                          </span>
                        </td>
                      )}
                      <td className="py-3 px-3">
                        {mode === "approvals" ? (
                          <button
                            type="button"
                            onClick={() => setReviewTarget(prop)}
                            className="px-3 py-1 rounded-lg border border-slate-200 hover:border-[#1865F2] text-[#0B132B] font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span>Review</span>
                            <ArrowRight size={11} />
                          </button>
                        ) : (
                          <span className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold ${statusBadgeClass}`}>
                            {statusLabel}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setReviewTarget(prop)}
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                          title="Moderate listing"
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
        </div>
      </div>

      {/* Moderate / Review Modal */}
      {reviewTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setReviewTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-5 border border-slate-200 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-sm font-bold text-[#0B132B]">Moderate Property Listing</h4>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="space-y-1 text-xs">
              <div className="font-bold text-[#0B132B] text-sm">{reviewTarget.title}</div>
              <div className="text-slate-500">
                {reviewTarget.listingType || reviewTarget.propertyType} • {reviewTarget.city || "India"}
              </div>
              <div className="text-slate-500">
                Verification: <strong>{reviewTarget.verificationStatus || "PENDING"}</strong> • Listing:{" "}
                <strong>{reviewTarget.listingStatus || "DRAFT"}</strong>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                disabled={verifyMutation.isPending}
                onClick={() => verifyMutation.mutate({ id: reviewTarget.id, status: "VERIFIED" })}
                className="h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                Approve &amp; Publish
              </button>
              <button
                type="button"
                disabled={verifyMutation.isPending}
                onClick={() => verifyMutation.mutate({ id: reviewTarget.id, status: "REJECTED" })}
                className="h-9 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                Reject Verification
              </button>
              <button
                type="button"
                disabled={listingStatusMutation.isPending}
                onClick={() =>
                  listingStatusMutation.mutate({ id: reviewTarget.id, status: "PAUSED" })
                }
                className="h-9 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                Pause Listing
              </button>
              <button
                type="button"
                disabled={listingStatusMutation.isPending}
                onClick={() =>
                  listingStatusMutation.mutate({ id: reviewTarget.id, status: "PUBLISHED" })
                }
                className="h-9 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                Set Published
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
