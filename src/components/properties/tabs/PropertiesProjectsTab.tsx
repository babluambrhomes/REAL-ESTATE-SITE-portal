"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, Loader2, MapPin, PlusCircle, X } from "lucide-react";
import toast from "react-hot-toast";
import { Can } from "@/components/auth/Can";
import { useMyProperties } from "@/lib/features/property/useProperties";
import {
  formatPriceInr,
  isPropertyLive,
  resolvePropertyImageUrl,
} from "@/lib/features/property/propertyAdapter";
import { usePermissions } from "@/lib/auth/usePermissions";
import { getScopedPortalPath } from "@/lib/auth/access-control";
import type { ProjectItem } from "../types";

export function PropertiesProjectsTab() {
  const pathname = usePathname();
  const { userScope } = usePermissions();
  const { data: myProperties = [], isLoading } = useMyProperties();

  const [customProjects, setCustomProjects] = useState<ProjectItem[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newLoc, setNewLoc] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newUnits, setNewUnits] = useState("");

  const addNewPropertyHref = getScopedPortalPath(pathname, userScope, "/property/add-new");
  const propertiesHref = getScopedPortalPath(pathname, userScope, "/property");

  const derivedProjects = useMemo<ProjectItem[]>(() => {
    const groups = new Map<
      string,
      {
        id: string;
        name: string;
        location: string;
        prices: number[];
        total: number;
        sold: number;
        status: string;
        image: string;
      }
    >();

    for (const p of myProperties) {
      const key = (p.title || "Property").trim();
      const existing = groups.get(key);
      const priceNum =
        p.minPrice !== undefined && p.minPrice !== null ? Number(p.minPrice) : NaN;
      const isSold = p.propertyStatus === "SOLD" || p.propertyStatus === "RENTED";
      const imgUrl = resolvePropertyImageUrl(
        p.featuredImage ||
          p.variant?.images?.[0]?.url ||
          p.variants?.[0]?.images?.[0]?.url
      );
      const loc = [p.addressLine, p.city].filter(Boolean).join(", ") || "Location listed";

      if (existing) {
        existing.total += 1;
        if (isSold) existing.sold += 1;
        if (!Number.isNaN(priceNum) && priceNum > 0) existing.prices.push(priceNum);
      } else {
        groups.set(key, {
          id: p.id,
          name: key,
          location: loc,
          prices: !Number.isNaN(priceNum) && priceNum > 0 ? [priceNum] : [],
          total: 1,
          sold: isSold ? 1 : 0,
          status: isPropertyLive(p)
            ? "Live"
            : isSold
              ? p.propertyStatus === "RENTED"
                ? "Rented"
                : "Sold"
              : "Under Review",
          image: imgUrl,
        });
      }
    }

    const fromProperties: ProjectItem[] = Array.from(groups.values()).map((g) => {
      const minP = g.prices.length ? Math.min(...g.prices) : 0;
      const maxP = g.prices.length ? Math.max(...g.prices) : 0;
      const priceRange =
        minP > 0
          ? minP === maxP
            ? formatPriceInr(minP)
            : `${formatPriceInr(minP)} - ${formatPriceInr(maxP)}`
          : "Price on request";

      return {
        id: g.id,
        name: g.name,
        developer: "Listed Inventory",
        location: g.location,
        priceRange,
        totalUnits: g.total,
        soldUnits: g.sold,
        launchDate: "Active",
        possession: "Listed",
        status: g.status,
        image: g.image,
      };
    });

    return [...customProjects, ...fromProperties];
  }, [customProjects, myProperties]);

  const handleAddProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      toast.error("Please enter project name");
      return;
    }

    const created: ProjectItem = {
      id: `proj-${Date.now()}`,
      name: newName.trim(),
      developer: "Partner Project",
      location: newLoc.trim() || "City not specified",
      priceRange: newPrice.trim() || "Price on request",
      totalUnits: Number(newUnits) || 1,
      soldUnits: 0,
      launchDate: "Current Quarter",
      possession: "Upcoming",
      status: "PLANNED",
      image: "/images/properties/tower-popular-figma.jpg",
    };

    setCustomProjects((prev) => [created, ...prev]);
    setIsModalOpen(false);
    setNewName("");
    setNewLoc("");
    setNewPrice("");
    setNewUnits("");
    toast.success("Project added to current view. Post units under this project name to sync with backend.");
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-[20px] font-bold text-[#0B132B]">
            Projects &amp; Societies ({derivedProjects.length})
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Automatically grouped from your posted properties by society/project name
          </p>
        </div>

        <Can action="property.create">
          <div className="flex items-center gap-2">
            <Link
              href={addNewPropertyHref}
              className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center gap-2 transition-colors"
            >
              <PlusCircle size={15} />
              <span>Post Unit</span>
            </Link>
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="px-5 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-semibold text-xs flex items-center gap-2 shadow-sm cursor-pointer transition-all active:scale-98"
            >
              <PlusCircle size={15} />
              <span>Add Project Group</span>
            </button>
          </div>
        </Can>
      </div>

      {isLoading ? (
        <div className="py-14 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 size={18} className="animate-spin text-[#1865F2]" />
          <span>Loading your projects...</span>
        </div>
      ) : derivedProjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/40 p-10 text-center space-y-3">
          <Building2 size={32} className="mx-auto text-slate-300" />
          <h4 className="text-sm font-bold text-[#0B132B]">No projects or societies yet</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Post a property with a Society / Project Name and it will appear grouped here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {derivedProjects.map((proj) => {
            const percentSold =
              proj.totalUnits > 0 ? Math.round((proj.soldUnits / proj.totalUnits) * 100) : 0;
            return (
              <div
                key={proj.id}
                className="rounded-xl border border-slate-200/80 bg-white p-4 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="relative w-full h-36 rounded-xl overflow-hidden bg-slate-100 mb-3 border border-slate-200/60">
                    <Image
                      src={proj.image}
                      alt={proj.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                      unoptimized
                    />
                    <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-white/90 text-[#1865F2] shadow-xs backdrop-blur-sm">
                      {proj.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-[15px] font-bold text-[#0B132B] truncate">{proj.name}</h4>
                    <span className="text-[13px] font-extrabold text-[#1865F2] shrink-0">
                      {proj.priceRange}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                    <MapPin size={13} className="text-slate-400 shrink-0" />
                    <span className="truncate">{proj.location}</span>
                  </p>

                  <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-500">Closed / Sold Units</span>
                      <span className="text-[#0B132B]">
                        {proj.soldUnits} / {proj.totalUnits} Listed ({percentSold}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-blue-500 to-[#1865F2] rounded-full"
                        style={{ width: `${percentSold}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100">
                  <Link
                    href={`${propertiesHref}?search=${encodeURIComponent(proj.name)}`}
                    className="block w-full py-2 rounded-xl bg-[#EAF2FF] hover:bg-blue-100 text-[#1865F2] text-xs font-bold transition-colors text-center"
                  >
                    Manage Listings
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-lg font-bold text-[#0B132B]">Add Project Group</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddProject} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Project Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Green Valley Residences"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-[#1865F2]"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Locality / City</label>
                <input
                  type="text"
                  placeholder="e.g. Sector 128, Noida"
                  value={newLoc}
                  onChange={(e) => setNewLoc(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-[#1865F2]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Price Range</label>
                  <input
                    type="text"
                    placeholder="e.g. ₹ 1.2 Cr - 2.5 Cr"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-[#1865F2]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Planned Units</label>
                  <input
                    type="number"
                    placeholder="e.g. 50"
                    value={newUnits}
                    onChange={(e) => setNewUnits(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-[#1865F2]"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-bold cursor-pointer"
                >
                  Save Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
