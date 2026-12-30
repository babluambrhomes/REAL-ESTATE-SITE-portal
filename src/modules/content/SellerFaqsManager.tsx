"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Edit3,
  ExternalLink,
  HelpCircle,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import { ConfirmDeleteModal } from "@/components/ui/ConfirmDeleteModal";
import { sellerApi, type SellerFaq } from "@/modules/seller/seller.api";
import {
  getApiErrorMessage as getFaqApiError,
  validateWithToast,
} from "@/helpers";
import { sellerFaqSchema } from "./content.schema";
import { usePermissions } from "@/helpers/usePermissions";
import { useAppSelector } from "@/store/hooks";
import {
  DEFAULT_AVATAR_URL,
  resolveSafeAccountImage,
} from "@/modules/account/account.helpers";

function extractFaqList(res: unknown): SellerFaq[] {
  const payload = (res as { data?: SellerFaq[] | { data?: SellerFaq[] } })?.data;
  if (Array.isArray(payload)) return payload;
  if (payload && !Array.isArray(payload) && Array.isArray(payload.data)) {
    return payload.data;
  }
  return [];
}

const SUGGESTED_SELLER_FAQS = [
  "Is parking available?",
  "What is the carpet Area ?",
  "Do you charge brokerage?",
  "Are site visits free of cost?",
];

export function SellerFaqsManager({
  showStandaloneHeader = false,
}: {
  showStandaloneHeader?: boolean;
}) {
  const queryClient = useQueryClient();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const user = useAppSelector((s) => s.auth.user);
  const workspaceId = useAppSelector((s) => s.workspace.selectedWorkspaceId);
  const { can, userScope } = usePermissions();
  const scopePrefix = userScope === "ORGANIZATION" ? "/organization" : "/seller";
  const hasFaqManage = can("faq.manage");
  const canEditFaqs = hasFaqManage || can("sellerProfile.update");

  const sellerName =
    [user?.person?.firstName, user?.person?.lastName].filter(Boolean).join(" ") ||
    user?.email?.split("@")[0] ||
    "Roofin Seller";
  const sellerAvatar = resolveSafeAccountImage(user?.person?.avatarUrl, DEFAULT_AVATAR_URL);

  const [editingFaq, setEditingFaq] = useState<SellerFaq | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [showAllOnWebsite, setShowAllOnWebsite] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const faqsQuery = useQuery<SellerFaq[]>({
    queryKey: ["seller", "faqs", workspaceId ?? "individual"],
    enabled: isAuthenticated && can("sellerProfile.read"),
    queryFn: async () => {
      const res = await sellerApi.listMyFaqs();
      return extractFaqList(res).sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
    },
  });

  const faqs = faqsQuery.data ?? [];

  const resetForm = () => {
    setEditingFaq(null);
    setQuestion("");
    setAnswer("");
    setIsActive(true);
  };

  const handleEditFaq = (faq: SellerFaq) => {
    setEditingFaq(faq);
    setQuestion(faq.question);
    setAnswer(faq.answer);
    setIsActive(Boolean(faq.isActive));
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditFaqs) {
      toast.error("You do not have permission to update FAQs.");
      return;
    }
    const valid = validateWithToast(sellerFaqSchema, {
      question,
      answer,
      displayOrder: editingFaq ? editingFaq.displayOrder ?? 1 : faqs.length + 1,
      isActive,
    });
    if (!valid) return;

    setSaving(true);
    try {
      if (editingFaq) {
        await sellerApi.updateMyFaq(editingFaq.id, valid);
        toast.success("FAQ updated successfully!");
      } else {
        await sellerApi.createMyFaq({
          ...valid,
          displayOrder: valid.displayOrder ?? faqs.length + 1,
          isActive: valid.isActive ?? isActive,
        });
        toast.success("FAQ added to your public profile!");
      }
      resetForm();
      await queryClient.invalidateQueries({ queryKey: ["seller", "faqs"] });
    } catch (err) {
      toast.error(getFaqApiError(err, "Could not save FAQ."));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (faq: SellerFaq) => {
    if (!canEditFaqs) return;
    setBusyId(faq.id);
    try {
      await sellerApi.updateMyFaq(faq.id, { isActive: !faq.isActive });
      await queryClient.invalidateQueries({ queryKey: ["seller", "faqs"] });
      toast.success(!faq.isActive ? "FAQ published on public profile" : "FAQ hidden from buyers");
    } catch (err) {
      toast.error(getFaqApiError(err, "Could not update FAQ visibility."));
    } finally {
      setBusyId(null);
    }
  };

  const [deleteFaqTarget, setDeleteFaqTarget] = useState<SellerFaq | null>(null);

  const handleConfirmDeleteFaq = async () => {
    if (!canEditFaqs || !deleteFaqTarget) return;
    setBusyId(deleteFaqTarget.id);
    try {
      await sellerApi.deleteMyFaq(deleteFaqTarget.id);
      await queryClient.invalidateQueries({ queryKey: ["seller", "faqs"] });
      toast.success("FAQ deleted");
      setDeleteFaqTarget(null);
    } catch (err) {
      toast.error(getFaqApiError(err, "Could not delete FAQ."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4 font-jakarta pb-8">
      {showStandaloneHeader && (
        <>
          <div className="bg-white rounded-2xl border border-slate-100 px-6 py-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
            <h1 className="text-[22px] font-bold text-[#0B132B]">FAQS</h1>
            <p className="text-[12px] text-slate-500 mt-0.5">
              Find answer to common questions about your services, pricing, documents, amenities, and site visits.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="relative w-12 h-12 rounded-full overflow-hidden border border-slate-200 shrink-0 bg-slate-100">
                <Image
                  src={sellerAvatar}
                  alt={sellerName}
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
              <div>
                <div className="text-[14px] font-bold text-[#0B132B]">{sellerName}</div>
                <div className="text-[11px] text-slate-400">
                  Seller/Property Professional
                </div>
              </div>
            </div>

            <Link
              href={`${scopePrefix}/account?tab=public-profile`}
              className="h-9 px-4 rounded-lg border border-slate-200 hover:bg-slate-50 text-[12px] font-medium text-[#0B132B] inline-flex items-center gap-1.5 self-start sm:self-auto"
            >
              <span>View on Website</span>
              <ExternalLink size={12} className="text-slate-400" />
            </Link>
          </div>
        </>
      )}

      {/* 2-Column Split (matches Seller Faqs Figma b5e26458.jpg) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[17px] font-bold text-[#0B132B]">
              FAQS for This Profile ({faqs.length})
            </h2>

            <div className="flex items-center gap-2 text-[11.5px] font-medium text-[#0B132B]">
              <span>Show on Website</span>
              <button
                type="button"
                role="switch"
                aria-checked={showAllOnWebsite}
                onClick={() => setShowAllOnWebsite((prev) => !prev)}
                className={`w-9 h-5 rounded-full transition-colors p-0.5 cursor-pointer flex items-center ${
                  showAllOnWebsite ? "bg-[#1865F2] justify-end" : "bg-slate-200 justify-start"
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
              </button>
            </div>
          </div>

          {faqsQuery.isLoading ? (
            <div className="py-12 flex items-center justify-center text-slate-500 gap-2 text-xs">
              <Loader2 size={18} className="animate-spin text-[#1865F2]" />
              <span>Loading seller FAQs...</span>
            </div>
          ) : faqs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-10 text-center space-y-1.5">
              <HelpCircle size={26} className="mx-auto text-slate-300" />
              <h4 className="text-xs font-bold text-[#0B132B]">No seller FAQs yet</h4>
              <p className="text-[11px] text-slate-400">
                Add common questions using the form on the right.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {faqs.map((faq) => {
                const isBusy = busyId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className="px-4 py-3 rounded-xl border border-slate-200/80 hover:border-blue-200 bg-white flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-semibold text-[#0B132B]">
                        {faq.question}
                      </div>
                      {faq.answer && (
                        <p className="text-[11px] text-slate-400 truncate mt-0.5 max-w-md">
                          {faq.answer}
                        </p>
                      )}
                    </div>

                    {canEditFaqs && (
                      <div className="flex items-center gap-2.5 shrink-0">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={Boolean(faq.isActive)}
                          disabled={isBusy}
                          onClick={() => void handleToggleActive(faq)}
                          className={`w-8 h-4.5 rounded-full transition-colors p-0.5 cursor-pointer flex items-center ${
                            faq.isActive ? "bg-[#1865F2] justify-end" : "bg-slate-200 justify-start"
                          }`}
                        >
                          <span className="w-3.5 h-3.5 rounded-full bg-white shadow-xs" />
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleEditFaq(faq)}
                          className="text-slate-600 hover:text-[#1865F2] cursor-pointer"
                          title="Edit FAQ"
                        >
                          <Edit3 size={14} />
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setDeleteFaqTarget(faq)}
                          className="text-rose-500 hover:text-rose-700 cursor-pointer"
                          title="Delete FAQ"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Inline Add New FAQ + Suggested FAQs */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <div className="flex items-center gap-2 text-[14px] font-bold text-[#0B132B]">
            <Plus size={16} className="text-[#1865F2]" />
            <span>{editingFaq ? "Edit FAQ" : "Add New FAQ"}</span>
          </div>

          <form onSubmit={handleSaveFaq} className="space-y-3.5">
            <div>
              <label className="block text-[11.5px] font-semibold text-[#0B132B] mb-1">
                Question<span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="eg. Is This property RERA Registration ?"
                disabled={!canEditFaqs}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-[#0B132B] placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2]"
              />
            </div>

            <div>
              <label className="block text-[11.5px] font-semibold text-[#0B132B] mb-1">
                Answer<span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={4}
                maxLength={500}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Provide a clear and short answer...."
                disabled={!canEditFaqs}
                className="w-full p-3 rounded-lg border border-slate-200 text-xs text-[#0B132B] placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] resize-none"
              />
            </div>

            <div className="flex items-center justify-between gap-2 text-[11.5px]">
              <span className="font-semibold text-[#0B132B]">Show on Website</span>
              <div className="flex items-center gap-3">
                <span className="text-[10.5px] text-slate-400">{answer.length}/500</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isActive}
                  onClick={() => setIsActive((prev) => !prev)}
                  className={`w-9 h-5 rounded-full transition-colors p-0.5 cursor-pointer flex items-center ${
                    isActive ? "bg-[#1865F2] justify-end" : "bg-slate-200 justify-start"
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                </button>
              </div>
            </div>

            {canEditFaqs && (
              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={resetForm}
                  className="h-9 px-5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[12px] font-semibold text-[#0B132B] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-5 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-[12px] font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving ? "Saving..." : editingFaq ? "SAVE FAQ" : "ADD FAQ"}
                </button>
              </div>
            )}
          </form>

          <div className="rounded-xl bg-[#F4F8FF] border border-[#E4EDFF] p-4 space-y-2.5">
            <div>
              <h3 className="text-[13px] font-bold text-[#0B132B]">Suggested FAQS</h3>
              <p className="text-[10.5px] text-slate-500">
                Add commonly asked questions with one click
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {SUGGESTED_SELLER_FAQS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuestion(q)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#1865F2] text-[11px] font-medium text-[#0B132B] hover:text-[#1865F2] cursor-pointer transition-colors"
                >
                  + {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="h-1.5 rounded-full bg-[#1865F2] w-full opacity-85" />

      <ConfirmDeleteModal
        isOpen={Boolean(deleteFaqTarget)}
        title="Delete Seller FAQ?"
        description={
          deleteFaqTarget
            ? `Are you sure you want to delete "${deleteFaqTarget.question}"?`
            : ""
        }
        isDeleting={Boolean(deleteFaqTarget && busyId === deleteFaqTarget.id)}
        onCancel={() => setDeleteFaqTarget(null)}
        onConfirm={() => void handleConfirmDeleteFaq()}
      />
    </div>
  );
}
