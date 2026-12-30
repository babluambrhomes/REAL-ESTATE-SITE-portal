"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  ChevronRight,
  CreditCard,
  Download,
  FileText,
  Headphones,
  HelpCircle,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Star,
  Users,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { getApiErrorMessage, validateWithToast } from "@/helpers";
import { supportTicketSchema } from "@/modules/account/account.schema";
import {
  supportApi,
  type SellerSupportTicket,
  type SupportTicketStatus,
} from "@/modules/account/user.api";
import { usePermissions } from "@/helpers/usePermissions";
import { useAppSelector } from "@/store/hooks";

const POPULAR_ARTICLES = [
  {
    title: "How to post a property on Roofin",
    answer:
      "Go to Properties > My Post, choose Listing Type & Property Type, fill Location, Price, Media, and click Publish Property.",
  },
  {
    title: "How to manage and assign leads",
    answer:
      "Open CRM > Leads to update statuses, schedule follow-ups or site visits, and bulk assign leads to team members.",
  },
  {
    title: "Add team members and set permissions",
    answer:
      "In Organization workspace, navigate to Team & Permissions > Add Member to invite staff and assign custom roles.",
  },
  {
    title: "Upgrade or change your plan",
    answer:
      "Click Boost Property or Upgrade Plan in the sidebar to view active plans and boost visibility.",
  },
  {
    title: "Reset your password",
    answer:
      "Open Profile > Account & Security or Settings & Security to update your login password safely.",
  },
];

const HELP_TOPICS = [
  {
    id: "getting-started",
    title: "Getting Started",
    desc: "Set up your account and profile",
    bg: "bg-[#EAF1FF] text-[#1865F2]",
    icon: <BookOpen size={17} />,
  },
  {
    id: "post-property",
    title: "Post Property",
    desc: "List, edit and manage your properties",
    bg: "bg-[#F3E8FF] text-[#8B5CF6]",
    icon: <Building2 size={17} />,
  },
  {
    id: "plan-billing",
    title: "Plan & Billing",
    desc: "Subscriptions, payments and invoices",
    bg: "bg-[#E6F9F1] text-[#10B981]",
    icon: <CreditCard size={17} />,
  },
  {
    id: "leads-crm",
    title: "Leads & CRM",
    desc: "Manage leads, follow-ups and site visits",
    bg: "bg-[#EFF6FF] text-[#1865F2]",
    icon: <Users size={17} />,
  },
  {
    id: "team-access",
    title: "Team & access",
    desc: "Add team members and manage permissions",
    bg: "bg-[#F5F3FF] text-[#7C3AED]",
    icon: <Users size={17} />,
  },
  {
    id: "reports",
    title: "Reports & performance",
    desc: "Track property and lead performance",
    bg: "bg-[#ECFDF5] text-[#059669]",
    icon: <BarChart3 size={17} />,
  },
  {
    id: "security",
    title: "Account & security",
    desc: "Password, login and account safety",
    bg: "bg-[#EEF2FF] text-[#4F46E5]",
    icon: <Lock size={17} />,
  },
  {
    id: "other",
    title: "Other Help",
    desc: "General questions and troubleshooting",
    bg: "bg-[#F3E8FF] text-[#9333EA]",
    icon: <HelpCircle size={17} />,
  },
];

function extractSupportList(res: unknown): SellerSupportTicket[] {
  const payload = (res as { data?: SellerSupportTicket[] | { data?: SellerSupportTicket[] } })?.data;
  if (Array.isArray(payload)) return payload;
  if (payload && !Array.isArray(payload) && Array.isArray(payload.data)) {
    return payload.data;
  }
  return [];
}

function formatDateLabel(raw?: string): string {
  if (!raw) return "—";
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatStatusLabel(status?: SupportTicketStatus): string {
  switch (status) {
    case "IN_PROGRESS":
      return "In Progress";
    case "WAITING_ON_CUSTOMER":
      return "Waiting on You";
    case "RESOLVED":
      return "Resolved";
    case "CLOSED":
      return "Closed";
    case "REOPENED":
      return "Reopened";
    default:
      return "Open";
  }
}

export default function HelpSupportPage() {
  const queryClient = useQueryClient();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const user = useAppSelector((s) => s.auth.user);
  const { workspace, organizationId } = usePermissions();

  const fullName =
    [user?.person?.firstName, user?.person?.lastName].filter(Boolean).join(" ") ||
    user?.email?.split("@")[0] ||
    "Roofin Seller";
  const userEmail = user?.email || "";
  const userPhone = (user as { phone?: string } | null)?.phone || "+91 —";

  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedArticle, setExpandedArticle] = useState<string | null>(null);
  const [rangeDays, setRangeDays] = useState(30);
  const [referenceNow] = useState(() => Date.now());

  const [modalOpen, setModalOpen] = useState(false);
  const [reqName, setReqName] = useState(fullName);
  const [reqEmail, setReqEmail] = useState(userEmail);
  const [reqSubject, setReqSubject] = useState("");
  const [reqCategory, setReqCategory] = useState("Getting Started");
  const [reqMessage, setReqMessage] = useState("");

  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState("");

  const ticketsQuery = useQuery<SellerSupportTicket[]>({
    queryKey: ["support", "tickets", "me", organizationId ?? "individual"],
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await supportApi.listMyTickets({ page: 1, limit: 50 });
      return extractSupportList(res);
    },
  });

  const tickets = useMemo(() => ticketsQuery.data ?? [], [ticketsQuery.data]);

  const filteredTickets = useMemo(() => {
    const cutoff = referenceNow - rangeDays * 24 * 60 * 60 * 1000;
    return tickets.filter((t) => {
      if (!t.createdAt) return true;
      const ms = new Date(t.createdAt).getTime();
      return Number.isNaN(ms) || ms >= cutoff;
    });
  }, [tickets, rangeDays, referenceNow]);

  const activeTicket = useMemo(
    () => tickets.find((t) => t.id === selectedTicketId) ?? null,
    [tickets, selectedTicketId]
  );

  const createTicketMutation = useMutation({
    mutationFn: (payload: { subject: string; message: string; category?: string }) =>
      supportApi.createTicket({
        subject: payload.subject,
        message: payload.message,
        category: payload.category,
        channel: "WEB",
        ...(organizationId ? { organizationId } : {}),
      }),
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({ queryKey: ["support", "tickets", "me"] });
      const created = res?.data;
      setModalOpen(false);
      setReqSubject("");
      setReqMessage("");
      if (created?.id) setSelectedTicketId(created.id);
      toast.success(
        created?.ticketNo
          ? `Support ticket ${created.ticketNo} created!`
          : "Support ticket created!"
      );
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Could not create support request."));
    },
  });

  const feedbackMutation = useMutation({
    mutationFn: (payload: { ticketId: string; rating: number; feedbackComment?: string }) =>
      supportApi.submitFeedback(payload.ticketId, {
        rating: payload.rating,
        feedbackComment: payload.feedbackComment || undefined,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["support", "tickets", "me"] });
      setFeedbackComment("");
      toast.success("Thank you for rating our support!");
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Could not submit feedback."));
    },
  });

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return POPULAR_ARTICLES;
    return POPULAR_ARTICLES.filter(
      (a) =>
        a.title.toLowerCase().includes(q) || a.answer.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const handleSubmitTicket = (e: React.FormEvent) => {
    e.preventDefault();
    const validTicket = validateWithToast(supportTicketSchema, {
      subject: reqSubject,
      message: reqMessage,
      category: reqCategory,
    });
    if (!validTicket) return;
    createTicketMutation.mutate(validTicket);
  };

  const handleExportTickets = () => {
    const rows = (activeTicket ? [activeTicket] : filteredTickets).map((t) => {
      const code = t.ticketNo || t.id;
      const cat = t.category || "General";
      const status = formatStatusLabel(t.status);
      const updated = formatDateLabel(t.updatedAt || t.createdAt);
      return `"${code}","${t.subject.replace(/"/g, '""')}","${cat}","${status}","${updated}"`;
    });
    const csv = ["Ticket ID,Subject,Category,Status,Last Update", ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = activeTicket
      ? `ticket-${activeTicket.ticketNo || activeTicket.id}.csv`
      : "support-requests.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (activeTicket) {
    const initials =
      fullName
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? "")
        .join("") || "RS";
    const canRateTicket =
      (activeTicket.status === "RESOLVED" || activeTicket.status === "CLOSED") &&
      !activeTicket.rating;

    return (
      <div className="space-y-4 font-jakarta pb-10">
        <div className="bg-white rounded-2xl border border-slate-100 px-6 py-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-[22px] font-bold text-[#0B132B]">
              Raised Support Request
            </h1>
            <p className="text-[12px] text-slate-500 mt-0.5">
              Track Status And View Updates From Roofin Support.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSelectedTicketId(null)}
              className="h-9 px-4 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft size={13} />
              <span>Back To Requests</span>
            </button>
            <button
              type="button"
              onClick={handleExportTickets}
              className="h-9 px-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[12px] font-medium text-[#0B132B] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download size={13} className="text-slate-500" />
              <span>Export</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] grid grid-cols-2 sm:grid-cols-6 gap-4 items-center text-[12px]">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
              <FileText size={17} />
            </span>
            <div>
              <div className="text-[10.5px] text-slate-400">Ticket ID</div>
              <div className="font-bold text-[#0B132B]">
                {activeTicket.ticketNo || activeTicket.id.slice(0, 8)}
              </div>
            </div>
          </div>

          <div>
            <div className="text-[10.5px] text-slate-400">Subject</div>
            <div className="font-bold text-[#0B132B] truncate">{activeTicket.subject}</div>
          </div>
          <div>
            <div className="text-[10.5px] text-slate-400">Category</div>
            <div className="font-bold text-[#0B132B]">{activeTicket.category || "General"}</div>
          </div>
          <div>
            <div className="text-[10.5px] text-slate-400">Created On</div>
            <div className="font-bold text-[#0B132B]">{formatDateLabel(activeTicket.createdAt)}</div>
          </div>
          <div>
            <div className="text-[10.5px] text-slate-400">Last Updated</div>
            <div className="font-bold text-[#0B132B]">
              {formatDateLabel(activeTicket.updatedAt || activeTicket.createdAt)}
            </div>
          </div>
          <div>
            <div className="text-[10.5px] text-slate-400">Status</div>
            <div className="font-bold text-[#0B132B]">{formatStatusLabel(activeTicket.status)}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
                  <MessageCircle size={17} />
                </span>
                <div>
                  <h2 className="text-[15px] font-bold text-[#0B132B]">Conversation</h2>
                  <p className="text-[11px] text-slate-400">
                    Your request details and Roofin Support team response.
                  </p>
                </div>
              </div>

              <div className="space-y-4 pt-2">
                <div className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-full bg-[#1865F2] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-1">
                    {initials}
                  </span>
                  <div className="flex-1 rounded-xl p-3.5 text-[12px] leading-relaxed bg-[#F4F8FF] border border-[#E4EDFF]">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold text-[#0B132B]">{fullName} (You)</span>
                      <span className="text-[10.5px] text-slate-400">
                        {formatDateLabel(activeTicket.createdAt)}
                      </span>
                    </div>
                    <p className="text-slate-700 whitespace-pre-wrap">{activeTicket.message}</p>
                  </div>
                </div>

                {activeTicket.backendReply ? (
                  <div className="flex items-start gap-3">
                    <span className="w-9 h-9 rounded-full bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0 mt-1">
                      <Headphones size={15} />
                    </span>
                    <div className="flex-1 rounded-xl p-3.5 text-[12px] leading-relaxed bg-white border border-slate-200">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-bold text-[#0B132B]">Roofin Support Team</span>
                        <span className="text-[10.5px] text-slate-400">
                          {formatDateLabel(activeTicket.updatedAt)}
                        </span>
                      </div>
                      <p className="text-slate-700 whitespace-pre-wrap">
                        {activeTicket.backendReply}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3">
                    <span className="w-9 h-9 rounded-full bg-[#8B5CF6] text-white flex items-center justify-center shrink-0 mt-1">
                      <Headphones size={15} />
                    </span>
                    <div className="flex-1 rounded-xl p-3.5 text-[12px] leading-relaxed bg-[#F4F8FF] border border-[#E4EDFF]">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-bold text-[#0B132B]">Ticket Update</span>
                        <span className="text-[10.5px] text-slate-400">
                          {formatDateLabel(activeTicket.createdAt)}
                        </span>
                      </div>
                      <p className="text-slate-700">
                        Your support request has been received and queued for our Operations team.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {canRateTicket && (
              <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
                <h3 className="text-[14px] font-bold text-[#0B132B]">
                  Rate Support Experience
                </h3>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        size={18}
                        className={
                          star <= rating
                            ? "text-amber-400 fill-amber-400"
                            : "text-slate-300"
                        }
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={feedbackComment}
                  onChange={(e) => setFeedbackComment(e.target.value)}
                  placeholder="Optional feedback about your resolution..."
                  className="w-full p-3 rounded-xl border border-slate-200 text-xs text-[#0B132B] placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] resize-none"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={feedbackMutation.isPending}
                    onClick={() =>
                      feedbackMutation.mutate({
                        ticketId: activeTicket.id,
                        rating,
                        feedbackComment: feedbackComment.trim() || undefined,
                      })
                    }
                    className="h-9 px-5 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-[12px] font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {feedbackMutation.isPending ? "Submitting..." : "Submit Feedback"}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
                  <Users size={17} />
                </span>
                <div>
                  <h3 className="text-[14px] font-bold text-[#0B132B]">Support Details</h3>
                  <p className="text-[10.5px] text-slate-400">
                    Key Information About This Support Request.
                  </p>
                </div>
              </div>

              <div className="divide-y divide-slate-100 text-[11.5px]">
                {[
                  { label: "Requester", val: fullName },
                  { label: "Email", val: userEmail || "—" },
                  { label: "Phone", val: userPhone },
                  {
                    label: "Seller Type",
                    val:
                      workspace?.type === "ORGANIZATION"
                        ? "Organization Seller"
                        : "Individual Seller",
                  },
                  {
                    label: "Workspace",
                    val:
                      workspace?.label ||
                      (workspace?.type === "ORGANIZATION"
                        ? "Organization Workspace"
                        : "Individual"),
                  },
                ].map((r) => (
                  <div key={r.label} className="py-2 flex items-center justify-between gap-2">
                    <span className="text-slate-400">{r.label}</span>
                    <span className="font-semibold text-[#0B132B] truncate max-w-[170px]">
                      {r.val}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
              <h3 className="text-[14px] font-bold text-[#0B132B]">Quick Actions</h3>
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href="tel:+919875846822"
                  className="h-9 rounded-lg border border-blue-200 text-[#1865F2] hover:bg-[#F4F8FF] text-[11px] font-semibold flex items-center justify-center"
                >
                  Call Support
                </a>
                <button
                  type="button"
                  onClick={handleExportTickets}
                  className="h-9 rounded-lg border border-blue-200 text-[#1865F2] hover:bg-[#F4F8FF] text-[11px] font-semibold cursor-pointer"
                >
                  Download Ticket
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 font-jakarta pb-10">
      <div className="bg-white rounded-2xl border border-slate-100 px-6 py-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-[#0B132B]">Help &amp; Support</h1>
          <p className="text-[12px] text-slate-500 mt-0.5">
            Get Quick Assistance, Find Answer, Or Raise A Support Request.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="relative flex items-center">
            <Calendar size={13} className="absolute left-3 text-slate-500 pointer-events-none" />
            <select
              value={rangeDays}
              onChange={(e) => setRangeDays(Number(e.target.value))}
              className="h-9 pl-8 pr-6 rounded-lg border border-slate-200 bg-white text-[12px] font-medium text-[#0B132B] focus:outline-none cursor-pointer"
            >
              <option value={7}>Last 7 Days</option>
              <option value={30}>Last 30 Days</option>
              <option value={90}>Last 90 Days</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleExportTickets}
            className="h-9 px-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[12px] font-medium text-[#0B132B] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={13} className="text-slate-500" />
            <span>Export</span>
          </button>
        </div>
      </div>

      <div className="relative rounded-2xl bg-gradient-to-r from-[#EEF4FF] via-[#F4F8FF] to-[#E6F0FF] border border-[#E0EAFF] p-6 sm:px-8 overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-7 space-y-3 z-10">
          <h2 className="text-[22px] sm:text-[26px] font-bold text-[#0B132B] leading-tight">
            How can we <span className="text-[#1865F2]">help you</span> today?
          </h2>
          <p className="text-[12.5px] text-slate-600">
            Find Guides, Solutions, And Support For Everything On Roofin.
          </p>
          <div className="relative max-w-xl">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search For Help Articles On Roofin..."
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-slate-200 text-[12px] text-[#0B132B] placeholder:text-slate-400 focus:outline-none focus:border-[#1865F2] shadow-2xs"
            />
          </div>
        </div>

        <div className="hidden lg:flex lg:col-span-5 justify-end items-end h-36 relative">
          <Image
            src="/images/contact/contact_girl_doc.png"
            alt="Roofin Support"
            width={220}
            height={145}
            className="h-36 w-auto object-contain object-bottom"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="bg-white rounded-2xl border border-slate-100 hover:border-[#1865F2] p-4 flex items-center gap-3 text-left shadow-[0_2px_10px_rgba(15,23,42,0.03)] cursor-pointer transition-colors"
        >
          <span className="w-10 h-10 rounded-xl bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
            <Headphones size={18} />
          </span>
          <div>
            <div className="text-[12.5px] font-bold text-[#0B132B]">
              Raise a support request
            </div>
            <div className="text-[10.5px] text-slate-500">Get help from our team</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            if (tickets[0]) {
              setSelectedTicketId(tickets[0].id);
            } else {
              setModalOpen(true);
            }
          }}
          className="bg-white rounded-2xl border border-slate-100 hover:border-[#1865F2] p-4 flex items-center gap-3 text-left shadow-[0_2px_10px_rgba(15,23,42,0.03)] cursor-pointer transition-colors"
        >
          <span className="w-10 h-10 rounded-xl bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
            <MessageCircle size={18} />
          </span>
          <div>
            <div className="text-[12.5px] font-bold text-[#0B132B]">Track Tickets</div>
            <div className="text-[10.5px] text-slate-500">
              View live responses &amp; status
            </div>
          </div>
        </button>

        <a
          href="tel:+919875846822"
          className="bg-white rounded-2xl border border-slate-100 hover:border-[#1865F2] p-4 flex items-center gap-3 text-left shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-colors"
        >
          <span className="w-10 h-10 rounded-xl bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
            <Phone size={18} />
          </span>
          <div>
            <div className="text-[12.5px] font-bold text-[#0B132B]">Call us</div>
            <div className="text-[10.5px] text-slate-500">+91 9875846822</div>
          </div>
        </a>

        <a
          href="mailto:support@roofin.com"
          className="bg-white rounded-2xl border border-slate-100 hover:border-[#1865F2] p-4 flex items-center gap-3 text-left shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-colors"
        >
          <span className="w-10 h-10 rounded-xl bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
            <Mail size={18} />
          </span>
          <div>
            <div className="text-[12.5px] font-bold text-[#0B132B]">Email us</div>
            <div className="text-[10.5px] text-slate-500">support@roofin.com</div>
          </div>
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <div>
            <h2 className="text-[16px] font-bold text-[#0B132B]">Help Topics</h2>
            <p className="text-[11px] text-slate-400">
              Explore guides and solutions by category.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {HELP_TOPICS.map((topic) => (
              <button
                key={topic.id}
                type="button"
                onClick={() => {
                  setReqCategory(topic.title);
                  setModalOpen(true);
                }}
                className="p-3.5 rounded-xl border border-slate-100 hover:border-[#1865F2] bg-white text-left flex items-center gap-3 cursor-pointer transition-colors"
              >
                <span
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${topic.bg}`}
                >
                  {topic.icon}
                </span>
                <div className="min-w-0">
                  <div className="text-[12px] font-bold text-[#0B132B] truncate">
                    {topic.title}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate mt-0.5">
                    {topic.desc}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
          <div>
            <h2 className="text-[16px] font-bold text-[#0B132B]">Popular articles</h2>
            <p className="text-[11px] text-slate-400">
              Explore guides and solutions by articles.
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredArticles.map((art) => {
              const isOpen = expandedArticle === art.title;
              return (
                <div key={art.title} className="py-2.5">
                  <button
                    type="button"
                    onClick={() => setExpandedArticle(isOpen ? null : art.title)}
                    className="w-full flex items-center justify-between gap-2 text-left text-[11.5px] font-medium text-[#0B132B] hover:text-[#1865F2] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <FileText size={13} className="text-slate-400 shrink-0" />
                      <span className="truncate">{art.title}</span>
                    </span>
                    <ChevronRight
                      size={13}
                      className={`text-slate-400 transition-transform shrink-0 ${
                        isOpen ? "rotate-90 text-[#1865F2]" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2 pl-5 text-[11px] text-slate-500 leading-relaxed">
                      {art.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-bold text-[#0B132B]">
              My support requests
            </h2>
            <p className="text-[11px] text-slate-400">
              Track And Manage Your Raised Support Requests.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="h-9 px-4 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={14} />
            <span>Add Request</span>
          </button>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-100">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#F4F8FF] text-[11.5px] font-bold text-[#0B132B]">
              <tr>
                <th className="py-3 px-4">Request ID</th>
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Last Update</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[12px]">
              {ticketsQuery.isLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 size={14} className="animate-spin text-[#1865F2]" />
                      Loading support requests...
                    </span>
                  </td>
                </tr>
              ) : filteredTickets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No support requests yet. Click &ldquo;+ Add Request&rdquo; if you need help.
                  </td>
                </tr>
              ) : (
                filteredTickets.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-semibold text-[#0B132B]">
                      {t.ticketNo || t.id.slice(0, 8)}
                    </td>
                    <td className="py-3 px-4 text-[#0B132B]">{t.subject}</td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EAF1FF] text-[#1D4ED8] text-[10.5px] font-semibold">
                        {t.category || "General"}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold ${
                          t.status === "RESOLVED" || t.status === "CLOSED"
                            ? "bg-[#DCFCE7] text-[#15803D]"
                            : "bg-[#FFEDD5] text-[#EA580C]"
                        }`}
                      >
                        {formatStatusLabel(t.status)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {formatDateLabel(t.updatedAt || t.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => setSelectedTicketId(t.id)}
                        className="px-4 h-7 rounded-md bg-[#1865F2] hover:bg-blue-700 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 font-jakarta">
          <div className="w-full max-w-[420px] rounded-2xl bg-white border border-slate-100 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[19px] font-bold text-[#1865F2]">
                Support Request Form
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmitTicket} className="space-y-3.5">
              <div>
                <label className="block text-[12px] font-semibold text-[#0B132B] mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={reqName}
                  onChange={(e) => setReqName(e.target.value)}
                  readOnly
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#0B132B] mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={reqEmail}
                  onChange={(e) => setReqEmail(e.target.value)}
                  readOnly
                  placeholder="your@email.com"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#0B132B] mb-1">
                  Category
                </label>
                <select
                  value={reqCategory}
                  onChange={(e) => setReqCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-xs text-[#0B132B] bg-white focus:outline-none focus:border-[#1865F2]"
                >
                  {HELP_TOPICS.map((topic) => (
                    <option key={topic.id} value={topic.title}>
                      {topic.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#0B132B] mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  value={reqSubject}
                  onChange={(e) => setReqSubject(e.target.value)}
                  required
                  placeholder="e.g. Need help with lead enquiries"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-xs text-[#0B132B] focus:outline-none focus:border-[#1865F2]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#0B132B] mb-1">
                  Message
                </label>
                <textarea
                  rows={4}
                  value={reqMessage}
                  onChange={(e) => setReqMessage(e.target.value)}
                  required
                  placeholder="Describe your issue or question (min 10 characters)..."
                  className="w-full p-3 rounded-lg border border-slate-200 text-xs text-[#0B132B] focus:outline-none focus:border-[#1865F2] resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-9 px-4 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createTicketMutation.isPending}
                  className="h-9 px-5 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {createTicketMutation.isPending ? "Submitting..." : "Submit Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
