"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquareText,
  Search,
  Send,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { ConfirmDeleteModal } from "@/components/ui/ConfirmDeleteModal";
import { crmApi, type ApiCommonQuestion } from "@/modules/crm/crm.api";
import {
  getApiErrorMessage as getErrorMessage,
  getApiErrorStatus as getErrorStatus,
  validateWithToast,
} from "@/helpers";
import { answerBuyerQuestionSchema } from "./content.schema";
import { usePermissions } from "@/helpers/usePermissions";
import { useAppSelector } from "@/store/hooks";

type QuestionFilter = "ALL" | "PENDING" | "ANSWERED" | "CLOSED";

function extractQuestionsList(payload: unknown): ApiCommonQuestion[] {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as ApiCommonQuestion[];
    if (obj.data && typeof obj.data === "object") {
      const inner = obj.data as Record<string, unknown>;
      if (Array.isArray(inner.data)) return inner.data as ApiCommonQuestion[];
      if (Array.isArray(inner.items)) return inner.items as ApiCommonQuestion[];
    }
    if (Array.isArray(obj.items)) return obj.items as ApiCommonQuestion[];
  }
  return [];
}

function extractBuyerName(item: ApiCommonQuestion): string {
  const personName = [item.buyer?.person?.firstName, item.buyer?.person?.lastName]
    .filter(Boolean)
    .join(" ");
  if (personName) return personName;
  const userName = [item.user?.firstName, item.user?.lastName].filter(Boolean).join(" ");
  if (userName) return userName;
  return item.buyer?.email || item.user?.email || "Verified Buyer";
}

const STATUS_STYLE: Record<string, { label: string; style: string }> = {
  PENDING: { label: "Pending", style: "bg-amber-50 text-amber-700 border-amber-200" },
  ANSWERED: { label: "Answered", style: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  CLOSED: { label: "Closed", style: "bg-slate-100 text-slate-600 border-slate-200" },
};

export function BuyerQuestionsManager() {
  const queryClient = useQueryClient();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const workspaceId = useAppSelector((s) => s.workspace.selectedWorkspaceId);
  const { canAny } = usePermissions();

  const canReadQuestions = canAny([
    "commonQuestion.read",
    "buyerQuestion.read",
    "sellerProfile.read",
  ]);
  const canAnswerQuestions = canAny([
    "commonQuestion.answer",
    "buyerQuestion.answer",
    "sellerProfile.update",
  ]);
  const canDeleteQuestions = canAny([
    "commonQuestion.delete",
    "buyerQuestion.delete",
    "sellerProfile.update",
  ]);

  const [statusFilter, setStatusFilter] = useState<QuestionFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeQuestion, setActiveQuestion] = useState<ApiCommonQuestion | null>(null);
  const [answerText, setAnswerText] = useState("");

  const {
    data: questions = [],
    isLoading,
    error: listError,
  } = useQuery<ApiCommonQuestion[]>({
    queryKey: ["seller-buyer-questions", workspaceId ?? "individual"],
    enabled: isAuthenticated && canReadQuestions,
    retry: (failureCount, err) => {
      if (getErrorStatus(err) === 403 || getErrorStatus(err) === 404) return false;
      return failureCount < 1;
    },
    queryFn: async () => {
      const res = await crmApi.listSellerQuestions({ limit: 50 });
      return extractQuestionsList(res);
    },
  });

  const { data: statsData } = useQuery<Record<string, number>>({
    queryKey: ["seller-buyer-questions", "stats", workspaceId ?? "individual"],
    enabled: isAuthenticated && canReadQuestions,
    retry: false,
    queryFn: async () => {
      const res = await crmApi.getSellerQuestionStats();
      return (res?.data || {}) as Record<string, number>;
    },
  });

  const invalidateQuestions = () => {
    queryClient.invalidateQueries({ queryKey: ["seller-buyer-questions"] });
  };

  const answerMutation = useMutation({
    mutationFn: ({ id, answer }: { id: string; answer: string }) =>
      crmApi.answerSellerQuestion(id, answer),
    onSuccess: () => {
      toast.success("Answer submitted successfully");
      setActiveQuestion(null);
      setAnswerText("");
      invalidateQuestions();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Could not submit answer"));
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "PENDING" | "ANSWERED" | "CLOSED" }) =>
      crmApi.updateSellerQuestionStatus(id, status),
    onSuccess: () => {
      toast.success("Question status updated");
      invalidateQuestions();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Failed to update question status"));
    },
  });

  const [deleteTargetQuestion, setDeleteTargetQuestion] =
    useState<ApiCommonQuestion | null>(null);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => crmApi.deleteSellerQuestion(id),
    onSuccess: () => {
      toast.success("Question deleted");
      invalidateQuestions();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Could not delete question"));
    },
  });

  const counts = useMemo(() => {
    const pending =
      statsData?.pending ??
      questions.filter((q) => (q.status || "").toUpperCase() === "PENDING").length;
    const answered =
      statsData?.answered ??
      questions.filter((q) => (q.status || "").toUpperCase() === "ANSWERED").length;
    const closed =
      statsData?.closed ??
      questions.filter((q) => (q.status || "").toUpperCase() === "CLOSED").length;
    return {
      all: statsData?.total ?? questions.length,
      pending,
      answered,
      closed,
    };
  }, [questions, statsData]);

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return questions.filter((item) => {
      if (statusFilter !== "ALL" && (item.status || "PENDING").toUpperCase() !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return [
        item.question,
        item.answer,
        item.property?.title,
        item.property?.city,
        extractBuyerName(item),
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [questions, statusFilter, searchQuery]);

  const openAnswerModal = (item: ApiCommonQuestion) => {
    setActiveQuestion(item);
    setAnswerText(item.answer || "");
  };

  const handleSubmitAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuestion) return;
    const valid = validateWithToast(answerBuyerQuestionSchema, {
      answer: answerText,
    });
    if (!valid) return;
    answerMutation.mutate({ id: activeQuestion.id, answer: valid.answer });
  };

  const forbidden = getErrorStatus(listError) === 403;

  return (
    <div className="space-y-4 font-jakarta">
      {/* Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-[16px] font-bold text-[#0B132B]">
            Buyer Questions (Q&amp;A)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Respond directly to buyer questions about your listings and manage Q&amp;A status.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search questions or property..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: "ALL", label: "All", count: counts.all },
            { key: "PENDING", label: "Pending", count: counts.pending },
            { key: "ANSWERED", label: "Answered", count: counts.answered },
            { key: "CLOSED", label: "Closed", count: counts.closed },
          ] as const
        ).map((tab) => {
          const active = statusFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                active
                  ? "bg-[#1865F2] text-white border-[#1865F2]"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          );
        })}
      </div>

      {/* Content */}
      {forbidden ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-xs text-amber-800">
          Your workspace role does not have permission (<code>commonQuestion:read</code>) to
          view buyer questions.
        </div>
      ) : isLoading ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center">
          <Loader2 size={22} className="animate-spin text-[#1865F2] mx-auto mb-2" />
          <p className="text-xs text-slate-500">Loading buyer questions...</p>
        </div>
      ) : filteredQuestions.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center">
          <MessageSquareText size={28} className="mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-bold text-[#0B132B]">
            {questions.length === 0 ? "No buyer questions yet" : "No matching questions"}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {questions.length === 0
              ? "When buyers ask questions on your property listings, they will appear here."
              : "Try clearing the search query or switching status filter."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredQuestions.map((item) => {
            const st = (item.status || "PENDING").toUpperCase();
            const badge = STATUS_STYLE[st] ?? STATUS_STYLE.PENDING;
            const buyerName = extractBuyerName(item);
            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold border ${badge.style}`}
                      >
                        {st === "ANSWERED" ? (
                          <CheckCircle2 size={11} />
                        ) : st === "CLOSED" ? (
                          <XCircle size={11} />
                        ) : (
                          <Clock size={11} />
                        )}
                        {badge.label}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        Asked by {buyerName}
                      </span>
                      {item.property?.title && (
                        <span className="text-[11px] font-semibold text-[#1865F2] bg-blue-50 px-2 py-0.5 rounded-md">
                          {item.property.title}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-[#0B132B] leading-snug">
                      {item.question}
                    </h4>
                  </div>

                  <span className="text-[11px] text-slate-400 shrink-0">
                    {item.createdAt
                      ? new Date(item.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : ""}
                  </span>
                </div>

                {item.answer ? (
                  <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-3 text-xs text-slate-700 leading-relaxed">
                    <span className="font-bold text-[#0B132B] block mb-0.5">Your Answer:</span>
                    {item.answer}
                  </div>
                ) : (
                  <p className="text-xs italic text-amber-600">
                    Waiting for your response
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  {canAnswerQuestions && (
                    <>
                      <button
                        type="button"
                        onClick={() => openAnswerModal(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer transition-colors"
                      >
                        <Send size={12} />
                        {item.answer ? "Edit Answer" : "Reply"}
                      </button>

                      {st !== "CLOSED" ? (
                        <button
                          type="button"
                          disabled={statusMutation.isPending}
                          onClick={() =>
                            statusMutation.mutate({ id: item.id, status: "CLOSED" })
                          }
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold cursor-pointer"
                        >
                          Close Question
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={statusMutation.isPending}
                          onClick={() =>
                            statusMutation.mutate({
                              id: item.id,
                              status: item.answer ? "ANSWERED" : "PENDING",
                            })
                          }
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold cursor-pointer"
                        >
                          Reopen
                        </button>
                      )}
                    </>
                  )}

                  {canDeleteQuestions && (
                    <button
                      type="button"
                      disabled={deleteMutation.isPending}
                      onClick={() => setDeleteTargetQuestion(item)}
                      className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Delete question"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reply / Answer Modal */}
      {activeQuestion && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-[#0B132B]">
                  Answer Buyer Question
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  {extractBuyerName(activeQuestion)}
                  {activeQuestion.property?.title
                    ? ` • ${activeQuestion.property.title}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveQuestion(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 text-xs font-semibold text-[#0B132B]">
              {activeQuestion.question}
            </div>

            <form onSubmit={handleSubmitAnswer} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Your Answer
                </label>
                <textarea
                  rows={4}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Write a clear, helpful response for buyers..."
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  required
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveQuestion(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={answerMutation.isPending}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {answerMutation.isPending && <Loader2 size={13} className="animate-spin" />}
                  Publish Answer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        isOpen={Boolean(deleteTargetQuestion)}
        title="Delete Buyer Question?"
        description={
          deleteTargetQuestion
            ? `Are you sure you want to delete "${deleteTargetQuestion.question}"?`
            : ""
        }
        isDeleting={deleteMutation.isPending}
        onCancel={() => setDeleteTargetQuestion(null)}
        onConfirm={() => {
          if (!deleteTargetQuestion) return;
          deleteMutation.mutate(deleteTargetQuestion.id, {
            onSettled: () => setDeleteTargetQuestion(null),
          });
        }}
      />
    </div>
  );
}
