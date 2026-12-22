"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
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
  Lock,
  Mail,
  MessageCircle,
  Paperclip,
  Phone,
  Plus,
  Search,
  Send,
  Users,
  X,
} from "lucide-react";
import { useAppSelector } from "@/store/hooks";
import { usePermissions } from "@/helpers/usePermissions";
import toast from "react-hot-toast";

export interface TicketMessage {
  id: string;
  sender: "user" | "support" | "system";
  senderName: string;
  time: string;
  text: string;
  attachment?: string;
}

export interface SupportTicket {
  id: string;
  subject: string;
  category: string;
  status: "In Progress" | "Resolved" | "Open";
  createdAt: string;
  lastUpdate: string;
  assignedTo: string;
  messages: TicketMessage[];
}

export const POPULAR_ARTICLES = [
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

export const SUPPORT_STORAGE_KEY_PREFIX = "roofin_support_tickets_v1";

export function loadSupportTickets(key: string): SupportTicket[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSupportTickets(key: string, tickets: SupportTicket[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(tickets));
  } catch {
    // Ignore storage quota issues
  }
}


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

export default function HelpSupportPageView() {
  const user = useAppSelector((s) => s.auth.user);
  const { workspace } = usePermissions();

  const fullName =
    [user?.person?.firstName, user?.person?.lastName].filter(Boolean).join(" ") ||
    user?.email?.split("@")[0] ||
    "Roofin Seller";
  const userEmail = user?.email || "";
  const userPhone = (user as { phone?: string } | null)?.phone || "+91 —";
  const storageKey = `${SUPPORT_STORAGE_KEY_PREFIX}_${user?.id ?? "guest"}`;

  const [tickets, setTickets] = useState<SupportTicket[]>(() => loadSupportTickets(storageKey));
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedArticle, setExpandedArticle] = useState<string | null>(null);
  const [rangeDays, setRangeDays] = useState(30);

  // Support Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [reqName, setReqName] = useState(fullName);
  const [reqEmail, setReqEmail] = useState(userEmail);
  const [reqSubject, setReqSubject] = useState("");
  const [reqCategory, setReqCategory] = useState("Lead / Property Enquiry");
  const [reqMessage, setReqMessage] = useState("");

  // Ticket Reply State
  const [replyText, setReplyText] = useState("");
  const [replyFileName, setReplyFileName] = useState("");
  const replyFileRef = useRef<HTMLInputElement>(null);

  const persistTickets = (next: SupportTicket[]) => {
    setTickets(next);
    saveSupportTickets(storageKey, next);
  };

  const activeTicket = useMemo(
    () => tickets.find((t) => t.id === selectedTicketId) ?? null,
    [tickets, selectedTicketId]
  );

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
    if (!reqSubject.trim() || !reqMessage.trim()) {
      toast.error("Please enter Subject and Message.");
      return;
    }
    const nowStr = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    const timeStr = new Date().toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const newId = `#RQ-${Math.floor(10000 + Math.random() * 89999)}`;
    const ticket: SupportTicket = {
      id: newId,
      subject: reqSubject.trim(),
      category: reqCategory,
      status: "In Progress",
      createdAt: nowStr,
      lastUpdate: `${nowStr}, ${timeStr}`,
      assignedTo: "Roofin Support Team",
      messages: [
        {
          id: `${Date.now()}-1`,
          sender: "user",
          senderName: `${reqName.trim() || fullName} (You)`,
          time: nowStr,
          text: reqMessage.trim(),
        },
        {
          id: `${Date.now()}-2`,
          sender: "system",
          senderName: "Ticket Update",
          time: nowStr,
          text: "Your Support Request Has Been Received And Assigned To Our Support Team. We Are Reviewing The Details And Will Get Back To You Shortly.",
        },
      ],
    };

    const next = [ticket, ...tickets];
    persistTickets(next);
    setModalOpen(false);
    setReqSubject("");
    setReqMessage("");
    setSelectedTicketId(newId);
    toast.success(`Support ticket ${newId} created!`);
  };

  const handleSendReply = () => {
    if (!activeTicket || !replyText.trim()) return;
    const nowStr = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    const updated = tickets.map((t) =>
      t.id === activeTicket.id
        ? {
            ...t,
            lastUpdate: nowStr,
            messages: [
              ...t.messages,
              {
                id: `${Date.now()}`,
                sender: "user" as const,
                senderName: `${fullName} (You)`,
                time: nowStr,
                text: replyText.trim(),
                attachment: replyFileName || undefined,
              },
            ],
          }
        : t
    );
    persistTickets(updated);
    setReplyText("");
    setReplyFileName("");
    toast.success("Reply sent to support team.");
  };

  const handleMarkResolved = () => {
    if (!activeTicket) return;
    const updated = tickets.map((t) =>
      t.id === activeTicket.id
        ? { ...t, status: "Resolved" as const }
        : t
    );
    persistTickets(updated);
    toast.success("Ticket marked as Resolved.");
  };

  const handleExportTickets = () => {
    const rows = (activeTicket ? [activeTicket] : tickets).map((t) =>
      `"${t.id}","${t.subject.replace(/"/g, '""')}","${t.category}","${t.status}","${t.lastUpdate}"`
    );
    const csv = ["Ticket ID,Subject,Category,Status,Last Update", ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = activeTicket ? `ticket-${activeTicket.id}.csv` : "support-requests.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  /* -------------------------------------------------------------------------
     VIEW 2: RAISED SUPPORT REQUEST DETAIL (Figma Screenshot 4 1:1)
     ------------------------------------------------------------------------- */
  if (activeTicket) {
    const initials =
      fullName
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? "")
        .join("") || "RS";

    return (
      <div className="space-y-4 font-jakarta pb-10">
        {/* Header */}
        <div className="bg-white rounded-2xl border border-slate-100 px-6 py-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-[22px] font-bold text-[#0B132B]">
              Raised Support Request
            </h1>
            <p className="text-[12px] text-slate-500 mt-0.5">
              Track, Manage And Respond To Your Support Ticket.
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

        {/* Ticket Summary Bar */}
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] grid grid-cols-2 sm:grid-cols-6 gap-4 items-center text-[12px]">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
              <FileText size={17} />
            </span>
            <div>
              <div className="text-[10.5px] text-slate-400">Ticket ID</div>
              <div className="font-bold text-[#0B132B]">{activeTicket.id}</div>
            </div>
          </div>

          <div>
            <div className="text-[10.5px] text-slate-400">Subject</div>
            <div className="font-bold text-[#0B132B] truncate">{activeTicket.subject}</div>
          </div>
          <div>
            <div className="text-[10.5px] text-slate-400">Category</div>
            <div className="font-bold text-[#0B132B]">{activeTicket.category}</div>
          </div>
          <div>
            <div className="text-[10.5px] text-slate-400">Created ON</div>
            <div className="font-bold text-[#0B132B]">{activeTicket.createdAt}</div>
          </div>
          <div>
            <div className="text-[10.5px] text-slate-400">Last Updated</div>
            <div className="font-bold text-[#0B132B]">{activeTicket.lastUpdate}</div>
          </div>
          <div>
            <div className="text-[10.5px] text-slate-400">Assigned To</div>
            <div className="font-bold text-[#0B132B]">{activeTicket.assignedTo}</div>
          </div>
        </div>

        {/* Main 2 Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Conversation + Reply */}
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
                  <MessageCircle size={17} />
                </span>
                <div>
                  <h2 className="text-[15px] font-bold text-[#0B132B]">Conversation</h2>
                  <p className="text-[11px] text-slate-400">
                    View The Full Conversation And Updates For This Support Request.
                  </p>
                </div>
              </div>

              <div className="space-y-4 pt-2">
                {activeTicket.messages.map((msg) => (
                  <div key={msg.id} className="flex items-start gap-3">
                    {msg.sender === "user" ? (
                      <span className="w-9 h-9 rounded-full bg-[#1865F2] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-1">
                        {initials}
                      </span>
                    ) : msg.sender === "system" ? (
                      <span className="w-9 h-9 rounded-full bg-[#8B5CF6] text-white flex items-center justify-center shrink-0 mt-1">
                        <Headphones size={15} />
                      </span>
                    ) : (
                      <span className="w-9 h-9 rounded-full bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0 mt-1">
                        <Headphones size={15} />
                      </span>
                    )}

                    <div
                      className={`flex-1 rounded-xl p-3.5 text-[12px] leading-relaxed ${
                        msg.sender === "support"
                          ? "bg-white border border-slate-200"
                          : "bg-[#F4F8FF] border border-[#E4EDFF]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-bold text-[#0B132B]">{msg.senderName}</span>
                        <span className="text-[10.5px] text-slate-400">{msg.time}</span>
                      </div>
                      <p className="text-slate-700">{msg.text}</p>
                      {msg.attachment && (
                        <span className="inline-flex items-center gap-1 mt-2 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-[10.5px] text-[#1865F2] font-semibold">
                          <Paperclip size={11} />
                          {msg.attachment}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Reply To Support Team */}
            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
              <h3 className="text-[14px] font-bold text-[#0B132B]">
                Reply To Support Team
              </h3>
              <div className="border border-slate-200 rounded-xl p-3">
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type Your Message Here"
                  className="w-full text-xs text-[#0B132B] placeholder:text-slate-400 focus:outline-none resize-none"
                />
                <div className="text-right text-[10.5px] text-slate-400">
                  {replyText.length}/1000
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <input
                    ref={replyFileRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    className="hidden"
                    onChange={(e) =>
                      setReplyFileName(e.target.files?.[0]?.name || "")
                    }
                  />
                  <button
                    type="button"
                    onClick={() => replyFileRef.current?.click()}
                    className="h-9 px-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11.5px] font-semibold text-[#0B132B] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Paperclip size={13} />
                    <span>Attach File</span>
                  </button>
                  <span className="text-[10.5px] text-slate-400">
                    {replyFileName || "Up To 10 MB (PDF, JPG, PNG, DOC)"}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleSendReply}
                  className="h-9 px-5 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send size={13} />
                  <span>Send Reply</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Sidebar Cards */}
          <div className="lg:col-span-4 space-y-4">
            {/* Support Details */}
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
                    val: workspace?.type === "ORGANIZATION" ? "Organization Seller" : "Real Estate Agent",
                  },
                  {
                    label: "Organisation",
                    val:
                      workspace?.type === "ORGANIZATION"
                        ? "Organization Workspace"
                        : "Individual",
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

            {/* Quick Actions */}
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
                  onClick={handleMarkResolved}
                  className="h-9 rounded-lg border border-emerald-200 bg-[#ECFDF5] text-[#059669] hover:bg-emerald-100 text-[11px] font-semibold cursor-pointer"
                >
                  Mark As Resolved
                </button>
                <button
                  type="button"
                  onClick={handleExportTickets}
                  className="h-9 rounded-lg border border-blue-200 text-[#1865F2] hover:bg-[#F4F8FF] text-[11px] font-semibold cursor-pointer"
                >
                  Download Ticket
                </button>
                <button
                  type="button"
                  onClick={() => toast.success("Reminder pinged to Roofin Support.")}
                  className="h-9 rounded-lg border border-blue-200 text-[#1865F2] hover:bg-[#F4F8FF] text-[11px] font-semibold cursor-pointer"
                >
                  Resend Request
                </button>
              </div>
            </div>

            {/* Activity Timeline */}
            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3.5">
              <h3 className="text-[14px] font-bold text-[#0B132B]">Activity Timeline</h3>
              <div className="space-y-3 text-[11px]">
                {[
                  {
                    title: "Request Submitted",
                    sub: "Your Support Request Was Created.",
                    right: activeTicket.createdAt,
                    done: true,
                  },
                  {
                    title: "Assigned To Support Team",
                    sub: "Assigned To Lead Support Team.",
                    right: activeTicket.createdAt,
                    done: true,
                  },
                  {
                    title: activeTicket.status === "Resolved" ? "Resolved" : "In Progress",
                    sub: "We Are Investigating Your Issue.",
                    right: activeTicket.lastUpdate,
                    done: activeTicket.status === "Resolved",
                  },
                  {
                    title: "Expected Resolution",
                    sub: "Estimated response window",
                    right: "Within 6 Hours",
                    pill: true,
                  },
                ].map((step) => (
                  <div key={step.title} className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <span
                        className={`w-4 h-4 rounded-full mt-0.5 shrink-0 border-2 ${
                          step.done
                            ? "bg-[#1865F2] border-[#1865F2]"
                            : "bg-white border-[#1865F2]"
                        }`}
                      />
                      <div>
                        <div className="font-bold text-[#0B132B]">{step.title}</div>
                        <div className="text-[10px] text-slate-400">{step.sub}</div>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] shrink-0 ${
                        step.pill
                          ? "px-2 py-0.5 rounded-full bg-[#EAF1FF] text-[#1865F2] font-semibold"
                          : "text-slate-400"
                      }`}
                    >
                      {step.right}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* -------------------------------------------------------------------------
     VIEW 1: MAIN HELP & SUPPORT HUB (Figma Screenshot 2 & 3 Modal)
     ------------------------------------------------------------------------- */
  return (
    <div className="space-y-4 font-jakarta pb-10">
      {/* Header Banner */}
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

      {/* Hero Search Card */}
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
              placeholder="Search For Help Article, And Support For Everything On Roofin."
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
            className="object-contain object-bottom"
          />
        </div>
      </div>

      {/* 4 Contact Action Cards */}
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
            <div className="text-[12.5px] font-bold text-[#0B132B]">Live chat</div>
            <div className="text-[10.5px] text-slate-500">
              Chat with our support team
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

      {/* Help Topics + Popular Articles */}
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
                    onClick={() =>
                      setExpandedArticle(isOpen ? null : art.title)
                    }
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

      {/* My Support Requests Table */}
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
              {tickets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No support requests yet. Click &ldquo;+ Add Request&rdquo; if you need help.
                  </td>
                </tr>
              ) : (
                tickets.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-semibold text-[#0B132B]">{t.id}</td>
                    <td className="py-3 px-4 text-[#0B132B]">{t.subject}</td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EAF1FF] text-[#1D4ED8] text-[10.5px] font-semibold">
                        {t.category}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold ${
                          t.status === "Resolved"
                            ? "bg-[#DCFCE7] text-[#15803D]"
                            : "bg-[#FFEDD5] text-[#EA580C]"
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{t.lastUpdate}</td>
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

      {/* Support Request Form Modal (Figma Screenshot 3 1:1) */}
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
                  required
                  className="w-full h-10 px-3 rounded-lg border border-blue-200 text-xs text-[#0B132B] focus:outline-none focus:border-[#1865F2]"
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
                  required
                  placeholder="your@email.com"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-xs text-[#0B132B] focus:outline-none focus:border-[#1865F2]"
                />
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
                  placeholder="Describe your issue or question..."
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
                  className="h-9 px-5 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
