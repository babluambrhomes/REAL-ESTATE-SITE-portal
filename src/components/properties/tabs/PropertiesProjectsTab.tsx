"use client";

import { useState } from "react";
import Image from "next/image";
import { Download, MapPin, PlusCircle, X } from "lucide-react";
import toast from "react-hot-toast";
import { Can } from "@/components/auth/Can";
import type { ProjectItem } from "../types";

const INITIAL_PROJECTS: ProjectItem[] = [
  {
    id: "proj-1",
    name: "ATS Knightsbridge",
    developer: "ATS Infrastructure",
    location: "Sector 124, Noida",
    priceRange: "₹ 8.5 Cr - 15.0 Cr",
    totalUnits: 215,
    soldUnits: 176,
    launchDate: "Jan 2024",
    possession: "Dec 2026",
    status: "Under Construction",
    image: "/images/properties/terraces-max-estate-clean.png",
  },
  {
    id: "proj-2",
    name: "Max Estate 361",
    developer: "Max Estates",
    location: "Sector 128, Noida",
    priceRange: "₹ 4.2 Cr - 9.8 Cr",
    totalUnits: 140,
    soldUnits: 90,
    launchDate: "Mar 2024",
    possession: "Oct 2027",
    status: "Newly Launched",
    image: "/images/properties/max-estate-tower-figma.jpg",
  },
  {
    id: "proj-3",
    name: "Ambr Magnolia",
    developer: "Ambr Group",
    location: "Sector 150, Noida",
    priceRange: "₹ 1.8 Cr - 3.5 Cr",
    totalUnits: 320,
    soldUnits: 291,
    launchDate: "Aug 2023",
    possession: "Mar 2025",
    status: "Near Completion",
    image: "/images/properties/ambr-aspire-figma.jpg",
  },
];

export function PropertiesProjectsTab() {
  const [projectsList, setProjectsList] = useState<ProjectItem[]>(INITIAL_PROJECTS);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newLoc, setNewLoc] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newUnits, setNewUnits] = useState("");

  const handleAddProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      toast.error("Please enter project name");
      return;
    }

    const created: ProjectItem = {
      id: `proj-${Date.now()}`,
      name: newName.trim(),
      developer: "Roofin Developer Partner",
      location: newLoc.trim() || "Noida Extension",
      priceRange: newPrice.trim() || "₹ 1.2 Cr - 2.5 Cr",
      totalUnits: Number(newUnits) || 100,
      soldUnits: 0,
      launchDate: "Current Quarter",
      possession: "2027",
      status: "Newly Launched",
      image: "/images/properties/terraces-max-estate-clean.png",
    };

    setProjectsList((prev) => [created, ...prev]);
    setIsModalOpen(false);
    setNewName("");
    setNewLoc("");
    setNewPrice("");
    setNewUnits("");
    toast.success("New Project added successfully!");
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-[20px] font-bold text-[#0B132B]">
            Active Development Projects ({projectsList.length})
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage residential towers, commercial layouts, unit inventory, and construction milestones
          </p>
        </div>

        <Can action="property.create">
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white font-semibold text-xs flex items-center gap-2 shadow-sm cursor-pointer transition-all active:scale-98"
          >
            <PlusCircle size={15} />
            <span>Add New Project</span>
          </button>
        </Can>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {projectsList.map((proj) => {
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
                  <MapPin size={13} className="text-slate-400" />
                  <span>{proj.location}</span>
                </p>

                <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-500">Inventory Sold</span>
                    <span className="text-[#0B132B]">
                      {proj.soldUnits} / {proj.totalUnits} Units ({percentSold}%)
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

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toast.success(`Opening inventory for ${proj.name}`)}
                  className="flex-1 py-2 rounded-xl bg-[#EAF2FF] hover:bg-blue-100 text-[#1865F2] text-xs font-bold transition-colors cursor-pointer text-center"
                >
                  Manage Units
                </button>
                <button
                  type="button"
                  onClick={() => toast.success("Downloading Project Brochure PDF...")}
                  className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
                  title="Brochure"
                >
                  <Download size={15} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-lg font-bold text-[#0B132B]">Add New Project</h3>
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
                  placeholder="e.g. ATS Knightsbridge Phase 2"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-[#1865F2]"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Locality / Sector</label>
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
                    placeholder="e.g. ₹ 2 Cr - 4 Cr"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-[#1865F2]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Total Units</label>
                  <input
                    type="number"
                    placeholder="e.g. 150"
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
