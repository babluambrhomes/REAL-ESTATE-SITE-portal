"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Download,
  Edit3,
  Eye,
  Home,
  MoreVertical,
  PlusCircle,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import { Can } from "@/guards/Can";
import { getApiErrorMessage } from "@/helpers";
import { usePermissions } from "@/helpers/usePermissions";
import { propertyApi } from "@/modules/property/property.api";
import { savePropertyDraft } from "@/modules/property/property.helpers";
import { useMyProperties, usePropertyMutations } from "@/modules/property/property.hooks";
import {
  loadLegacyLocalProperties,
  mapApiPropertyToListItem,
  removeLegacyLocalProperty,
  updateLegacyLocalPropertyStatus,
  type PropertyDisplayStatus,
  type PropertyListItem,
} from "./property.helpers";

interface MyPropertiesTabProps {
  onPostProperty: (editId?: string) => void;
  onOpenPreview: (property: PropertyListItem) => void;
  onViewHealthScore?: (name?: string) => void;
  onViewDiagnosis?: (name?: string) => void;
}

const DEFAULT_TYPE_FILTER = "ALL_TYPES";
const DEFAULT_LOCATION_FILTER = "ALL_LOCATIONS";

export function MyPropertiesTab({
  onPostProperty,
  onOpenPreview,
  onViewHealthScore,
  onViewDiagnosis,
}: MyPropertiesTabProps) {
  const { can } = usePermissions();
  const myPropertiesQuery = useMyProperties();
  const { deleteProperty, updatePropertyStatus } = usePropertyMutations();

  const searchParams = useSearchParams();
  const urlSearchQuery = searchParams.get("search") ?? "";
  const [activeFilterTab, setActiveFilterTab] = useState("All");
  const [localSearchVal, setLocalSearchVal] = useState<string | null>(null);
  const searchVal = localSearchVal ?? urlSearchQuery;
  const setSearchVal = (value: string) => setLocalSearchVal(value);
  const [filterType, setFilterType] = useState(DEFAULT_TYPE_FILTER);
  const [filterLocation, setFilterLocation] = useState(DEFAULT_LOCATION_FILTER);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [legacyProperties, setLegacyProperties] = useState<PropertyListItem[]>(() =>
    loadLegacyLocalProperties()
  );
  const [hiddenPropertyIds, setHiddenPropertyIds] = useState<string[]>([]);
  const [statusOverrides, setStatusOverrides] = useState<Record<string, PropertyDisplayStatus>>({});
  const [deleteTarget, setDeleteTarget] = useState<
    | { mode: "single"; property: PropertyListItem }
    | { mode: "bulk"; ids: string[] }
    | null
  >(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const propertiesList = useMemo<PropertyListItem[]>(() => {
    const apiMapped = (myPropertiesQuery.data ?? []).map(mapApiPropertyToListItem);
    const combined = [...legacyProperties, ...apiMapped];

    return combined
      .filter((item) => !hiddenPropertyIds.includes(item.id))
      .map((item) =>
        statusOverrides[item.id] ? { ...item, status: statusOverrides[item.id] } : item
      );
  }, [myPropertiesQuery.data, legacyProperties, hiddenPropertyIds, statusOverrides]);

  const availableTypes = useMemo(() => {
    const unique = new Set<string>();
    propertiesList.forEach((p) => {
      if (p.propertyType) {
        unique.add(p.propertyType.replace(/_/g, " "));
      }
    });
    return Array.from(unique);
  }, [propertiesList]);

  const availableLocations = useMemo(() => {
    const unique = new Set<string>();
    propertiesList.forEach((p) => {
      const loc = p.city || p.location;
      if (loc && loc !== "Location not set") {
        unique.add(loc);
      }
    });
    return Array.from(unique);
  }, [propertiesList]);

  const counts = useMemo(
    () => ({
      all: propertiesList.length,
      live: propertiesList.filter((p) => p.status === "Live" || p.status === "On Going").length,
      review: propertiesList.filter((p) => p.status === "Under Review").length,
      sold: propertiesList.filter((p) => p.status === "Sold" || p.status === "Rented").length,
    }),
    [propertiesList]
  );

  const filteredProperties = useMemo(() => {
    const q = searchVal.trim().toLowerCase();

    return propertiesList.filter((p) => {
      if (q) {
        const matchesQuery =
          p.title.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q);
        if (!matchesQuery) return false;
      }

      if (activeFilterTab === "Live" && p.status !== "Live" && p.status !== "On Going") {
        return false;
      }
      if (activeFilterTab === "Under Review" && p.status !== "Under Review") {
        return false;
      }
      if (activeFilterTab === "Sold" && p.status !== "Sold" && p.status !== "Rented") {
        return false;
      }

      if (filterType !== DEFAULT_TYPE_FILTER) {
        const normalizedType = (p.propertyType || p.title).replace(/_/g, " ").toLowerCase();
        if (!normalizedType.includes(filterType.toLowerCase())) return false;
      }

      if (filterLocation !== DEFAULT_LOCATION_FILTER) {
        if (!p.location.toLowerCase().includes(filterLocation.toLowerCase())) return false;
      }

      return true;
    });
  }, [propertiesList, searchVal, activeFilterTab, filterType, filterLocation]);

  const hasActiveFilters =
    Boolean(searchVal) ||
    filterType !== DEFAULT_TYPE_FILTER ||
    filterLocation !== DEFAULT_LOCATION_FILTER ||
    activeFilterTab !== "All";

  const resetFilters = () => {
    setLocalSearchVal("");
    setFilterType(DEFAULT_TYPE_FILTER);
    setFilterLocation(DEFAULT_LOCATION_FILTER);
    setActiveFilterTab("All");
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleEditProperty = (prop: PropertyListItem) => {
    if (!can("property.update")) {
      toast.error("You do not have permission to edit properties.");
      return;
    }
    if (propertyApi.isUUID(prop.id)) {
      onPostProperty(prop.id);
      return;
    }
    try {
      const saved = savePropertyDraft({
        draftId: `edit-${prop.id}`,
        societyName: prop.subtitle,
        totalPrice: prop.price.replace(/[^\d.,]/g, ""),
        selectedLocality: prop.location,
      });
      onPostProperty(saved.draftId);
    } catch {
      onPostProperty();
    }
  };

  const handleDeleteProperty = async (id: string) => {
    if (!can("property.delete")) {
      toast.error("You do not have permission to delete properties.");
      return;
    }

    if (propertyApi.isUUID(id)) {
      try {
        await deleteProperty.mutateAsync(id);
        setSelectedIds((prev) => prev.filter((item) => item !== id));
        setActiveMenuId(null);
        toast.success("Property removed successfully");
      } catch (err) {
        toast.error(getApiErrorMessage(err, "Failed to delete property."));
      }
      return;
    }

    setHiddenPropertyIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setLegacyProperties((prev) => prev.filter((p) => p.id !== id));
    setSelectedIds((prev) => prev.filter((item) => item !== id));
    removeLegacyLocalProperty(id);
    setActiveMenuId(null);
    toast.success("Property removed successfully");
  };

  const handleBulkDelete = async () => {
    if (!can("property.delete") || selectedIds.length === 0) return;
    const targets = [...selectedIds];
    let failedCount = 0;

    for (const id of targets) {
      if (propertyApi.isUUID(id)) {
        try {
          await deleteProperty.mutateAsync(id);
        } catch {
          failedCount += 1;
        }
      } else {
        setHiddenPropertyIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
        setLegacyProperties((prev) => prev.filter((p) => p.id !== id));
        removeLegacyLocalProperty(id);
      }
    }

    setSelectedIds([]);
    if (failedCount > 0) {
      toast.error(`Removed some listings, ${failedCount} could not be deleted.`);
    } else {
      toast.success("Selected listings removed successfully");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !can("property.delete")) {
      toast.error("You do not have permission to delete properties.");
      return;
    }

    setIsDeleting(true);
    try {
      if (deleteTarget.mode === "single") {
        await handleDeleteProperty(deleteTarget.property.id);
      } else {
        await handleBulkDelete();
      }
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleSoldOrRented = async (prop: PropertyListItem) => {
    if (!can("property.update")) {
      toast.error("You do not have permission to update properties.");
      return;
    }

    const isCurrentlyClosed = prop.status === "Sold" || prop.status === "Rented";
    const nextDisplayStatus: PropertyDisplayStatus = isCurrentlyClosed
      ? "Live"
      : prop.transactionType === "RENT"
        ? "Rented"
        : "Sold";
    const nextApiStatus = isCurrentlyClosed ? "PUBLISHED" : "PAUSED";

    if (propertyApi.isUUID(prop.id)) {
      try {
        await updatePropertyStatus.mutateAsync({
          id: prop.id,
          propertyStatus: nextApiStatus,
        });
        setStatusOverrides((prev) => ({ ...prev, [prop.id]: nextDisplayStatus }));
        setActiveMenuId(null);
        toast.success(`Property marked as ${nextDisplayStatus}`);
      } catch (err) {
        toast.error(getApiErrorMessage(err, "Could not update property status."));
      }
      return;
    }

    setStatusOverrides((prev) => ({ ...prev, [prop.id]: nextDisplayStatus }));
    setLegacyProperties((prev) =>
      prev.map((p) => (p.id === prop.id ? { ...p, status: nextDisplayStatus } : p))
    );
    updateLegacyLocalPropertyStatus(prop.id, nextDisplayStatus);
    setActiveMenuId(null);
    toast.success(`Property marked as ${nextDisplayStatus}`);
  };

  const handleDownloadBrochure = async (prop: PropertyListItem) => {
    if (!propertyApi.isUUID(prop.id)) {
      toast.error("Brochure PDF is unavailable for this listing yet.");
      return;
    }
    try {
      const blob = await propertyApi.getBrochure(prop.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${prop.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-brochure.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      setActiveMenuId(null);
      toast.success("Brochure downloaded");
    } catch (err) {
      const rawData = (err as { response?: { status?: number; data?: unknown } })?.response?.data;
      if (rawData instanceof Blob) {
        try {
          const parsed = JSON.parse(await rawData.text()) as { message?: string };
          if (parsed?.message) {
            toast.error(parsed.message);
            return;
          }
        } catch {
          // Fallback to default formatter
        }
      }
      toast.error(getApiErrorMessage(err, "Failed to download property brochure."));
    }
  };

  return (
    <div className="p-6 space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h3 className="text-[20px] font-bold text-[#0B132B]">
          My properties ({propertiesList.length})
        </h3>

        <Can action="property.create">
          <button
            type="button"
            onClick={() => onPostProperty()}
            className="px-6 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-semibold text-[13px] shadow-sm transition-all cursor-pointer active:scale-98 flex items-center gap-2"
          >
            <PlusCircle size={15} />
            <span>Post Property</span>
          </button>
        </Can>
      </div>

      {/* Filter Bar & Search Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: "All", label: `All (${counts.all})` },
            { id: "Live", label: `Live (${counts.live})` },
            { id: "Under Review", label: `Under Review (${counts.review})` },
            { id: "Sold", label: `Sold / Rented (${counts.sold})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFilterTab(tab.id)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeFilterTab === tab.id
                  ? "bg-[#EAF2FF] text-[#1865F2]"
                  : "bg-[#F8FAFC] text-slate-700 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[160px] sm:min-w-[200px]">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="Search by title or location..."
              value={searchVal}
              onChange={(e) => setSearchVal(e.target.value)}
              className="w-full h-8.5 pl-8 pr-3 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white"
            />
          </div>

          <div className="relative">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="h-8.5 pl-3 pr-7 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white appearance-none cursor-pointer"
            >
              <option value={DEFAULT_TYPE_FILTER}>Property Type</option>
              {availableTypes.map((typeLabel) => (
                <option key={typeLabel} value={typeLabel}>
                  {typeLabel}
                </option>
              ))}
            </select>
            <ChevronDown
              size={13}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
          </div>

          <div className="relative">
            <select
              value={filterLocation}
              onChange={(e) => setFilterLocation(e.target.value)}
              className="h-8.5 pl-3 pr-7 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white appearance-none cursor-pointer"
            >
              <option value={DEFAULT_LOCATION_FILTER}>Location</option>
              {availableLocations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
            <ChevronDown
              size={13}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="h-8.5 px-3 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Bulk Selection Bar */}
      {selectedIds.length > 0 && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
          <span className="font-semibold text-[#0B132B]">
            {selectedIds.length} listing{selectedIds.length > 1 ? "s" : ""} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-3 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold cursor-pointer"
            >
              Clear
            </button>
            <Can action="property.delete">
              <button
                type="button"
                onClick={() => setDeleteTarget({ mode: "bulk", ids: [...selectedIds] })}
                disabled={deleteProperty.isPending || isDeleting}
                className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Trash2 size={12} />
                Delete Selected
              </button>
            </Can>
          </div>
        </div>
      )}

      {/* API Error Banner */}
      {myPropertiesQuery.isError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/80 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-rose-800">
            <AlertCircle size={16} className="text-rose-600 shrink-0" />
            <span>{myPropertiesQuery.error?.message || "Could not load properties."}</span>
          </div>
          <button
            type="button"
            onClick={() => myPropertiesQuery.refetch()}
            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
          >
            <RefreshCw size={12} />
            Retry
          </button>
        </div>
      )}

      {/* Property Rows */}
      <div className="divide-y divide-slate-100 bg-white pt-1 overflow-x-auto no-scrollbar">
        {myPropertiesQuery.isLoading ? (
          <div className="space-y-3 py-2">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-24 rounded-xl bg-slate-100/80 animate-pulse"
              />
            ))}
          </div>
        ) : filteredProperties.length === 0 ? (
          <div className="py-12 px-4 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 space-y-3">
            <Home size={32} className="mx-auto text-slate-400" />
            <div>
              <p className="text-sm font-bold text-slate-700">
                {propertiesList.length === 0 ? "No properties listed yet" : "No properties match your filters"}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                {propertiesList.length === 0
                  ? "Publish your first listing to start receiving buyer inquiries and site visits."
                  : "Try adjusting your search keywords or resetting filters."}
              </p>
            </div>
            {propertiesList.length === 0 ? (
              <Can action="property.create">
                <button
                  type="button"
                  onClick={() => onPostProperty()}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                >
                  <PlusCircle size={14} />
                  Post Your First Property
                </button>
              </Can>
            ) : (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          filteredProperties.map((p) => {
            const isChecked = selectedIds.includes(p.id);
            const isMenuOpen = activeMenuId === p.id;
            const isUnderReview = p.status === "Under Review";
            const isClosed = p.status === "Sold" || p.status === "Rented";

            return (
              <div
                key={p.id}
                className="py-3 px-1 flex items-center min-w-[980px] hover:bg-slate-50/60 transition-colors relative"
              >
                <div className="w-6 shrink-0 flex items-center">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleSelect(p.id)}
                    className="w-4 h-4 rounded border-slate-300 text-[#1865F2] focus:ring-0 cursor-pointer"
                  />
                </div>

                <div
                  onClick={() => onOpenPreview(p)}
                  className="relative w-36 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200/70 cursor-pointer group ml-3"
                >
                  <Image
                    src={p.image}
                    alt={p.title}
                    fill
                    sizes="144px"
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>

                <div className="w-48 shrink-0 min-w-0 ml-4">
                  <h4
                    onClick={() => onOpenPreview(p)}
                    className="text-[14.5px] font-bold text-[#0B132B] truncate cursor-pointer hover:text-[#1865F2] transition-colors leading-snug"
                  >
                    {p.title}
                  </h4>
                  <p className="text-[12px] text-slate-400 truncate mt-0.5">{p.subtitle}</p>
                </div>

                <div className="w-32 shrink-0 ml-3">
                  <span className="text-[15.5px] font-bold text-[#0B132B]">{p.price}</span>
                </div>

                <div className="w-28 shrink-0 ml-2">
                  <span
                    className={`inline-block px-3 py-1 rounded-md text-[11px] font-semibold text-center whitespace-nowrap ${
                      isUnderReview
                        ? "bg-amber-50 text-amber-600 border border-amber-200"
                        : isClosed
                          ? "bg-slate-100 text-slate-600"
                          : "bg-[#E8F8F0] text-[#00BA63]"
                    }`}
                  >
                    {p.status}
                  </span>
                </div>

                <div className="w-16 shrink-0 text-center ml-2">
                  <span className="block text-[14px] font-bold text-[#0B132B] leading-tight">
                    {p.views}
                  </span>
                  <span className="block text-[11px] text-slate-400 font-medium">Views</span>
                </div>

                <div className="w-16 shrink-0 text-center ml-2">
                  <span className="block text-[14px] font-bold text-[#0B132B] leading-tight">
                    {p.leads}
                  </span>
                  <span className="block text-[11px] text-slate-400 font-medium">Leads</span>
                </div>

                <div className="flex-1 min-w-[160px] flex items-center gap-2 text-slate-600 ml-4 truncate">
                  <Image
                    src="/icon/hero/location-pin-slate.svg"
                    alt="Location"
                    width={14}
                    height={17}
                    className="object-contain shrink-0"
                  />
                  <span className="text-[13px] font-normal text-[#475569] truncate">
                    {p.location}
                  </span>
                </div>

                {/* Separated View | Edit | Delete Actions */}
                <div className="flex items-center gap-1.5 ml-auto shrink-0 relative">
                  <button
                    type="button"
                    onClick={() => onOpenPreview(p)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[12px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                    title="View Property"
                  >
                    <Eye size={13} className="text-slate-500" />
                    <span>View</span>
                  </button>

                  <Can action="property.update">
                    <button
                      type="button"
                      onClick={() => handleEditProperty(p)}
                      className="px-3 py-1.5 rounded-lg border border-blue-100 bg-[#F0F5FF] hover:bg-blue-100 text-[#1865F2] text-[12px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                      title="Edit Property"
                    >
                      <Edit3 size={13} />
                      <span>Edit</span>
                    </button>
                  </Can>

                  <Can action="property.delete">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveMenuId(null);
                        setDeleteTarget({ mode: "single", property: p });
                      }}
                      className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-600 text-[12px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                      title="Delete Property"
                    >
                      <Trash2 size={13} />
                      <span>Delete</span>
                    </button>
                  </Can>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setActiveMenuId(isMenuOpen ? null : p.id)}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                      title="More options"
                    >
                      <MoreVertical size={15} />
                    </button>

                    {isMenuOpen && (
                      <div className="absolute right-0 top-full mt-1.5 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg z-30 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            onViewHealthScore?.(propertyApi.isUUID(p.id) ? p.id : p.title);
                            setActiveMenuId(null);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50 font-medium transition-colors cursor-pointer text-left"
                        >
                          <Activity size={14} className="text-slate-400" />
                          <span>Health Score</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            onViewDiagnosis?.(propertyApi.isUUID(p.id) ? p.id : p.title);
                            setActiveMenuId(null);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50 font-medium transition-colors cursor-pointer text-left"
                        >
                          <SlidersHorizontal size={14} className="text-slate-400" />
                          <span>Diagnosis</span>
                        </button>

                        {propertyApi.isUUID(p.id) && p.primaryVariantId && (
                          <button
                            type="button"
                            onClick={() => void handleDownloadBrochure(p)}
                            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50 font-medium transition-colors cursor-pointer text-left"
                          >
                            <Download size={14} className="text-slate-400" />
                            <span>Download Brochure</span>
                          </button>
                        )}

                        <div className="my-1 border-t border-slate-100" />

                        <Can anyOf={["property.update", "property.unpublish"]}>
                          <button
                            type="button"
                            onClick={() => handleToggleSoldOrRented(p)}
                            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50 font-medium transition-colors cursor-pointer text-left"
                          >
                            <CheckCircle2 size={14} className="text-slate-400" />
                            <span>
                              {isClosed ? "Mark as Available" : "Mark as Sold / Rented"}
                            </span>
                          </button>
                        </Can>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Dedicated Delete Property Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 font-jakarta">
          <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 size={18} />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-[#0B132B]">
                  {deleteTarget.mode === "bulk"
                    ? `Delete ${deleteTarget.ids.length} Properties?`
                    : "Delete Property Listing?"}
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {deleteTarget.mode === "bulk"
                    ? "Selected listings will be permanently removed from your portal."
                    : `Are you sure you want to delete "${deleteTarget.property.title}"? This action cannot be undone.`}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
