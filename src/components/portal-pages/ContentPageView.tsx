"use client";

import { useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Copy, ExternalLink, ImageOff, Loader2, PlusCircle } from "lucide-react";
import toast from "react-hot-toast";
import { resolvePropertyImageUrl } from "@/lib/features/property/propertyAdapter";
import { useMyProperties } from "@/lib/features/property/useProperties";
import { usePermissions } from "@/lib/auth/usePermissions";
import { getScopedPortalPath } from "@/lib/auth/access-control";

export default function PortalContentManager() {
  const pathname = usePathname();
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

  return (
    <div className="space-y-6 font-jakarta">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-bold text-[#0B132B]">
            Property Media &amp; Uploaded Assets ({mediaAssets.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Photos and brochures uploaded across your posted properties
          </p>
        </div>
        {can("property.create") && (
          <Link
            href={addNewHref}
            className="self-start sm:self-auto px-4 py-2 rounded-xl bg-[#1865F2] text-white text-xs font-bold hover:bg-blue-700 transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            <PlusCircle size={14} />
            <span>Post Property Media</span>
          </Link>
        )}
      </div>

      {isLoading ? (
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
