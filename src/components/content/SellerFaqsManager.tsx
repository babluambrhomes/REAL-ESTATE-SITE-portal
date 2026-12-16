"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Edit3,
  EyeOff,
  HelpCircle,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { sellerApi, type SellerFaq } from "@/lib/features/seller/sellerApi";
import { usePermissions } from "@/lib/auth/usePermissions";
import { useAppSelector } from "@/store/hooks";

function extractFaqList(res: unknown): SellerFaq[] {
  const payload = (res as { data?: SellerFaq[] | { data?: SellerFaq[] } })?.data;
  if (Array.isArray(payload)) return payload;
  if (payload && !Array.isArray(payload) && Array.isArray(payload.data)) {
    return payload.data;
  }
  return [];
}

function getFaqApiError(error: unknown, fallback: string): string {
  const apiErr = error as {
    response?: { data?: { message?: string | string[] } };
    message?: string;
  };
  const msg = apiErr?.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(", ");
  return msg || apiErr?.message || fallback;
}

export function SellerFaqsManager() {
  const queryClient = useQueryClient();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const workspaceId = useAppSelector((s) => s.workspace.selectedWorkspaceId);
  const { can } = usePermissions();
  const hasFaqManage = can("faq.manage");
  const canEditFaqs = hasFaqManage || can("sellerProfile.update");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingFaq, setEditingFaq] = useState<SellerFaq | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [displayOrder, setDisplayOrder] = useState("1");
  const [isActive, setIsActive] = useState(true);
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

  const openCreateModal = () => {
    setEditingFaq(null);
    setQuestion("");
    setAnswer("");
    setDisplayOrder(String(faqs.length + 1));
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (faq: SellerFaq) => {
    setEditingFaq(faq);
    setQuestion(faq.question);
    setAnswer(faq.answer);
    setDisplayOrder(String(faq.displayOrder ?? 1));
    setIsActive(Boolean(faq.isActive));
    setModalOpen(true);
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditFaqs) {
      toast.error("You do not have permission to update FAQs.");
      return;
    }
    const trimmedQ = question.trim();
    const trimmedA = answer.trim();
    if (!trimmedQ || !trimmedA) {
      toast.error("Both question and answer are required.");
      return;
    }
    const parsedOrder = Math.max(1, parseInt(displayOrder, 10) || 1);

    setSaving(true);
    try {
      if (editingFaq) {
        await sellerApi.updateMyFaq(editingFaq.id, {
          question: trimmedQ,
          answer: trimmedA,
          displayOrder: parsedOrder,
          isActive,
        });
        toast.success("FAQ updated successfully!");
      } else {
        await sellerApi.createMyFaq({
          question: trimmedQ,
          answer: trimmedA,
          displayOrder: parsedOrder,
          isActive,
        });
        toast.success("FAQ added to your public profile!");
      }
      setModalOpen(false);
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

  const handleDeleteFaq = async (faqId: string) => {
    if (!canEditFaqs) return;
    setBusyId(faqId);
    try {
      await sellerApi.deleteMyFaq(faqId);
      await queryClient.invalidateQueries({ queryKey: ["seller", "faqs"] });
      toast.success("FAQ deleted");
    } catch (err) {
      toast.error(getFaqApiError(err, "Could not delete FAQ."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5 font-jakarta">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-[#0B132B]">
            Seller Profile FAQs ({faqs.length})
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Add common questions buyers ask about brokerage, site visits, or documentation on your public profile.
          </p>
        </div>

        {canEditFaqs && (
          <button
            type="button"
            onClick={openCreateModal}
            className="self-start sm:self-auto px-4 py-2 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-xs"
          >
            <Plus size={14} />
            <span>Add FAQ</span>
          </button>
        )}
      </div>

      {!hasFaqManage && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          Your current workspace role does not include <code className="font-bold">faq:manage</code> permission on the server yet. Viewing FAQs works, and creating/editing will work once an admin enables <code className="font-bold">faq:manage</code> for your role.
        </div>
      )}

      {faqsQuery.isLoading ? (
        <div className="py-12 flex items-center justify-center text-slate-500 gap-2 text-xs">
          <Loader2 size={18} className="animate-spin text-[#1865F2]" />
          <span>Loading your FAQs...</span>
        </div>
      ) : faqs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2.5">
          <HelpCircle size={28} className="mx-auto text-slate-300" />
          <h4 className="text-sm font-bold text-[#0B132B]">No seller FAQs added yet</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Help buyers get quick answers about brokerage, RERA registration, and property services directly on your public profile.
          </p>
          {canEditFaqs && (
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-1 px-4 py-2 rounded-xl bg-[#EAF2FF] text-[#1865F2] hover:bg-blue-100 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus size={13} />
              <span>Create First FAQ</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {faqs.map((faq) => (
            <div
              key={faq.id}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                    #{faq.displayOrder ?? 1}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold inline-flex items-center gap-1 ${
                      faq.isActive
                        ? "bg-[#E8F8F0] text-[#00A35C]"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {faq.isActive ? <CheckCircle2 size={10} /> : <EyeOff size={10} />}
                    {faq.isActive ? "Active" : "Hidden"}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-[#0B132B]">{faq.question}</h4>
                <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">
                  {faq.answer}
                </p>
              </div>

              {canEditFaqs && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === faq.id}
                    onClick={() => void handleToggleActive(faq)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-50"
                  >
                    {faq.isActive ? "Hide" : "Show"}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === faq.id}
                    onClick={() => openEditModal(faq)}
                    className="p-2 rounded-lg bg-[#EAF2FF] hover:bg-blue-100 text-[#1865F2] cursor-pointer disabled:opacity-50"
                    title="Edit FAQ"
                  >
                    <Edit3 size={14} />
                  </button>
                  <button
                    type="button"
                    disabled={busyId === faq.id}
                    onClick={() => void handleDeleteFaq(faq.id)}
                    className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer disabled:opacity-50"
                    title="Delete FAQ"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0B132B]">
                {editingFaq ? "Edit Seller FAQ" : "Add New Seller FAQ"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveFaq} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Question <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g. Do you charge brokerage?"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Answer <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="e.g. Yes, 1 percent of the property value."
                  className="w-full p-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2] resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#1865F2]"
                  />
                </div>

                <label className="flex items-center gap-2.5 pt-5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="w-4 h-4 rounded text-[#1865F2]"
                  />
                  <span className="font-bold text-slate-700">Visible to Buyers</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#1865F2] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  {saving ? "Saving..." : editingFaq ? "Update FAQ" : "Save FAQ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
