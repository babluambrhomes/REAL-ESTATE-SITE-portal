"use client";

import { Suspense, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Building2,
  Copy,
  ExternalLink,
  FileText,
  HelpCircle,
  Image as ImageIcon,
  ImageOff,
  Loader2,
  MessageSquareText,
  PlusCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageLoader } from "@/components/ui/PageLoader";
import { getScopedPortalPath } from "@/helpers/accessControl";
import { usePermissions } from "@/helpers/usePermissions";
import { resolvePropertyImageUrl } from "@/modules/property/property.helpers";
import { useMyProperties } from "@/modules/property/property.hooks";
import { BuyerQuestionsManager } from "@/modules/content/BuyerQuestionsManager";
import { PropertyFaqsManager } from "@/modules/content/PropertyFaqsManager";
import {
  SellerBlogPostsManager,
  type BlogManagerViewMode,
} from "@/modules/content/SellerBlogPostsManager";
import { SellerFaqsManager } from "@/modules/content/SellerFaqsManager";

type ContentTab =
  | "media"
  | "blogs"
  | "blog-details"
  | "create-blog"
  | "edit-blog"
  | "drafts"
  | "faqs"
  | "property-faqs"
  | "questions";

function resolveContentTab(rawTab: string | null): ContentTab {
  if (
    rawTab === "blogs" ||
    rawTab === "blog-details" ||
    rawTab === "create-blog" ||
    rawTab === "edit-blog" ||
    rawTab === "drafts" ||
    rawTab === "faqs" ||
    rawTab === "property-faqs" ||
    rawTab === "questions"
  ) {
    return rawTab;
  }
  return "media";
}

function ContentManagerInner() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = resolveContentTab(searchParams.get("tab"));

  const { userScope, can } = usePermissions();
  const { data: properties = [], isLoading } = useMyProperties();

  const mediaAssets = useMemo(() => {
    const items: Array<{
      id: string;
      propertyTitle: string;
      city: string;
      url: string;
      mediaType: string;
    }> = [];
    const seen = new Set<string>();

    for (const prop of properties) {
      const candidateUrls: string[] = [];
      if (prop.featuredImage) candidateUrls.push(prop.featuredImage);
      for (const img of prop.variant?.images ?? []) {
        if (img.url) candidateUrls.push(img.url);
      }
      for (const v of prop.variants ?? []) {
        for (const img of v.images ?? []) {
          if (img.url) candidateUrls.push(img.url);
        }
      }

      for (const rawUrl of candidateUrls) {
        const url = resolvePropertyImageUrl(rawUrl, "");
        if (!url) continue;
        const dedupeKey = `${prop.id}::${url}`;
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);
        items.push({
          id: dedupeKey,
          propertyTitle: prop.title,
          city: prop.city || "Listed Property",
          url,
          mediaType: rawUrl === prop.featuredImage ? "Featured Photo" : "Gallery Image",
        });
      }
    }
    return items;
  }, [properties]);

  const addNewHref = getScopedPortalPath(pathname, userScope, "/property/add-new");

  const handleCopyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Media URL copied to clipboard!");
    } catch {
      toast.error("Could not copy URL.");
    }
  };

  const switchTab = (tab: ContentTab) => {
    router.replace(`${pathname}?tab=${tab}`, { scroll: false });
  };

  const isBlogTab =
    activeTab === "blogs" ||
    activeTab === "blog-details" ||
    activeTab === "create-blog" ||
    activeTab === "edit-blog" ||
    activeTab === "drafts";

  const blogInitialMode: BlogManagerViewMode =
    activeTab === "create-blog"
      ? "create"
      : activeTab === "edit-blog"
        ? "edit"
        : activeTab === "blog-details"
          ? "details"
          : activeTab === "drafts"
            ? "drafts"
            : "list";

  return (
    <div className="space-y-6 font-jakarta pb-12 antialiased">
      {!(activeTab === "create-blog" || activeTab === "edit-blog") && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-[20px] sm:text-[22px] font-bold text-[#0B132B]">
                Content &amp; Assets Manager
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage your uploaded property media, blog articles, FAQs, and buyer Q&amp;A
              </p>
            </div>
            {activeTab === "media" && can("property.create") && (
              <Link
                href={addNewHref}
                className="self-start sm:self-auto px-4 py-2 rounded-xl bg-[#1865F2] text-white text-xs font-bold hover:bg-blue-700 transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <PlusCircle size={14} />
                <span>Post Property Media</span>
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => switchTab("media")}
              className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 border transition-colors cursor-pointer ${
                activeTab === "media"
                  ? "bg-[#EAF2FF] border-[#1865F2] text-[#1865F2]"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <ImageIcon size={14} />
              <span>Property Media ({mediaAssets.length})</span>
            </button>

            {can("sellerProfile.read") && (
              <>
                <button
                  type="button"
                  onClick={() => switchTab("blogs")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 border transition-colors cursor-pointer ${
                    isBlogTab
                      ? "bg-[#EAF2FF] border-[#1865F2] text-[#1865F2]"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <FileText size={14} />
                  <span>Blog Posts</span>
                </button>

                <button
                  type="button"
                  onClick={() => switchTab("faqs")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 border transition-colors cursor-pointer ${
                    activeTab === "faqs"
                      ? "bg-[#EAF2FF] border-[#1865F2] text-[#1865F2]"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <HelpCircle size={14} />
                  <span>Seller FAQs</span>
                </button>

                <button
                  type="button"
                  onClick={() => switchTab("property-faqs")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 border transition-colors cursor-pointer ${
                    activeTab === "property-faqs"
                      ? "bg-[#EAF2FF] border-[#1865F2] text-[#1865F2]"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Building2 size={14} />
                  <span>Property FAQs</span>
                </button>

                <button
                  type="button"
                  onClick={() => switchTab("questions")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 border transition-colors cursor-pointer ${
                    activeTab === "questions"
                      ? "bg-[#EAF2FF] border-[#1865F2] text-[#1865F2]"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <MessageSquareText size={14} />
                  <span>Buyer Questions</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {activeTab === "faqs" ? (
        <SellerFaqsManager />
      ) : activeTab === "property-faqs" ? (
        <PropertyFaqsManager />
      ) : activeTab === "questions" ? (
        <BuyerQuestionsManager />
      ) : isBlogTab ? (
        <SellerBlogPostsManager
          key={blogInitialMode}
          initialMode={blogInitialMode}
          onModeChange={(nextMode) => {
            if (nextMode === "create") switchTab("create-blog");
            else if (nextMode === "edit") switchTab("edit-blog");
            else if (nextMode === "drafts") switchTab("drafts");
            else if (nextMode === "details") switchTab("blog-details");
            else switchTab("blogs");
          }}
        />
      ) : isLoading ? (
        <div className="py-12 flex items-center justify-center text-slate-500 gap-2 text-xs">
          <Loader2 size={18} className="animate-spin text-[#1865F2]" />
          <span>Loading property media...</span>
        </div>
      ) : mediaAssets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
          <ImageOff size={28} className="mx-auto text-slate-300" />
          <h4 className="text-sm font-bold text-[#0B132B]">No uploaded media assets yet</h4>
          <p className="text-xs text-slate-500">
            Upload images when posting or editing a property to manage them here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {mediaAssets.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="relative w-full h-40 bg-slate-100">
                  <Image
                    src={item.url}
                    alt={item.propertyTitle}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                    unoptimized
                  />
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold bg-black/60 text-white backdrop-blur-xs">
                    {item.mediaType}
                  </span>
                </div>
                <div className="p-4">
                  <h4 className="text-sm font-bold text-[#0B132B] truncate">
                    {item.propertyTitle}
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-1 truncate">{item.city}</p>
                </div>
              </div>
              <div className="p-4 pt-0 flex items-center gap-2">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2 rounded-xl bg-[#EAF2FF] hover:bg-blue-100 text-[#1865F2] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ExternalLink size={13} />
                  <span>Open Original</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopyUrl(item.url)}
                  className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                  title="Copy URL"
                >
                  <Copy size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ContentPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading content manager..." />}>
      <ContentManagerInner />
    </Suspense>
  );
}
