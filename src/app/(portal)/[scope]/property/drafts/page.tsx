"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Clock, Eye, FileText, PlusCircle, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { ConfirmDeleteModal } from "@/components/ui/ConfirmDeleteModal";
import { Can } from "@/guards/Can";
import { getScopedPortalPath } from "@/helpers/accessControl";
import { usePermissions } from "@/helpers/usePermissions";
import type { PortalPropertyRecord, PropertyDraft } from "@/types";
import {
  PROPERTY_DRAFT_EVENT,
  PROPERTY_DRAFTS_STORAGE_KEY,
  deletePropertyDraft,
  getSavedPropertyDrafts,
} from "@/modules/property/property.helpers";
import { useMyProperties, usePropertyMutations } from "@/modules/property/property.hooks";

function subscribeDraftStore(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(PROPERTY_DRAFT_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(PROPERTY_DRAFT_EVENT, callback);
  };
}

function getDraftSnapshot(): string {
  try {
    return localStorage.getItem(PROPERTY_DRAFTS_STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

export default function PropertyDraftsPage() {
  const pathname = usePathname();
  const { userScope } = usePermissions();
  const rawDrafts = useSyncExternalStore(subscribeDraftStore, getDraftSnapshot, () => "[]");
  const { data: myProperties = [] } = useMyProperties();
  const { deleteProperty } = usePropertyMutations();

  const dbDrafts = useMemo<PortalPropertyRecord[]>(() => {
    return myProperties.filter(
      (p) => (p.listingStatus || p.propertyStatus)?.toUpperCase() === "DRAFT"
    );
  }, [myProperties]);

  const localDrafts = useMemo<PropertyDraft[]>(() => {
    void rawDrafts;
    return getSavedPropertyDrafts();
  }, [rawDrafts]);

  const totalDraftCount = dbDrafts.length + localDrafts.length;
  const addNewHref = getScopedPortalPath(pathname, userScope, "/property/add-new");
  const previewBaseHref = getScopedPortalPath(pathname, userScope, "/property/preview");
  const [pendingDelete, setPendingDelete] = useState<
    | { kind: "db"; id: string; title: string }
    | { kind: "local"; id: string; title: string }
    | null
  >(null);
  const [isDiscarding, setIsDiscarding] = useState(false);

  const handleConfirmDiscard = async () => {
    if (!pendingDelete) return;
    setIsDiscarding(true);
    try {
      if (pendingDelete.kind === "db") {
        await deleteProperty.mutateAsync(pendingDelete.id);
        toast.success("Database draft discarded successfully");
      } else {
        deletePropertyDraft(pendingDelete.id);
        toast.success("Draft discarded successfully");
      }
      setPendingDelete(null);
    } catch {
      toast.error(
        pendingDelete.kind === "db"
          ? "Could not discard database draft"
          : "Could not discard draft"
      );
    } finally {
      setIsDiscarding(false);
    }
  };

  return (
    <div className="space-y-6 font-jakarta">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-bold text-[#0B132B]">
            Saved Property Drafts ({totalDraftCount})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Continue where you left off. Database drafts sync across all your devices.
          </p>
        </div>

        <Can action="property.create">
          <Link
            href={addNewHref}
            className="px-5 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer flex items-center gap-2 self-start sm:self-auto"
          >
            <PlusCircle size={15} />
            <span>New Property</span>
          </Link>
        </Can>
      </div>

      {totalDraftCount > 0 ? (
        <div className="space-y-4">
          {dbDrafts.map((prop) => {
            const firstVariant = prop.variants?.[0] ?? prop.variant;
            const displayPrice = firstVariant?.price ?? prop.minPrice;
            const displayArea = firstVariant?.totalArea;
            const resumeHref = `${addNewHref}?edit=${encodeURIComponent(prop.id)}`;

            return (
              <div
                key={`db-${prop.id}`}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 text-[#1865F2] flex items-center justify-center font-bold shrink-0">
                      <FileText size={22} />
                    </div>
                    <div>
                      <h3 className="text-[16px] font-bold text-[#0B132B]">
                        {prop.title || prop.propertyType || "Untitled Draft"}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {prop.addressLine || prop.city || "Saved in Database"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-1.5">
                      <Clock size={12} />
                      <span>Database Draft</span>
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Type</span>
                    <span className="font-semibold text-slate-800">{prop.transactionType || "SALE"}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Price</span>
                    <span className="font-semibold text-slate-800">
                      {displayPrice ? `₹ ${displayPrice}` : "Not set"}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Area</span>
                    <span className="font-semibold text-slate-800">
                      {displayArea ? `${displayArea} sq.ft` : "Not set"}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">City</span>
                    <span className="font-semibold text-slate-800">{prop.city || "—"}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`${previewBaseHref}/${encodeURIComponent(prop.slug || prop.id)}`}
                      className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Eye size={14} className="text-slate-500" />
                      <span>View</span>
                    </Link>

                    <Can anyOf={["property.delete", "property.create"]}>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingDelete({
                            kind: "db",
                            id: prop.id,
                            title: prop.title || prop.propertyType || "Untitled Draft",
                          })
                        }
                        className="px-4 py-2 rounded-xl text-rose-600 hover:bg-rose-50 border border-rose-200 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Trash2 size={14} />
                        <span>Discard Draft</span>
                      </button>
                    </Can>
                  </div>

                  <Can action="property.create">
                    <Link
                      href={resumeHref}
                      className="px-6 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <span>Resume Editing</span>
                      <ArrowRight size={14} />
                    </Link>
                  </Can>
                </div>
              </div>
            );
          })}

          {localDrafts.map((draft, index) => {
            const displayPrice =
              draft.propertyCategory === "Rent" || draft.propertyCategory === "PG/Co-Living"
                ? draft.monthlyRent || draft.totalPrice
                : draft.totalPrice;
            const resumeHref = draft.draftId
              ? `${addNewHref}?draft=${encodeURIComponent(draft.draftId)}`
              : addNewHref;

            return (
              <div
                key={draft.draftId || `draft-${index}`}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 text-[#1865F2] flex items-center justify-center font-bold shrink-0">
                      <FileText size={22} />
                    </div>
                    <div>
                      <h3 className="text-[16px] font-bold text-[#0B132B]">
                        {draft.bhk || "3 BHK"} {draft.selectedSubtype || "Apartment"}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {draft.societyName || "Draft Project"} • {draft.selectedCity || "Noida"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold flex items-center gap-1.5">
                      <Clock size={12} />
                      <span>Step {draft.currentStep || 1} of 7</span>
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Category</span>
                    <span className="font-semibold text-slate-800">{draft.propertyCategory || "Sell"}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">
                      {draft.propertyCategory === "Sell" || !draft.propertyCategory ? "Total Price" : "Monthly Rent"}
                    </span>
                    <span className="font-semibold text-slate-800">₹ {displayPrice || "Not set"}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Built-up Area</span>
                    <span className="font-semibold text-slate-800">{draft.builtUpArea || 1270} sq.ft</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Last Saved</span>
                    <span className="font-semibold text-slate-800">
                      {draft.savedAt ? new Date(draft.savedAt).toLocaleDateString() : "Today"}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    {draft.draftId && (
                      <Link
                        href={`${previewBaseHref}/${encodeURIComponent(draft.draftId)}`}
                        className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Eye size={14} className="text-slate-500" />
                        <span>View</span>
                      </Link>
                    )}

                    <Can anyOf={["property.delete", "property.create"]}>
                      <button
                        type="button"
                        onClick={() => {
                          if (!draft.draftId) return;
                          setPendingDelete({
                            kind: "local",
                            id: draft.draftId,
                            title: `${draft.bhk || "3 BHK"} ${draft.selectedSubtype || "Apartment"}`,
                          });
                        }}
                        className="px-4 py-2 rounded-xl text-rose-600 hover:bg-rose-50 border border-rose-200 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Trash2 size={14} />
                        <span>Discard Draft</span>
                      </button>
                    </Can>
                  </div>

                  <Can action="property.create">
                    <Link
                      href={resumeHref}
                      className="px-6 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <span>Resume Editing</span>
                      <ArrowRight size={14} />
                    </Link>
                  </Can>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center shadow-2xs space-y-3">
          <div className="w-14 h-14 rounded-full bg-blue-50 text-[#1865F2] flex items-center justify-center mx-auto">
            <FileText size={24} />
          </div>
          <h3 className="text-[17px] font-bold text-[#0B132B]">No Saved Drafts</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            When you start posting a property and save as draft, your unfinished listings will appear here.
          </p>
          <Can action="property.create">
            <Link
              href={addNewHref}
              className="mt-2 px-6 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer inline-flex items-center gap-2"
            >
              <span>Post a Property</span>
              <ArrowRight size={14} />
            </Link>
          </Can>
        </div>
      )}

      <ConfirmDeleteModal
        isOpen={Boolean(pendingDelete)}
        title="Discard Draft?"
        description={
          pendingDelete
            ? `Are you sure you want to permanently discard "${pendingDelete.title}"?`
            : ""
        }
        confirmLabel="Discard Draft"
        isDeleting={isDiscarding}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => void handleConfirmDiscard()}
      />
    </div>
  );
}
