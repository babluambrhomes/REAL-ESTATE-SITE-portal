"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Edit3,
  HelpCircle,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { propertyApi, type PropertyFaq } from "@/lib/features/property/propertyApi";
import { useMyProperties } from "@/lib/features/property/useProperties";
import { usePermissions } from "@/lib/auth/usePermissions";

function getErrorStatus(error: unknown): number | undefined {
  return (error as { response?: { status?: number } })?.response?.status;
}

function getErrorMessage(error: unknown, fallback: string): string {
  const err = error as { response?: { data?: { message?: string } }; message?: string };
  return err?.response?.data?.message || err?.message || fallback;
}

function extractFaqList(payload: unknown): PropertyFaq[] {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as PropertyFaq[];
    if (obj.data && typeof obj.data === "object") {
      const inner = obj.data as Record<string, unknown>;
      if (Array.isArray(inner.data)) return inner.data as PropertyFaq[];
      if (Array.isArray(inner.faqs)) return inner.faqs as PropertyFaq[];
    }
    if (Array.isArray(obj.faqs)) return obj.faqs as PropertyFaq[];
  }
  return [];
}

export function PropertyFaqsManager() {
  const queryClient = useQueryClient();
  const { canAny } = usePermissions();
  const canManageFaqs = canAny(["property.update", "faq.manage", "sellerProfile.update"]);

  const { data: myProperties = [], isLoading: propertiesLoading } = useMyProperties();
  const [selectedPropertyIdState, setSelectedPropertyIdState] = useState<string>("");

  const activePropertyId = useMemo(() => {
    if (
      selectedPropertyIdState &&
      myProperties.some((p) => p.id === selectedPropertyIdState)
    ) {
      return selectedPropertyIdState;
    }
    return myProperties[0]?.id ?? "";
  }, [myProperties, selectedPropertyIdState]);

  const activeProperty = useMemo(
    () => myProperties.find((p) => p.id === activePropertyId) ?? null,
    [myProperties, activePropertyId]
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingFaq, setEditingFaq] = useState<PropertyFaq | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [isActive, setIsActive] = useState(true);

  const {
    data: rawFaqs = [],
    isLoading: faqsLoading,
    error: faqsError,
  } = useQuery<PropertyFaq[]>({
    queryKey: ["property-faqs", activePropertyId],
    enabled: Boolean(activePropertyId),
    retry: (failureCount, err) => {
      const code = getErrorStatus(err);
      if (code === 403 || code === 404) return false;
      return failureCount < 1;
    },
    queryFn: async () => {
      const res = await propertyApi.listPropertyFaqs(activePropertyId);
      return extractFaqList(res);
    },
  });

  const faqs = useMemo(
    () =>
      [...rawFaqs].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)),
    [rawFaqs]
  );

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["property-faqs", activePropertyId] });
  };

  const resetForm = () => {
    setEditingFaq(null);
    setQuestion("");
    setAnswer("");
    setIsActive(true);
    setModalOpen(false);
  };

  const createMutation = useMutation({
    mutationFn: () =>
      propertyApi.createPropertyFaq({
        propertyId: activePropertyId,
        question: question.trim(),
        answer: answer.trim(),
        displayOrder: faqs.length + 1,
        isActive,
      }),
    onSuccess: () => {
      toast.success("Property FAQ added");
      resetForm();
      invalidate();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to add property FAQ"));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { question?: string; answer?: string; displayOrder?: number; isActive?: boolean };
    }) => propertyApi.updatePropertyFaq(id, payload),
    onSuccess: () => {
      toast.success("Property FAQ updated");
      resetForm();
      invalidate();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to update property FAQ"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => propertyApi.deletePropertyFaq(id),
    onSuccess: () => {
      toast.success("Property FAQ deleted");
      invalidate();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to delete property FAQ"));
    },
  });

  const reorderMutation = useMutation({
    mutationFn: (orderedFaqs: Array<{ id: string; displayOrder: number }>) =>
      propertyApi.reorderPropertyFaqs(activePropertyId, orderedFaqs),
    onSuccess: () => {
      toast.success("FAQ order updated");
      invalidate();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to reorder FAQs"));
    },
  });

  const openCreateModal = () => {
    setEditingFaq(null);
    setQuestion("");
    setAnswer("");
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (item: PropertyFaq) => {
    setEditingFaq(item);
    setQuestion(item.question || "");
    setAnswer(item.answer || "");
    setIsActive(item.isActive ?? true);
    setModalOpen(true);
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= faqs.length || !activePropertyId) return;

    const copy = [...faqs];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);

    const payload = copy.map((item, idx) => ({
      id: item.id,
      displayOrder: idx + 1,
    }));
    reorderMutation.mutate(payload);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || !answer.trim()) {
      toast.error("Please fill in both question and answer");
      return;
    }
    if (editingFaq) {
      updateMutation.mutate({
        id: editingFaq.id,
        payload: {
          question: question.trim(),
          answer: answer.trim(),
          isActive,
        },
      });
    } else {
      createMutation.mutate();
    }
  };

  const forbidden = getErrorStatus(faqsError) === 403;
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-4 font-jakarta">
      {/* Header & Property Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h3 className="text-[16px] font-bold text-[#0B132B]">
            Property-Specific FAQs
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Attach RERA, possession, and society FAQs directly to individual listings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[230px]">
            <Building2
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <select
              value={activePropertyId}
              onChange={(e) => setSelectedPropertyIdState(e.target.value)}
              disabled={propertiesLoading || myProperties.length === 0}
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
            >
              {myProperties.length === 0 ? (
                <option value="">No properties available</option>
              ) : (
                myProperties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} {p.city ? `(${p.city})` : ""}
                  </option>
                ))
              )}
            </select>
          </div>

          {canManageFaqs && activePropertyId && (
            <button
              type="button"
              onClick={openCreateModal}
              className="h-9 px-3.5 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus size={14} />
              Add Property FAQ
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {propertiesLoading ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center">
          <Loader2 size={22} className="animate-spin text-[#1865F2] mx-auto mb-2" />
          <p className="text-xs text-slate-500">Loading your properties...</p>
        </div>
      ) : myProperties.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Building2 size={28} className="mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-bold text-[#0B132B]">No properties posted yet</p>
          <p className="text-xs text-slate-400 mt-1">
            Post a property first to attach listing-specific FAQs.
          </p>
        </div>
      ) : forbidden ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-xs text-amber-800">
          Your workspace role does not have permission to view or manage FAQs for this property.
        </div>
      ) : faqsLoading ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center">
          <Loader2 size={22} className="animate-spin text-[#1865F2] mx-auto mb-2" />
          <p className="text-xs text-slate-500">Loading FAQs for {activeProperty?.title}...</p>
        </div>
      ) : faqs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
          <HelpCircle size={28} className="mx-auto text-slate-300" />
          <p className="text-sm font-bold text-[#0B132B]">
            No FAQs added for {activeProperty?.title || "this property"}
          </p>
          <p className="text-xs text-slate-400">
            Add common buyer questions such as RERA status, maintenance charges, or parking availability.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {faqs.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs flex flex-col sm:flex-row sm:items-start justify-between gap-3"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-[#EAF2FF] text-[#1865F2] text-[10.5px] font-bold">
                    {idx + 1}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                      item.isActive
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {item.isActive ? "Active" : "Hidden"}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-[#0B132B]">{item.question}</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{item.answer}</p>
              </div>

              {canManageFaqs && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0 || reorderMutation.isPending}
                    onClick={() => handleMove(idx, -1)}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                    title="Move up"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === faqs.length - 1 || reorderMutation.isPending}
                    onClick={() => handleMove(idx, 1)}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                    title="Move down"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                    title="Edit FAQ"
                  >
                    <Edit3 size={13} />
                  </button>
                  <button
                    type="button"
                    disabled={deleteMutation.isPending}
                    onClick={() => {
                      if (window.confirm("Delete this property FAQ?")) {
                        deleteMutation.mutate(item.id);
                      }
                    }}
                    className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title="Delete FAQ"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-[#0B132B]">
                  {editingFaq ? "Edit Property FAQ" : "Add Property FAQ"}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeProperty?.title || "Selected Property"}
                </p>
              </div>
              <button
                type="button"
                onClick={resetForm}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Question
                </label>
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g., Is the property RERA approved?"
                  className="w-full h-10 rounded-xl border border-slate-200 px-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Answer
                </label>
                <textarea
                  rows={4}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Provide a clear, accurate answer..."
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  required
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-slate-300 text-[#1865F2] focus:ring-[#1865F2]"
                />
                Visible to buyers on listing page
              </label>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting && <Loader2 size={13} className="animate-spin" />}
                  {editingFaq ? "Save Changes" : "Create FAQ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
