"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import {
  Briefcase,
  Check,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  MapPin,
  Plus,
  ShieldCheck,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { sellerApi } from "@/lib/features/seller/sellerApi";
import {
  DEFAULT_AVATAR_URL,
  DEFAULT_COVER_URL,
  isUnoptimizedAccountImage,
  resolveSafeAccountImage,
} from "../helpers";
import type { AccountProfileForm } from "../types";

interface PublicProfileTabProps {
  form: AccountProfileForm;
  canUpdateProfile: boolean;
  isSaving: boolean;
  onChange: <K extends keyof AccountProfileForm>(key: K, value: AccountProfileForm[K]) => void;
  onSaveDraft: () => void;
  onBack: () => void;
  onSaveAndContinue: () => void;
}

export function PublicProfileTab({
  form,
  canUpdateProfile,
  isSaving,
  onChange,
  onSaveDraft,
  onBack,
  onSaveAndContinue,
}: PublicProfileTabProps) {
  const coverInputRef = useRef<HTMLInputElement>(null);
  const [newSpec, setNewSpec] = useState("");
  const [newLanguage, setNewLanguage] = useState("");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [previewSubTab, setPreviewSubTab] = useState("About");

  const displayName = form.fullName || "Your Name";
  const avatarSrc = resolveSafeAccountImage(form.avatarUrl, DEFAULT_AVATAR_URL);
  const coverSrc = resolveSafeAccountImage(form.coverPhoto, DEFAULT_COVER_URL);
  const operatingAreas = [form.primaryLocation, ...form.otherLocations]
    .map((item) => item.trim())
    .filter(Boolean);

  const handleAddSpec = () => {
    const trimmed = newSpec.trim();
    if (!trimmed) return;
    if (form.specializations.length >= 5) {
      toast.error("You can add up to 5 specializations.");
      return;
    }
    if (!form.specializations.includes(trimmed)) {
      onChange("specializations", [...form.specializations, trimmed]);
    }
    setNewSpec("");
  };

  const handleAddLanguage = () => {
    const trimmed = newLanguage.trim();
    if (!trimmed) return;
    if (!form.languages.includes(trimmed)) {
      onChange("languages", [...form.languages, trimmed]);
    }
    setNewLanguage("");
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    const url = URL.createObjectURL(file);
    onChange("coverPhoto", url);
    try {
      const formData = new FormData();
      formData.append("cover", file);
      const res = await sellerApi.uploadCover(formData);
      const uploadedUrl =
        res?.data?.coverUrl ?? res?.data?.coverImage ?? res?.data?.coverPhoto ?? res?.data?.url;
      if (typeof uploadedUrl === "string" && uploadedUrl.trim()) {
        onChange("coverPhoto", uploadedUrl);
      }
      toast.success("Cover image updated!");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Could not upload cover image to server.";
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
        <div>
          <h2 className="text-[20px] sm:text-[22px] font-bold text-[#0B132B]">
            5. Public Profile
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Preview and manage how your professional profile appears to buyers on Roofin.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start text-xs">
          {/* Left Controls */}
          <div className="lg:col-span-5 space-y-4">
            <div className="space-y-1.5">
              <h3 className="text-xs font-bold text-[#0B132B]">Profile Cover</h3>
              <p className="text-[11px] text-slate-500">
                Add a cover image to make your public profile stand out.
              </p>
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="w-full rounded-lg border border-dashed border-[#93C5FD] bg-[#EFF6FF] p-6 text-center cursor-pointer hover:bg-blue-50/80 transition-colors flex flex-col items-center justify-center gap-1.5"
              >
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-[#1865F2]">
                  <ImageIcon size={18} />
                </div>
                <span className="text-xs font-bold text-[#1865F2]">Upload Cover Image</span>
                <span className="text-[10px] text-slate-500">
                  JPG, PNG or WEBP (Recommended 1920×276px)
                </span>
              </button>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                onChange={handleCoverUpload}
                className="hidden"
              />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xs font-bold text-[#0B132B]">About My Business</h3>
              <textarea
                rows={4}
                maxLength={500}
                value={form.aboutPublicBusiness}
                onChange={(e) => onChange("aboutPublicBusiness", e.target.value)}
                placeholder="Introduce yourself, your agency, and the neighborhoods you specialize in..."
                className="w-full p-3 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white resize-none leading-relaxed"
              />
              <span className="block text-right text-[10.5px] text-slate-400">
                {form.aboutPublicBusiness.length}/500 characters
              </span>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xs font-bold text-[#0B132B]">Specializations</h3>
              <p className="text-[11px] text-slate-500">
                Add up to 5 specializations to highlight on your profile.
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newSpec}
                  onChange={(e) => setNewSpec(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddSpec();
                    }
                  }}
                  placeholder="e.g. Luxury Villas"
                  className="flex-1 h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#1865F2]"
                />
                <button
                  type="button"
                  onClick={handleAddSpec}
                  className="h-9 px-3 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[#1865F2] text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={12} /> Add
                </button>
              </div>
              {form.specializations.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {form.specializations.map((spec) => (
                    <span
                      key={spec}
                      className="px-2.5 py-1 rounded-md bg-[#EFF6FF] border border-[#BFDBFE] text-[#1865F2] text-[11px] font-semibold flex items-center gap-1.5"
                    >
                      <span>{spec}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onChange(
                            "specializations",
                            form.specializations.filter((item) => item !== spec)
                          )
                        }
                        className="hover:text-blue-800 cursor-pointer"
                      >
                        <X size={11} strokeWidth={2.5} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold text-[#0B132B]">Social Profiles (Optional)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="url"
                  placeholder="LinkedIn Profile URL"
                  value={form.linkedinUrl}
                  onChange={(e) => onChange("linkedinUrl", e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white"
                />
                <input
                  type="url"
                  placeholder="YouTube Channel URL"
                  value={form.youtubeUrl}
                  onChange={(e) => onChange("youtubeUrl", e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white"
                />
                <input
                  type="url"
                  placeholder="Instagram Profile URL"
                  value={form.instagramUrl}
                  onChange={(e) => onChange("instagramUrl", e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white"
                />
                <input
                  type="url"
                  placeholder="Facebook Profile URL"
                  value={form.facebookUrl}
                  onChange={(e) => onChange("facebookUrl", e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] bg-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xs font-bold text-[#0B132B]">Languages</h3>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newLanguage}
                  onChange={(e) => setNewLanguage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddLanguage();
                    }
                  }}
                  placeholder="e.g. English, Hindi"
                  className="flex-1 h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#1865F2]"
                />
                <button
                  type="button"
                  onClick={handleAddLanguage}
                  className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={12} /> Add
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {form.languages.map((lang) => (
                  <span
                    key={lang}
                    className="px-2.5 py-1 rounded-md bg-[#EFF6FF] border border-[#BFDBFE] text-[#1865F2] text-[11px] font-semibold flex items-center gap-1.5"
                  >
                    <span>{lang}</span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange(
                          "languages",
                          form.languages.filter((item) => item !== lang)
                        )
                      }
                      className="hover:text-blue-800 cursor-pointer"
                    >
                      <X size={11} strokeWidth={2.5} />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Live Profile Preview */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-[#0B132B]">Profile Preview</h3>
                <p className="text-[10.5px] text-slate-500">
                  Live preview of how buyers see your profile on Roofin.
                </p>
              </div>
              <div className="flex items-center p-0.5 rounded-lg border border-slate-200 bg-slate-50/70">
                <button
                  type="button"
                  onClick={() => setPreviewDevice("desktop")}
                  className={`px-3 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                    previewDevice === "desktop"
                      ? "bg-[#1865F2] text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Desktop View
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice("mobile")}
                  className={`px-3 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                    previewDevice === "mobile"
                      ? "bg-[#1865F2] text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Mobile View
                </button>
              </div>
            </div>

            <div
              className={`rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs text-xs transition-all ${
                previewDevice === "mobile"
                  ? "max-w-[340px] mx-auto border-2 border-slate-700 shadow-lg"
                  : ""
              }`}
            >
              <div className="relative h-28 sm:h-32 w-full bg-slate-100 overflow-hidden">
                <Image
                  src={coverSrc}
                  alt="Profile Cover"
                  fill
                  unoptimized={isUnoptimizedAccountImage(coverSrc)}
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  className="object-cover"
                />
              </div>

              <div className="p-4 space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 -mt-10 relative">
                  <div className="flex items-end gap-3 min-w-0">
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden border-2 border-white shadow-xs shrink-0 bg-white">
                      <Image
                        src={avatarSrc}
                        alt={displayName}
                        fill
                        unoptimized={isUnoptimizedAccountImage(avatarSrc)}
                        sizes="64px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 pb-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900 text-sm truncate">
                          {displayName}
                        </span>
                        <CheckCircle2
                          size={13}
                          className="text-[#1865F2] fill-[#1865F2] text-white shrink-0"
                        />
                      </div>
                      <span className="text-[11px] text-slate-500 block truncate">
                        {form.agencyName || form.professionalType || "Property Consultant"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 border-t border-slate-100">
                  <div className="sm:col-span-7 space-y-1.5 text-[11px] text-slate-600 font-medium">
                    {form.yearsExperience && (
                      <div className="flex items-center gap-1.5">
                        <Briefcase size={12} className="text-[#1865F2]" />
                        <span>{form.yearsExperience} Experience</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1.5">
                      <MapPin size={12} className="text-[#1865F2]" />
                      <span className="truncate">
                        Operating in:{" "}
                        {operatingAreas.length > 0 ? operatingAreas.join(", ") : "Noida / NCR"}
                      </span>
                    </div>
                    {form.languages.length > 0 && (
                      <p className="text-[10.5px] text-slate-500">
                        Languages: {form.languages.join(", ")}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-5 rounded-lg border border-slate-200 bg-slate-50/60 p-2.5 space-y-1.5">
                    <span className="text-[9.5px] font-bold text-slate-500 uppercase tracking-wide block">
                      Trust Indicators
                    </span>
                    <div className="grid grid-cols-1 gap-1 text-[10px] text-slate-600 font-medium">
                      <div className="flex items-center gap-1">
                        <Check size={10} className="text-emerald-600 shrink-0" strokeWidth={3} />
                        <span>{form.reraNumber ? `RERA: ${form.reraNumber}` : "Profile Verified"}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <ShieldCheck size={10} className="text-emerald-600 shrink-0" />
                        <span>Direct Contact Enabled</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 border-b border-slate-200 text-xs font-semibold pt-1">
                  {["Overview", "About", "Specializations"].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setPreviewSubTab(t)}
                      className={`pb-2 border-b-2 text-[11px] transition-colors cursor-pointer ${
                        previewSubTab === t
                          ? "border-[#1865F2] text-[#1865F2] font-bold"
                          : "border-transparent text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <div className="text-[11px] text-slate-600 leading-relaxed space-y-2">
                  <span className="font-bold text-slate-900 block text-xs">
                    About {displayName}
                  </span>
                  <p>
                    {form.aboutPublicBusiness ||
                      form.aboutBusiness ||
                      "Add your business introduction on the left to preview how buyers will read about your services."}
                  </p>
                  {form.specializations.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {form.specializations.map((spec) => (
                        <span
                          key={spec}
                          className="px-2 py-0.5 rounded bg-blue-50 text-[#1865F2] text-[10px] font-semibold"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-1">
        <button
          type="button"
          onClick={onBack}
          className="px-6 py-2.5 rounded-lg bg-[#F1F5F9] hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer w-full sm:w-auto"
        >
          ← Back
        </button>

        {canUpdateProfile && (
          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onSaveDraft}
              disabled={isSaving}
              className="px-5 py-2.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] hover:bg-blue-100 text-[#1865F2] font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer flex-1 sm:flex-none"
            >
              <FileText size={13} />
              <span>Save Draft</span>
            </button>

            <button
              type="button"
              onClick={onSaveAndContinue}
              disabled={isSaving}
              className="px-6 py-2.5 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer flex-1 sm:flex-none disabled:opacity-60"
            >
              <span>{isSaving ? "Saving..." : "Save & Continue →"}</span>
            </button>
          </div>
        )}
      </div>

      <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden pt-0.5">
        <div className="w-[83%] h-full bg-[#1865F2] rounded-full" />
      </div>
    </div>
  );
}
