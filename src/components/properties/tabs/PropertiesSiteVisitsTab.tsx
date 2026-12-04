"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CalendarCheck, Phone, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import { Can } from "@/components/auth/Can";
import { usePermissions } from "@/lib/auth/usePermissions";
import { crmApi, type ApiSiteVisit } from "@/lib/features/crm/crmApi";
import { formatApiErrorMessage } from "../helpers";
import type { SiteVisitItem } from "../types";

function mapSiteVisit(sv: ApiSiteVisit): SiteVisitItem {
  const dateLabel = sv.visitDate
    ? new Date(sv.visitDate).toLocaleDateString("en-IN", { month: "short", day: "numeric" })
    : "Scheduled";
  return {
    id: sv.id,
    buyer: sv.name || "Client",
    phone: sv.phone || "",
    property: sv.property?.title || "Property Visit",
    dateTime: `${dateLabel}, ${sv.startTime || "11:00 AM"}`,
    status:
      sv.status === "CONFIRMED"
        ? "Confirmed"
        : sv.status === "COMPLETED"
          ? "Completed"
          : sv.status === "CANCELLED"
            ? "Cancelled"
            : "Pending",
  };
}

export function PropertiesSiteVisitsTab() {
  const { can } = usePermissions();
  const queryClient = useQueryClient();
  const canReadVisits = can("siteVisit.read");

  const visitsQuery = useQuery<SiteVisitItem[], Error>({
    queryKey: ["properties", "site-visits"],
    enabled: canReadVisits,
    queryFn: async () => {
      const res = await crmApi.getSellerSiteVisits({ limit: 25 });
      const rows = res?.data?.data ?? [];
      return Array.isArray(rows) ? rows.map(mapSiteVisit) : [];
    },
  });

  const confirmVisitMutation = useMutation({
    mutationFn: (id: string) => crmApi.updateSiteVisitStatus(id, "CONFIRMED"),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["properties", "site-visits"] });
      toast.success("Site visit confirmed!");
    },
    onError: (err) => {
      toast.error(formatApiErrorMessage(err, "Could not confirm site visit."));
    },
  });

  const siteVisits = visitsQuery.data ?? [];

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-[20px] font-bold text-[#0B132B]">
            Scheduled Physical Site Visits ({siteVisits.length})
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Upcoming client property visits and tour confirmations
          </p>
        </div>
      </div>

      {visitsQuery.isError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/80 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-rose-800">
            <AlertCircle size={16} className="text-rose-600 shrink-0" />
            <span>{formatApiErrorMessage(visitsQuery.error, "Could not load site visits.")}</span>
          </div>
          <button
            type="button"
            onClick={() => visitsQuery.refetch()}
            className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw size={12} />
            Retry
          </button>
        </div>
      )}

      {visitsQuery.isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((row) => (
            <div key={row} className="h-20 rounded-xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : siteVisits.length === 0 ? (
        <div className="py-12 px-4 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 space-y-2">
          <CalendarCheck size={30} className="mx-auto text-slate-400" />
          <p className="text-sm font-bold text-slate-700">No site visits scheduled yet</p>
          <p className="text-xs text-slate-400">
            Confirmed and requested property tours will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {siteVisits.map((sv) => (
            <div
              key={sv.id}
              className="rounded-xl border border-slate-200/80 bg-white p-4 hover:shadow-xs transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-[#EAF2FF] text-[#1865F2] flex items-center justify-center shrink-0">
                  <CalendarCheck size={18} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-[15px] font-bold text-[#0B132B]">{sv.buyer}</h4>
                    {sv.phone && (
                      <span className="text-xs text-slate-400 font-normal">({sv.phone})</span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold ${
                        sv.status === "Confirmed" || sv.status === "Completed"
                          ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                          : sv.status === "Cancelled"
                            ? "bg-rose-50 text-rose-600 border border-rose-200"
                            : "bg-amber-50 text-amber-600 border border-amber-200"
                      }`}
                    >
                      {sv.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Visiting: <strong className="text-slate-800">{sv.property}</strong> | Time:{" "}
                    <strong className="text-[#1865F2]">{sv.dateTime}</strong>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {sv.status === "Pending" && (
                  <Can action="siteVisit.update">
                    <button
                      type="button"
                      disabled={confirmVisitMutation.isPending}
                      onClick={() => confirmVisitMutation.mutate(sv.id)}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50"
                    >
                      Confirm Visit
                    </button>
                  </Can>
                )}
                {sv.phone && (
                  <a
                    href={`tel:${sv.phone}`}
                    className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:text-[#1865F2] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Phone size={13} className="text-[#1865F2]" />
                    <span>Call Buyer</span>
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
