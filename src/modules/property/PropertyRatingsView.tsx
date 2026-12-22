"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Star,
  Search,
  MessageSquare,
  ThumbsUp,
  Reply,
  AlertTriangle,
  ArrowRight,
  Send,
} from "lucide-react";
import { useMyProperties } from "@/modules/property/property.hooks";
import {
  formatPriceInr,
  isUnoptimizedPropertyImage,
  resolvePropertyImageUrl,
} from "@/modules/property/property.helpers";
import { crmApi, type ApiEnquiry } from "@/modules/crm/crm.api";
import { usePermissions } from "@/helpers/usePermissions";
import { useAppSelector } from "@/store/hooks";
import {
  DEFAULT_AVATAR_URL,
  resolveSafeAccountImage,
} from "@/modules/account/account.helpers";
import toast from "react-hot-toast";

interface DerivedReviewItem {
  id: string;
  author: string;
  initials: string;
  rating: number;
  dateLabel: string;
  text: string;
  reply?: string;
  avatarBg: string;
}

const AVATAR_BG_LIST = [
  "bg-[#8B5CF6]",
  "bg-[#9F1239]",
  "bg-[#10B981]",
  "bg-[#1865F2]",
  "bg-[#D97706]",
];

export function PropertyRatingsView({
  mode = "property",
}: {
  mode?: "property" | "seller";
}) {
  const { can } = usePermissions();
  const user = useAppSelector((s) => s.auth.user);
  const queryClient = useQueryClient();
  const { data: properties = [] } = useMyProperties();

  const sellerName =
    [user?.person?.firstName, user?.person?.lastName].filter(Boolean).join(" ") ||
    user?.email?.split("@")[0] ||
    "Roofin Seller";
  const sellerAvatar = resolveSafeAccountImage(user?.person?.avatarUrl, DEFAULT_AVATAR_URL);

  const [selectedPropertyIdState, setSelectedPropertyIdState] = useState("");
  const [searchReviews, setSearchReviews] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  const activeProperty = useMemo(() => {
    if (selectedPropertyIdState) {
      const found = properties.find((p) => p.id === selectedPropertyIdState);
      if (found) return found;
    }
    return properties[0] ?? null;
  }, [properties, selectedPropertyIdState]);

  const { data: enquiries = [] } = useQuery<ApiEnquiry[]>({
    queryKey: ["property-ratings-enquiries"],
    enabled: can("lead.read"),
    queryFn: async () => {
      const res = await crmApi.getEnquiries({ limit: 50 }).catch(() => null);
      const raw = res?.data;
      if (Array.isArray(raw)) return raw;
      if (raw && Array.isArray(raw.data)) return raw.data;
      return [];
    },
  });

  const reviews = useMemo<DerivedReviewItem[]>(() => {
    const matching = activeProperty
      ? enquiries.filter(
          (e) =>
            !e.property?.id ||
            e.property.id === activeProperty.id ||
            e.property.title === activeProperty.title
        )
      : enquiries;

    return matching
      .filter((e) => Boolean(e.message || e.comment))
      .map((e, idx) => {
        const name = e.name || "Verified Buyer";
        const initials =
          name
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map((p) => p[0]?.toUpperCase() ?? "")
            .join("") || "VB";
        const hasFollowUpOrConverted =
          e.status === "CONVERTED" ||
          e.status === "SITE_VISIT" ||
          (e.followUps?.length ?? 0) > 0;
        const rating = e.status === "NOT_RESPOND" ? 3 : hasFollowUpOrConverted ? 5 : 4;
        const commentLines = (e.comment || "")
          .split(/\r?\n|\|/)
          .map((s) => s.trim())
          .filter(Boolean);
        const replyLine = commentLines.find((c) => c.toLowerCase().startsWith("reply:"));

        return {
          id: e.id,
          author: name,
          initials,
          rating,
          dateLabel: e.createdAt
            ? new Date(e.createdAt).toLocaleString("en-IN", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })
            : "Recent",
          text:
            e.message?.trim() ||
            commentLines.find((c) => !c.toLowerCase().startsWith("reply:")) ||
            "Buyer expressed interest and shared feedback on this property.",
          reply: replyLine ? replyLine.replace(/^reply:\s*/i, "") : undefined,
          avatarBg: AVATAR_BG_LIST[idx % AVATAR_BG_LIST.length],
        };
      });
  }, [enquiries, activeProperty]);

  const filteredReviews = useMemo(() => {
    const q = searchReviews.trim().toLowerCase();
    if (!q) return reviews;
    return reviews.filter(
      (r) =>
        r.author.toLowerCase().includes(q) || r.text.toLowerCase().includes(q)
    );
  }, [reviews, searchReviews]);

  const displayedReviews = showAll ? filteredReviews : filteredReviews.slice(0, 5);

  const summary = useMemo(() => {
    const total = reviews.length;
    if (total === 0) {
      return {
        avg: "0.0",
        label: "NO RATINGS YET",
        positivePct: 0,
        awaitingReply: 0,
        reported: 0,
        responseRate: 0,
        stars: [0, 0, 0, 0, 0],
      };
    }
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    const avg = (sum / total).toFixed(1);
    const positive = reviews.filter((r) => r.rating >= 4).length;
    const replied = reviews.filter((r) => Boolean(r.reply)).length;
    const starCounts = [5, 4, 3, 2, 1].map((s) =>
      Math.round((reviews.filter((r) => r.rating === s).length / total) * 100)
    );
    return {
      avg,
      label: Number(avg) >= 4 ? "GOOD RATING" : "AVERAGE RATING",
      positivePct: Math.round((positive / total) * 100),
      awaitingReply: total - replied,
      reported: 0,
      responseRate: Math.round((replied / total) * 100),
      stars: starCounts,
    };
  }, [reviews]);

  const handleSubmitReply = async (reviewId: string) => {
    if (!replyDraft.trim() || !can("lead.update")) return;
    setSendingReply(true);
    try {
      await crmApi.updateEnquiryComment(reviewId, `Reply: ${replyDraft.trim()}`);
      await queryClient.invalidateQueries({ queryKey: ["property-ratings-enquiries"] });
      setReplyTargetId(null);
      setReplyDraft("");
      toast.success("Reply posted!");
    } catch {
      toast.error("Could not post reply.");
    } finally {
      setSendingReply(false);
    }
  };

  const propImg = resolvePropertyImageUrl(
    activeProperty?.featuredImage,
    "/images/properties/tower-popular-figma.jpg"
  );
  const propPrice = activeProperty?.minPrice
    ? formatPriceInr(Number(activeProperty.minPrice))
    : "Price on request";

  return (
    <div className="space-y-4 font-jakarta pb-10">
      {/* Page Title Card */}
      <div className="bg-white rounded-2xl border border-slate-100 px-6 py-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        <h1 className="text-[22px] font-bold text-[#0B132B]">
          Ratings &amp; Reviews
        </h1>
        <p className="text-[12px] text-slate-500 mt-0.5">
          Understand how your property is performing, identify bottlenecks and get AI-powered suggestions to improve results.
        </p>
      </div>

      {/* Selected Property / Seller & Search Row */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {mode === "seller" ? (
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative w-12 h-12 rounded-full overflow-hidden border border-slate-200 shrink-0 bg-slate-100">
              <Image
                src={sellerAvatar}
                alt={sellerName}
                fill
                unoptimized
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="text-[14px] font-bold text-[#0B132B] truncate">
                {sellerName}
              </div>
              <div className="text-[11px] text-slate-400">
                Seller/Property Professional
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-20 h-14 rounded-xl overflow-hidden border border-slate-200 shrink-0">
              <Image
                src={propImg}
                alt={activeProperty?.title || "Property"}
                fill
                unoptimized={isUnoptimizedPropertyImage(propImg)}
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              {properties.length > 0 ? (
                <select
                  value={activeProperty?.id || ""}
                  onChange={(e) => setSelectedPropertyIdState(e.target.value)}
                  className="text-[14px] font-bold text-[#0B132B] bg-transparent focus:outline-none cursor-pointer max-w-[260px] truncate"
                >
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="text-[14px] font-bold text-[#0B132B]">No Listed Properties</div>
              )}
              <div className="text-[11px] text-slate-400">
                {activeProperty?.propertyType || "Property"} • {activeProperty?.city || "—"}
              </div>
              <div className="text-[13px] font-extrabold text-[#0B132B] mt-0.5">
                {propPrice}
              </div>
            </div>
          </div>
        )}

        <div className="relative w-full sm:w-72">
          <Search
            size={14}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchReviews}
            onChange={(e) => setSearchReviews(e.target.value)}
            placeholder="Search Reviews...."
            className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 text-[12px] text-[#0B132B] placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2]"
          />
        </div>
      </div>

      {/* Main 2-Column Ratings Breakdown + Reviews List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Rating Score + Insights */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-5 text-center">
            <div>
              <div className="text-[36px] font-extrabold text-[#1865F2] leading-none">
                {summary.avg}
                <span className="text-[16px] font-medium text-[#0B132B]">/5</span>
              </div>
              <div className="flex items-center justify-center gap-1 mt-2">
                {[1, 2, 3, 4, 5].map((starIdx) => (
                  <Star
                    key={starIdx}
                    size={20}
                    className={
                      starIdx <= Math.round(Number(summary.avg))
                        ? "text-amber-400 fill-amber-400"
                        : "text-slate-200"
                    }
                  />
                ))}
              </div>
              <div className="text-[12px] font-bold text-slate-600 mt-2">
                {summary.label}
              </div>
              <div className="text-[11px] text-slate-400">
                ({reviews.length} Total Reviews)
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              {[5, 4, 3, 2, 1].map((starNum, idx) => (
                <div key={starNum} className="flex items-center gap-3 text-[11px]">
                  <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#1865F2]"
                      style={{ width: `${summary.stars[idx]}%` }}
                    />
                  </div>
                  <span className="w-10 text-right font-medium text-slate-500">
                    {starNum} star
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
            <h2 className="text-[14px] font-bold text-[#0B132B]">Review Insights</h2>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-[#F8FAFF] border border-slate-100 flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
                  <MessageSquare size={15} />
                </span>
                <div>
                  <div className="text-[15px] font-extrabold text-[#1865F2]">
                    {reviews.length}
                  </div>
                  <div className="text-[10px] text-slate-500">Total Reviews</div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#F8FAFF] border border-slate-100 flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-[#E6F9F1] text-[#10B981] flex items-center justify-center shrink-0">
                  <ThumbsUp size={15} />
                </span>
                <div>
                  <div className="text-[15px] font-extrabold text-[#10B981]">
                    {summary.positivePct}%
                  </div>
                  <div className="text-[10px] text-slate-500">Positive Review</div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#F8FAFF] border border-slate-100 flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-[#F3E8FF] text-[#8B5CF6] flex items-center justify-center shrink-0">
                  <Reply size={15} />
                </span>
                <div>
                  <div className="text-[15px] font-extrabold text-[#8B5CF6]">
                    {summary.awaitingReply}
                  </div>
                  <div className="text-[10px] text-slate-500">Awaiting Reply</div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#F8FAFF] border border-slate-100 flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-[#FFE4E6] text-[#E11D48] flex items-center justify-center shrink-0">
                  <AlertTriangle size={15} />
                </span>
                <div>
                  <div className="text-[15px] font-extrabold text-[#E11D48]">
                    {summary.reported}
                  </div>
                  <div className="text-[10px] text-slate-500">Reported Review</div>
                </div>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-bold text-[#0B132B]">Response Rate</span>
                <span className="font-bold text-[#0B132B]">{summary.responseRate}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#1865F2] transition-all"
                  style={{ width: `${summary.responseRate}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: ALL Reviews Feed */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-[#1865F2]">
              ALL Reviews ({filteredReviews.length})
            </h2>
            {filteredReviews.length > 5 && (
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="text-[12px] font-semibold text-[#1865F2] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{showAll ? "Show Less" : "View All"}</span>
                <ArrowRight size={13} />
              </button>
            )}
          </div>

          {displayedReviews.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
              No buyer feedback or reviews found for this property yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto pr-1">
              {displayedReviews.map((rev) => (
                <div key={rev.id} className="py-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-10 h-10 rounded-full text-white font-bold text-xs flex items-center justify-center shrink-0 ${rev.avatarBg}`}
                      >
                        {rev.initials}
                      </span>
                      <div>
                        <div className="text-[13.5px] font-bold text-[#0B132B]">
                          {rev.author}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((sIdx) => (
                              <Star
                                key={sIdx}
                                size={12}
                                className={
                                  sIdx <= rev.rating
                                    ? "text-amber-400 fill-amber-400"
                                    : "text-slate-200"
                                }
                              />
                            ))}
                          </div>
                          <span className="text-[10.5px] text-slate-400">{rev.dateLabel}</span>
                        </div>
                      </div>
                    </div>

                    {can("lead.update") && (
                      <button
                        type="button"
                        onClick={() => {
                          setReplyTargetId((prev) => (prev === rev.id ? null : rev.id));
                          setReplyDraft(rev.reply || "");
                        }}
                        className="text-[11px] font-semibold text-[#1865F2] hover:underline cursor-pointer"
                      >
                        {rev.reply ? "Edit Reply" : "Reply"}
                      </button>
                    )}
                  </div>

                  <p className="text-[12px] text-[#0B132B] leading-relaxed pl-13">
                    {rev.text}
                  </p>

                  {rev.reply && replyTargetId !== rev.id && (
                    <div className="ml-13 p-2.5 rounded-xl bg-[#F4F8FF] border border-[#E4EDFF] text-[11.5px] text-slate-700">
                      <span className="font-bold text-[#1865F2] mr-1">Your Reply:</span>
                      {rev.reply}
                    </div>
                  )}

                  {replyTargetId === rev.id && (
                    <div className="ml-13 flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={replyDraft}
                        onChange={(e) => setReplyDraft(e.target.value)}
                        placeholder="Write a public response..."
                        className="flex-1 h-8 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#1865F2]"
                      />
                      <button
                        type="button"
                        disabled={sendingReply}
                        onClick={() => void handleSubmitReply(rev.id)}
                        className="h-8 px-3 rounded-lg bg-[#1865F2] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                      >
                        <Send size={11} />
                        <span>Send</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
