"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  ExternalLink,
  HelpCircle,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import { ConfirmDeleteModal } from "@/components/ui/ConfirmDeleteModal";
import { propertyApi, type PropertyFaq } from "@/modules/property/property.api";
import { useMyProperties } from "@/modules/property/property.hooks";
import {
  formatPriceInr,
  isUnoptimizedPropertyImage,
  resolvePropertyImageUrl,
} from "@/modules/property/property.helpers";
import {
  getApiErrorMessage as getErrorMessage,
  getApiErrorStatus as getErrorStatus,
  validateWithToast,
} from "@/helpers";
import { propertyFaqSchema } from "./content.schema";
import { usePermissions } from "@/helpers/usePermissions";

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

const SUGGESTED_FAQS = [
  "Is parking available?",
  "What is the carpet Area ?",
  "Is This Property RERA registered?",
  "Is home loan available for this property ?",
];

export function PropertyFaqsManager({
  showStandaloneHeader = false,
}: {
  showStandaloneHeader?: boolean;
}) {
  const queryClient = useQueryClient();
  const { canAny, userScope } = usePermissions();
  const canManageFaqs = canAny(["property.update", "faq.manage", "sellerProfile.update"]);
  const scopePrefix = userScope === "ORGANIZATION" ? "/organization" : "/seller";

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

  const [editingFaq, setEditingFaq] = useState<PropertyFaq | null>(null);
  const [deleteFaqTarget, setDeleteFaqTarget] = useState<PropertyFaq | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [showAllOnWebsite, setShowAllOnWebsite] = useState(true);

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
  };

  const createMutation = useMutation({
    mutationFn: () =>
      propertyApi.createPropertyFaq({
        listingId: activePropertyId,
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

  const handleMove = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= faqs.length || !activePropertyId) return;
    const copy = [...faqs];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    reorderMutation.mutate(
      copy.map((f, i) => ({ id: f.id, displayOrder: i + 1 }))
    );
  };

  const handleEditClick = (item: PropertyFaq) => {
    setEditingFaq(item);
    setQuestion(item.question || "");
    setAnswer(item.answer || "");
    setIsActive(item.isActive ?? true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const valid = validateWithToast(propertyFaqSchema, {
      listingId: activePropertyId,
      question,
      answer,
      isActive,
    });
    if (!valid) return;

    if (editingFaq) {
      updateMutation.mutate({
        id: editingFaq.id,
        payload: {
          question: valid.question,
          answer: valid.answer,
          isActive: valid.isActive,
        },
      });
    } else {
      createMutation.mutate();
    }
  };

  const forbidden = getErrorStatus(faqsError) === 403;
  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const propImg = resolvePropertyImageUrl(
    activeProperty?.featuredImage,
    "/images/properties/tower-popular-figma.jpg"
  );
  const propPrice = activeProperty?.minPrice
    ? formatPriceInr(Number(activeProperty.minPrice))
    : "Price on request";

  return (
    <div className="space-y-4 font-jakarta pb-8">
      {showStandaloneHeader && (
        <div className="bg-white rounded-2xl border border-slate-100 px-6 py-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <h1 className="text-[22px] font-bold text-[#0B132B]">FAQS</h1>
          <p className="text-[12px] text-slate-500 mt-0.5">
            Find answer to common questions about this property, pricing, documents, amenities, possession, and loans.
          </p>
        </div>
      )}

      {/* Selected Property Strip (Figma 1:1) */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
            <select
              value={activePropertyId}
              onChange={(e) => setSelectedPropertyIdState(e.target.value)}
              disabled={propertiesLoading || myProperties.length === 0}
              className="text-[14px] font-bold text-[#0B132B] bg-transparent focus:outline-none cursor-pointer max-w-[280px] truncate"
            >
              {myProperties.length === 0 ? (
                <option value="">No properties available</option>
              ) : (
                myProperties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))
              )}
            </select>
            <div className="text-[11px] text-slate-400">
              {activeProperty?.propertyType || "Property"} • {activeProperty?.city || "—"}
            </div>
            <div className="text-[13px] font-extrabold text-[#0B132B] mt-0.5">
              {propPrice}
            </div>
          </div>
        </div>

        {activePropertyId && (
          <Link
            href={`${scopePrefix}/property/${activePropertyId}/preview`}
            className="h-9 px-4 rounded-lg border border-slate-200 hover:bg-slate-50 text-[12px] font-medium text-[#0B132B] inline-flex items-center gap-1.5 self-start sm:self-auto"
          >
            <span>View on Website</span>
            <ExternalLink size={12} className="text-slate-400" />
          </Link>
        )}
      </div>

      {/* Main 2-Column Split: Left List + Right Inline Add Form + Suggested FAQs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: FAQs for This Property */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[17px] font-bold text-[#0B132B]">
              FAQS for This Property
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

          {forbidden ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
              Your account role does not currently have{" "}
              <code className="font-bold">faq:manage</code> permission to modify property FAQs.
            </div>
          ) : faqsLoading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-400">
              <Loader2 size={16} className="animate-spin text-[#1865F2]" />
              <span>Loading property FAQs...</span>
            </div>
          ) : faqs.length === 0 ? (
            <div className="py-12 text-center rounded-xl border border-dashed border-slate-200 space-y-1.5">
              <HelpCircle size={26} className="mx-auto text-slate-300" />
              <div className="text-xs font-bold text-[#0B132B]">
                No FAQs added for this property yet
              </div>
              <p className="text-[11px] text-slate-400">
                Use &ldquo;Add New FAQ&rdquo; or click any Suggested FAQ on the right.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {faqs.map((item, idx) => (
                <div
                  key={item.id}
                  className="px-4 py-3 rounded-xl border border-slate-200/80 hover:border-blue-200 bg-white flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-semibold text-[#0B132B]">
                      {item.question}
                    </div>
                    {item.answer && (
                      <p className="text-[11px] text-slate-400 truncate mt-0.5 max-w-md">
                        {item.answer}
                      </p>
                    )}
                  </div>

                  {canManageFaqs && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0 || reorderMutation.isPending}
                        onClick={() => handleMove(idx, -1)}
                        className="text-slate-400 hover:text-[#1865F2] disabled:opacity-30 cursor-pointer"
                        title="Move Up"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === faqs.length - 1 || reorderMutation.isPending}
                        onClick={() => handleMove(idx, 1)}
                        className="text-slate-400 hover:text-[#1865F2] disabled:opacity-30 cursor-pointer"
                        title="Move Down"
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(item.isActive)}
                        onClick={() =>
                          updateMutation.mutate({
                            id: item.id,
                            payload: { isActive: !item.isActive },
                          })
                        }
                        className={`w-8 h-4.5 rounded-full transition-colors p-0.5 cursor-pointer flex items-center ${
                          item.isActive ? "bg-[#1865F2] justify-end" : "bg-slate-200 justify-start"
                        }`}
                        title={item.isActive ? "Visible on website" : "Hidden"}
                      >
                        <span className="w-3.5 h-3.5 rounded-full bg-white shadow-xs" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleEditClick(item)}
                        className="text-slate-600 hover:text-[#1865F2] cursor-pointer"
                        title="Edit FAQ"
                      >
                        <Edit3 size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeleteFaqTarget(item)}
                        className="text-rose-500 hover:text-rose-700 cursor-pointer"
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
        </div>

        {/* Right: Add New FAQ + Suggested FAQs */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <div className="flex items-center gap-2 text-[14px] font-bold text-[#0B132B]">
            <Plus size={16} className="text-[#1865F2]" />
            <span>{editingFaq ? "Edit FAQ" : "Add New FAQ"}</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-[11.5px] font-semibold text-[#0B132B] mb-1">
                Question<span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="eg. Is This property RERA Registration ?"
                disabled={!canManageFaqs}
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
                disabled={!canManageFaqs}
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

            {canManageFaqs && (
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
                  disabled={isSubmitting}
                  className="h-9 px-5 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-[12px] font-semibold cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting
                    ? "Saving..."
                    : editingFaq
                      ? "SAVE FAQ"
                      : "ADD FAQ"}
                </button>
              </div>
            )}
          </form>

          {/* Suggested FAQs Card */}
          <div className="rounded-xl bg-[#F4F8FF] border border-[#E4EDFF] p-4 space-y-2.5">
            <div>
              <h3 className="text-[13px] font-bold text-[#0B132B]">Suggested FAQS</h3>
              <p className="text-[10.5px] text-slate-500">
                Add commonly asked questions with one click
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {SUGGESTED_FAQS.map((q) => (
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
        title="Delete Property FAQ?"
        description={
          deleteFaqTarget
            ? `Are you sure you want to delete "${deleteFaqTarget.question}"?`
            : ""
        }
        isDeleting={deleteMutation.isPending}
        onCancel={() => setDeleteFaqTarget(null)}
        onConfirm={() => {
          if (!deleteFaqTarget) return;
          deleteMutation.mutate(deleteFaqTarget.id, {
            onSettled: () => setDeleteFaqTarget(null),
          });
        }}
      />
    </div>
  );
}
