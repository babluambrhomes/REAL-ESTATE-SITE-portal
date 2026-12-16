"use client";

import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import {
  Briefcase,
  Check,
  CheckCircle2,
  FileText,
  Globe,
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
  const logoInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const [editedSlug, setEditedSlug] = useState<string | null>(null);
  const slugInput = editedSlug ?? form.publicSlug ?? "";
  const [isUpdatingSlug, setIsUpdatingSlug] = useState(false);
  const [newSpec, setNewSpec] = useState("");
  const [newLanguage, setNewLanguage] = useState("");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [previewSubTab, setPreviewSubTab] = useState("About");
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);

  const displayName = form.fullName || "Your Name";
  const rawLogo = form.logoUrl ? resolveSafeAccountImage(form.logoUrl, "") : "";
  const logoSrc = rawLogo && rawLogo !== failedImageUrl ? rawLogo : "";
  const rawAvatar = resolveSafeAccountImage(logoSrc || form.avatarUrl, DEFAULT_AVATAR_URL);
  const avatarSrc = rawAvatar === failedImageUrl ? DEFAULT_AVATAR_URL : rawAvatar;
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
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (file.type && !allowedTypes.includes(file.type.toLowerCase())) {
      toast.error("Only JPG, PNG, or WEBP image files are allowed.");
      return;
    }

    const previousCover = form.coverPhoto;
    const url = URL.createObjectURL(file);
    onChange("coverPhoto", url);
    let replacedCover = false;
    try {
      const formData = new FormData();
      formData.append("cover", file);
      const res = await sellerApi.uploadCover(formData);
      const uploadedUrl =
        res?.data?.coverUrl ??
        res?.data?.coverImage ??
        res?.data?.coverPhoto ??
        res?.data?.url ??
        res?.data?.seller?.coverUrl;
      if (typeof uploadedUrl === "string" && uploadedUrl.trim()) {
        onChange("coverPhoto", resolveSafeAccountImage(uploadedUrl, DEFAULT_COVER_URL));
      } else {
        onChange("coverPhoto", previousCover);
      }
      replacedCover = true;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["seller", "me"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
      ]);
      toast.success("Cover image updated!");
    } catch (err: unknown) {
      onChange("coverPhoto", previousCover);
      replacedCover = true;
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Could not upload cover image to server.";
      toast.error(msg);
    } finally {
      if (replacedCover) {
        setTimeout(() => URL.revokeObjectURL(url), 250);
      }
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (file.type && !allowedTypes.includes(file.type.toLowerCase())) {
      toast.error("Only JPG, PNG, or WEBP image files are allowed.");
      return;
    }

    const previousLogo = form.logoUrl;
    const url = URL.createObjectURL(file);
    onChange("logoUrl", url);
    let replacedLogo = false;
    try {
      const formData = new FormData();
      formData.append("logo", file);
      const res = await sellerApi.uploadLogo(formData);
      const uploadedUrl =
        res?.data?.logoUrl ??
        res?.data?.logo ??
        res?.data?.url ??
        res?.data?.seller?.logoUrl;
      if (typeof uploadedUrl === "string" && uploadedUrl.trim()) {
        onChange("logoUrl", resolveSafeAccountImage(uploadedUrl, ""));
      } else {
        onChange("logoUrl", previousLogo);
      }
      replacedLogo = true;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["seller", "me"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
      ]);
      toast.success("Business logo updated!");
    } catch (err: unknown) {
      onChange("logoUrl", previousLogo);
      replacedLogo = true;
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Could not upload logo to server.";
      toast.error(msg);
    } finally {
      if (replacedLogo) {
        setTimeout(() => URL.revokeObjectURL(url), 250);
      }
    }
  };

  const handleSaveSlug = async () => {
    const cleaned = slugInput
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");

    if (!cleaned) {
      toast.error("Please enter a valid profile URL slug.");
      return;
    }

    setEditedSlug(cleaned);
    setIsUpdatingSlug(true);
    try {
      const res = await sellerApi.updateSlug(cleaned);
      const savedSlug = res?.data?.slug ?? cleaned;
      onChange("publicSlug", savedSlug);
      setEditedSlug(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["seller", "me"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
      ]);
      toast.success("Public profile URL updated!");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Could not update public slug. It may already be taken.";
      toast.error(msg);
    } finally {
      setIsUpdatingSlug(false);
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
            {/* Custom Public Slug */}
            <div className="space-y-1.5">
              <h3 className="text-xs font-bold text-[#0B132B]">Public Profile URL</h3>
              <p className="text-[11px] text-slate-500">
                Customize your shareable Roofin profile link.
              </p>
              <div className="flex items-center gap-2">
                <div className="flex-1 flex items-center h-9 rounded-lg border border-slate-200 bg-slate-50/60 overflow-hidden focus-within:border-[#1865F2] focus-within:bg-white">
                  <span className="px-2.5 text-[11px] text-slate-400 font-medium border-r border-slate-200 bg-slate-100/70 h-full flex items-center gap-1 shrink-0">
                    <Globe size={11} />
                    roofin.in/
                  </span>
                  <input
                    type="text"
                    value={slugInput}
                    onChange={(e) => setEditedSlug(e.target.value)}
                    placeholder="your-agency-name"
                    className="w-full h-full px-2.5 text-xs text-slate-800 bg-transparent focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSaveSlug}
                  disabled={isUpdatingSlug || !slugInput.trim()}
                  className="h-9 px-3.5 rounded-lg bg-[#1865F2] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer shrink-0 transition-colors"
                >
                  {isUpdatingSlug ? "Saving..." : "Save"}
                </button>
              </div>
            </div>

            {/* Business Logo Upload */}
            <div className="space-y-1.5">
              <h3 className="text-xs font-bold text-[#0B132B]">Business / Agency Logo</h3>
              <p className="text-[11px] text-slate-500">
                Upload your square brand logo (PNG, JPG or WEBP, max 2MB).
              </p>
              <div className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50/40">
                <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0 flex items-center justify-center">
                  {logoSrc ? (
                    <Image
                      src={logoSrc}
                      alt="Business Logo"
                      fill
                      unoptimized={isUnoptimizedAccountImage(logoSrc)}
                      sizes="48px"
                      onError={() => setFailedImageUrl(logoSrc)}
                      className="object-cover"
                    />
                  ) : (
                    <ImageIcon size={18} className="text-slate-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] hover:bg-blue-100 text-[#1865F2] text-xs font-bold cursor-pointer transition-colors"
                  >
                    {form.logoUrl ? "Change Logo" : "Upload Logo"}
                  </button>
                  <span className="block text-[10px] text-slate-400 mt-1">
                    Recommended: 400×400px square
                  </span>
                </div>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </div>
            </div>

            {/* Profile Cover */}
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
                accept="image/jpeg,image/png,image/webp"
                onChange={handleCoverUpload}
                className="hidden"
              />
            </div>

            {/* About My Business */}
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

            {/* Specializations */}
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

            {/* Social Profiles */}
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

            {/* Availability & Buyer Contact Visibility */}
            <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/50 p-3.5">
              <h3 className="text-xs font-bold text-[#0B132B]">Visibility &amp; Availability</h3>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-[11.5px] font-semibold text-slate-800 block">
                    Show Contact to Buyers
                  </span>
                  <span className="text-[10.5px] text-slate-500">
                    Allow buyers to see your contact number &amp; email on your public page.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onChange("showContactToBuyers", !form.showContactToBuyers)}
                  aria-label="Toggle show contact to buyers"
                  className={`w-10 h-5 flex items-center rounded-full p-0.5 cursor-pointer transition-colors shrink-0 ${
                    form.showContactToBuyers ? "bg-[#1865F2]" : "bg-slate-300"
                  }`}
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-xs transform transition-transform ${
                      form.showContactToBuyers ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-200/70">
                <div>
                  <span className="text-[11.5px] font-semibold text-slate-800 block">
                    Available for Enquiries
                  </span>
                  <span className="text-[10.5px] text-slate-500">
                    Show as active and accepting new buyer enquiries.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onChange("isAvailable", !form.isAvailable)}
                  aria-label="Toggle available for enquiries"
                  className={`w-10 h-5 flex items-center rounded-full p-0.5 cursor-pointer transition-colors shrink-0 ${
                    form.isAvailable ? "bg-emerald-600" : "bg-slate-300"
                  }`}
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-xs transform transition-transform ${
                      form.isAvailable ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Languages */}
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
                        onError={() => {
                          if (avatarSrc !== DEFAULT_AVATAR_URL) {
                            setFailedImageUrl(avatarSrc);
                          }
                        }}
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
                        {form.headline || form.agencyName || form.professionalType || "Property Consultant"}
                      </span>
                      {slugInput && (
                        <span className="text-[10px] text-[#1865F2] font-medium block truncate">
                          roofin.in/{slugInput}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 border-t border-slate-100">
                  <div className="sm:col-span-7 space-y-1.5 text-[11px] text-slate-600 font-medium">
                    {form.yearsExperience && (
                      <div className="flex items-center gap-1.5">
                        <Briefcase size={12} className="text-[#1865F2]" />
                        <span>{form.yearsExperience} Years Experience</span>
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
                        <ShieldCheck
                          size={10}
                          className={form.showContactToBuyers ? "text-emerald-600 shrink-0" : "text-slate-400 shrink-0"}
                        />
                        <span>
                          {form.showContactToBuyers ? "Direct Contact Enabled" : "Contact Hidden"}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            form.isAvailable ? "bg-emerald-500" : "bg-slate-400"
                          }`}
                        />
                        <span>{form.isAvailable ? "Available for Enquiries" : "Currently Unavailable"}</span>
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