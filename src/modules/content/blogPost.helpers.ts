import type { SellerBlogPost } from "@/modules/seller/seller.api";

export type BlogManagerViewMode = "list" | "create" | "edit" | "drafts" | "details";

export const BLOG_STATUS_BADGES: Record<string, { label: string; style: string }> = {
  PUBLISHED: { label: "Published", style: "bg-[#E8F8F0] text-[#00A35C]" },
  DRAFT: { label: "Draft", style: "bg-amber-50 text-amber-700" },
  ARCHIVED: { label: "Archived", style: "bg-slate-100 text-slate-600" },
};

export const BLOG_CATEGORIES = [
  "Market Trends",
  "Buying Guide",
  "Investment Insights",
  "Area Spotlight",
  "Legal & RERA",
];

export function extractBlogList(res: unknown): SellerBlogPost[] {
  const payload = (res as { data?: SellerBlogPost[] | { data?: SellerBlogPost[] } })?.data;
  if (Array.isArray(payload)) return payload;
  if (payload && !Array.isArray(payload) && Array.isArray(payload.data)) {
    return payload.data;
  }
  return [];
}

export function getBlogApiError(error: unknown, fallback: string): string {
  const apiErr = error as {
    response?: { data?: { message?: string | string[] } };
    message?: string;
  };
  const msg = apiErr?.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(", ");
  return msg || apiErr?.message || fallback;
}
