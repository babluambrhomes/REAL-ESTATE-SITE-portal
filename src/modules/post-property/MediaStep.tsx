"use client";

import { useState } from "react";
import Image from "next/image";
import { FileText, Link2, Plus, Sparkles, Star, Trash2, Upload, Video, X } from "lucide-react";
import toast from "react-hot-toast";
import { usePermissions } from "@/helpers/usePermissions";
import type { PostPropertyFormState, UploadedMediaFile, UploadedPhotoItem } from "./postProperty.constants";

type MediaTab = "all" | "photos" | "videos" | "tour" | "floorPlan";

interface MediaStepProps {
  form: PostPropertyFormState;
  onChange: <K extends keyof PostPropertyFormState>(key: K, value: PostPropertyFormState[K]) => void;
  uploadedPhotos: UploadedPhotoItem[];
  selectedPhotoId: string;
  uploadedVideo: UploadedMediaFile | null;
  uploadedTour: UploadedMediaFile | null;
  uploadedFloorPlan: UploadedMediaFile | null;
  uploadedBrochure: UploadedMediaFile | null;
  showExtendedMedia?: boolean;
  onSelectPhoto: (id: string) => void;
  onTriggerPhotoUpload: () => void;
  onDropPhotos: (files: FileList) => void;
  onReorderPhotos: (fromId: string, toId: string) => void;
  onRemovePhoto: (id: string) => void;
  onSetCoverPhoto: (id: string) => void;
  onTriggerReplacePhoto: (id: string) => void;
  onUpdatePhotoTag: (id: string, tag: string) => void;
  onTriggerVideoUpload: () => void;
  onRemoveVideo: () => void;
  onTriggerTourUpload?: () => void;
  onRemoveTour?: () => void;
  onTriggerFloorPlanUpload: () => void;
  onRemoveFloorPlan: () => void;
  onTriggerBrochureUpload: () => void;
}

export function MediaStep({
  form,
  onChange,
  uploadedPhotos,
  selectedPhotoId,
  uploadedVideo,
  uploadedTour,
  uploadedFloorPlan,
  uploadedBrochure,
  showExtendedMedia = false,
  onSelectPhoto,
  onTriggerPhotoUpload,
  onDropPhotos,
  onReorderPhotos,
  onRemovePhoto,
  onSetCoverPhoto,
  onTriggerReplacePhoto,
  onUpdatePhotoTag,
  onTriggerVideoUpload,
  onRemoveVideo,
  onTriggerFloorPlanUpload,
  onRemoveFloorPlan,
  onTriggerBrochureUpload,
}: MediaStepProps) {
  const { can } = usePermissions();
  const [activeFilter, setActiveFilter] = useState<MediaTab>("all");
  const [draggedPhotoId, setDraggedPhotoId] = useState<string | null>(null);
  const [editingCaptionId, setEditingCaptionId] = useState<string | null>(null);
  const [captionDraft, setCaptionDraft] = useState("");

  const selectedPhoto = uploadedPhotos.find((photo) => photo.id === selectedPhotoId) ?? null;

  const hasVideo = Boolean(uploadedVideo || form.videoUrl.trim());
  const hasTour = Boolean(uploadedTour || form.tour360Url.trim());

  const filterTabs: Array<{ id: MediaTab; label: string }> = [
    { id: "all", label: "All Media" },
    { id: "photos", label: `Photos (${uploadedPhotos.length})` },
    { id: "videos", label: `Videos (${hasVideo ? 1 : 0})` },
    { id: "tour", label: `Virtual Tour (${hasTour ? 1 : 0})` },
    ...(showExtendedMedia
      ? [{ id: "floorPlan" as const, label: `Floor Plan (${uploadedFloorPlan ? 1 : 0})` }]
      : []),
  ];

  const showPhotos = activeFilter === "all" || activeFilter === "photos";
  const showVideos = activeFilter === "all" || activeFilter === "videos";
  const showTour = activeFilter === "all" || activeFilter === "tour";
  const showFloorPlan =
    showExtendedMedia && (activeFilter === "all" || activeFilter === "floorPlan");

  const startCaptionEdit = () => {
    if (!selectedPhoto) return;
    setEditingCaptionId(selectedPhoto.id);
    setCaptionDraft(selectedPhoto.tag);
  };

  const commitCaptionEdit = () => {
    if (!editingCaptionId) return;
    const trimmed = captionDraft.trim();
    if (trimmed) {
      onUpdatePhotoTag(editingCaptionId, trimmed);
      toast.success("Photo caption updated");
    }
    setEditingCaptionId(null);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-[17px] font-bold text-[#0B132B]">6. Media</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Add photos, videos, and floor plans. High-quality media gets up to 3x more enquiries.
          </p>
        </div>
        <span className="text-[11px] text-slate-400">
          Drag and drop photos to reorder. First photo is your Cover.
        </span>
      </div>

      {/* Media Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {filterTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
              activeFilter === tab.id
                ? "bg-[#1865F2] text-white border-[#1865F2]"
                : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Photos Upload & Grid */}
      {showPhotos && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-[13px] font-bold text-[#0B132B]">
              Photos <span className="text-rose-500">*</span>
            </h4>
            <span className="text-[11px] text-slate-400">
              {uploadedPhotos.length} uploaded
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {/* Upload Dropzone */}
            <div
              role="button"
              tabIndex={0}
              onClick={onTriggerPhotoUpload}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onTriggerPhotoUpload();
                }
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files?.length) {
                  onDropPhotos(e.dataTransfer.files);
                }
              }}
              className="rounded-xl border-2 border-dashed border-blue-200 p-4 flex flex-col items-center justify-center text-center bg-blue-50/40 hover:bg-blue-50/70 transition-colors cursor-pointer min-h-[120px]"
            >
              <Upload size={22} className="text-[#1865F2] mb-1.5" />
              <span className="text-[11px] font-bold text-[#1865F2]">Upload Photos</span>
              <span className="text-[9px] text-slate-400 mt-0.5">
                JPG, PNG, WEBP up to 10 MB
              </span>
            </div>

            {uploadedPhotos.map((item, idx) => {
              const isSelected = selectedPhotoId === item.id;
              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => setDraggedPhotoId(item.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (draggedPhotoId && draggedPhotoId !== item.id) {
                      onReorderPhotos(draggedPhotoId, item.id);
                    }
                    setDraggedPhotoId(null);
                  }}
                  onClick={() => onSelectPhoto(item.id)}
                  className={`relative rounded-xl overflow-hidden border bg-slate-100 min-h-[120px] group transition-all cursor-pointer shadow-2xs ${
                    isSelected
                      ? "border-[#1865F2] ring-2 ring-[#1865F2]"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <Image
                    src={item.img}
                    alt={item.tag}
                    fill
                    unoptimized={item.img.startsWith("blob:")}
                    sizes="(max-width: 640px) 50vw, 180px"
                    className="object-cover"
                  />
                  <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-white text-[9px] font-bold">
                    {idx === 0 ? "Cover" : `0${idx + 1}`}
                  </span>
                  <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9px] font-semibold truncate max-w-[85%]">
                    {item.tag}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemovePhoto(item.id);
                    }}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/50 hover:bg-rose-500 text-white flex items-center justify-center text-[10px] cursor-pointer transition-colors shadow-xs"
                    title="Delete photo"
                  >
                    ✕
                  </button>
                </div>
              );
            })}

            {uploadedPhotos.length > 0 && (
              <button
                type="button"
                onClick={onTriggerPhotoUpload}
                className="relative rounded-xl border border-dashed border-slate-300 hover:border-blue-400 bg-slate-50 p-3 flex flex-col items-center justify-center text-center min-h-[120px] cursor-pointer"
              >
                <Plus size={20} className="text-slate-500 mb-1" />
                <span className="text-[11px] font-bold text-slate-700">Add More</span>
              </button>
            )}
          </div>

          {/* Selected Photo Action Bar */}
          {selectedPhoto && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-2.5 rounded-xl border border-slate-200 bg-white text-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectPhoto("")}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Clear selection"
                >
                  ✕
                </button>
                <span className="font-semibold text-slate-700 text-[11px] truncate max-w-[200px]">
                  Selected: {selectedPhoto.tag}
                </span>
              </div>

              {editingCaptionId === selectedPhoto.id ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={captionDraft}
                    onChange={(e) => setCaptionDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        commitCaptionEdit();
                      }
                    }}
                    placeholder="e.g. Living Room"
                    className="h-7 px-2.5 rounded-lg border border-slate-300 text-[11px] text-slate-800 focus:outline-none focus:border-[#1865F2]"
                  />
                  <button
                    type="button"
                    onClick={commitCaptionEdit}
                    className="px-2.5 py-1 rounded-lg bg-[#1865F2] text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingCaptionId(null)}
                    className="px-2 py-1 rounded-lg border border-slate-200 text-[11px] text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onTriggerReplacePhoto(selectedPhoto.id)}
                    className="px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                  >
                    Replace Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetCoverPhoto(selectedPhoto.id)}
                    className="px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 flex items-center gap-1 cursor-pointer"
                  >
                    <Star size={12} className="text-amber-500" />
                    Set as Cover
                  </button>
                  <button
                    type="button"
                    onClick={startCaptionEdit}
                    className="px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                  >
                    Edit Caption
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemovePhoto(selectedPhoto.id)}
                    className="px-3 py-1 rounded-lg border border-rose-200 hover:bg-rose-50 text-[11px] font-semibold text-rose-600 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Videos & 360° Tour */}
      {(showVideos || showTour) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          {showVideos && (
            <div className="space-y-2.5">
              <h4 className="text-[13px] font-bold text-[#0B132B]">Videos</h4>

              <div className="relative flex items-center h-10 px-3 rounded-xl border border-slate-200 bg-white focus-within:border-[#1865F2] shadow-2xs gap-2">
                <Link2 size={14} className="text-slate-400 shrink-0" />
                <input
                  type="url"
                  value={form.videoUrl}
                  onChange={(e) => onChange("videoUrl", e.target.value)}
                  placeholder="Paste Video URL (YouTube, Vimeo, or MP4 link)"
                  className="w-full text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
                {form.videoUrl && (
                  <button
                    type="button"
                    onClick={() => onChange("videoUrl", "")}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer shrink-0"
                    aria-label="Clear video URL"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {uploadedVideo ? (
                <div className="rounded-xl border border-blue-200 p-4 bg-blue-50/50 flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-[#1865F2] text-white flex items-center justify-center shrink-0">
                      <Video size={20} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0B132B] truncate">
                        {uploadedVideo.name}
                      </p>
                      <p className="text-[10px] text-slate-500 font-medium">
                        {uploadedVideo.size} • Ready for buyers
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onRemoveVideo}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                    title="Remove video"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ) : can("video.upload") ? (
                <button
                  type="button"
                  onClick={onTriggerVideoUpload}
                  className="w-full rounded-xl border-2 border-dashed border-slate-200 hover:border-blue-300 p-4 flex flex-col items-center justify-center text-center bg-slate-50/50 hover:bg-blue-50/30 transition-colors cursor-pointer"
                >
                  <Video size={20} className="text-[#1865F2] mb-1" />
                  <span className="text-xs font-bold text-slate-800">Or Upload Video File</span>
                  <span className="text-[10px] text-slate-400 mt-0.5">MP4 or WEBM (Max 20 MB, up to 50s)</span>
                </button>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-400">
                  File upload disabled for your role — use Video URL above.
                </div>
              )}
            </div>
          )}

          {showTour && (
            <div className="space-y-2.5">
              <h4 className="text-[13px] font-bold text-[#0B132B]">360° Virtual Tour</h4>

              <div className="relative flex items-center h-10 px-3 rounded-xl border border-slate-200 bg-white focus-within:border-[#1865F2] shadow-2xs gap-2">
                <Link2 size={14} className="text-slate-400 shrink-0" />
                <input
                  type="url"
                  value={form.tour360Url}
                  onChange={(e) => onChange("tour360Url", e.target.value)}
                  placeholder="Paste 360° Tour / Video URL (Matterport, Kuula, YouTube 360)"
                  className="w-full text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
                {form.tour360Url && (
                  <button
                    type="button"
                    onClick={() => onChange("tour360Url", "")}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer shrink-0"
                    aria-label="Clear 360 tour URL"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-4 flex items-center gap-3 text-left">
                <div className="w-9 h-9 rounded-lg bg-[#EAF2FF] text-[#1865F2] flex items-center justify-center shrink-0">
                  <Sparkles size={18} />
                </div>
                <div className="min-w-0">
                  <span className="block text-xs font-bold text-slate-800">
                    {form.tour360Url.trim() ? "360° Tour Video URL Added" : "Video URL Mode Active"}
                  </span>
                  <span className="block text-[10px] text-slate-500 mt-0.5">
                    {form.tour360Url.trim() ||
                      "Use a 360° tour or walkthrough video URL above. Direct 360° file upload will be added later."}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Extended Media: Floor Plan & Brochure (Step 7 / Review) */}
      {showFloorPlan && (
        <div className="space-y-4 pt-2 border-t border-slate-100">
          <h5 className="text-[13px] font-bold text-[#0B132B]">Floor Plan</h5>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onTriggerFloorPlanUpload}
              className="rounded-xl border-2 border-dashed border-blue-200 p-4 flex flex-col items-center justify-center text-center bg-blue-50/40 hover:bg-blue-50/70 transition-colors cursor-pointer min-h-[110px]"
            >
              <FileText size={22} className="text-[#1865F2] mb-1.5" />
              <span className="text-[11px] font-bold text-[#1865F2]">Upload Floor Plan</span>
              <span className="text-[9px] text-slate-400 mt-0.5">JPG, PNG or PDF</span>
            </button>

            <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50 min-h-[110px] flex flex-col justify-between p-3">
              {uploadedFloorPlan ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[9px] font-bold">
                      Floor Plan Attached
                    </span>
                    <button
                      type="button"
                      onClick={onRemoveFloorPlan}
                      className="w-5 h-5 rounded-full bg-slate-200 hover:bg-rose-500 hover:text-white flex items-center justify-center text-[10px] transition-colors cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                  <p className="text-xs font-bold text-slate-800 truncate">{uploadedFloorPlan.name}</p>
                </>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                  No floor plan uploaded yet
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <button
              type="button"
              onClick={onTriggerBrochureUpload}
              className="rounded-2xl border border-slate-200 p-4 flex items-center gap-3 bg-white hover:bg-blue-50/40 transition-colors cursor-pointer text-left"
            >
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-[#1865F2] flex items-center justify-center font-bold text-lg shrink-0">
                +
              </div>
              <div className="min-w-0">
                <h6 className="text-xs font-bold text-[#0B132B] truncate">
                  {uploadedBrochure ? uploadedBrochure.name : "Brochure (PDF)"}
                </h6>
                <p className="text-[10px] text-slate-400">
                  {uploadedBrochure ? `${uploadedBrochure.size} • Attached` : "Upload PDF Brochure"}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                if (uploadedBrochure?.url) {
                  window.open(uploadedBrochure.url, "_blank", "noopener,noreferrer");
                } else {
                  toast("Please upload a brochure PDF first");
                }
              }}
              className="rounded-2xl border border-slate-200 p-4 flex items-center justify-center bg-white cursor-pointer hover:bg-slate-50 transition-colors"
            >
              <span className="text-xs font-bold text-[#0B132B]">
                {uploadedBrochure ? "View Brochure (PDF)" : "View Brochure"}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
