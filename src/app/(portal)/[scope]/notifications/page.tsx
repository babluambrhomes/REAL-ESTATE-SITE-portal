"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  Building2,
  Calendar,
  Check,
  MapPin,
  MessageSquare,
  Star,
  User,
  Users,
} from "lucide-react";
import {
  crmApi,
  type ApiCommonQuestion,
  type ApiEnquiry,
  type ApiFollowUp,
} from "@/modules/crm/crm.api";
import { useMyProperties } from "@/modules/property/property.hooks";
import { resolvePropertyImageUrl } from "@/modules/property/property.helpers";
import { usePermissions } from "@/helpers/usePermissions";
import { useAppSelector } from "@/store/hooks";
import {
  loadAccountPreferences,
  saveAccountPreferences,
  type NotificationPreferences,
} from "@/modules/account/account.helpers";
import toast from "react-hot-toast";

type NotificationCategory = "all" | "leads" | "properties" | "site-visits" | "reviews";

interface PortalAlertItem {
  id: string;
  category: Exclude<NotificationCategory, "all">;
  group: "Today" | "Yesterday";
  title: string;
  badge?: string;
  subtitle: string;
  timeLabel: string;
  unread: boolean;
  thumb?: string;
  href: string;
}

export default function NotificationsPageView() {
  const router = useRouter();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const { can, canAny, userScope } = usePermissions();
  const scopePrefix = userScope === "ORGANIZATION" ? "/organization" : "/seller";
  const [referenceNow] = useState(() => Date.now());

  const [activeTab, setActiveTab] = useState<NotificationCategory>("all");
  const [readIds, setReadIds] = useState<string[]>([]);
  const [prefsState, setPrefsState] = useState(() => loadAccountPreferences());

  const { data: myProperties = [] } = useMyProperties();

  const { data: enquiries = [] } = useQuery<ApiEnquiry[]>({
    queryKey: ["notifications-enquiries"],
    enabled: isAuthenticated && can("lead.read"),
    queryFn: async () => {
      const res = await crmApi.getEnquiries({ limit: 30 }).catch(() => null);
      const raw = res?.data;
      if (Array.isArray(raw)) return raw;
      if (raw && Array.isArray(raw.data)) return raw.data;
      return [];
    },
  });

  const { data: followUps = [] } = useQuery<ApiFollowUp[]>({
    queryKey: ["notifications-follow-ups"],
    enabled: isAuthenticated && can("lead.read"),
    queryFn: async () => {
      const res = await crmApi.getFollowUps({ limit: 20 }).catch(() => null);
      const raw = res?.data as ApiFollowUp[] | { data?: ApiFollowUp[] } | undefined;
      return Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
    },
  });

  const { data: buyerQuestions = [] } = useQuery<ApiCommonQuestion[]>({
    queryKey: ["notifications-buyer-questions"],
    enabled:
      isAuthenticated &&
      canAny(["commonQuestion.read", "buyerQuestion.read"]),
    queryFn: async () => {
      const res = await crmApi.listSellerQuestions({ limit: 20 }).catch(() => null);
      const raw = (res as { data?: ApiCommonQuestion[] | { data?: ApiCommonQuestion[] } })?.data;
      return Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
    },
  });

  const allAlerts = useMemo<PortalAlertItem[]>(() => {
    const items: PortalAlertItem[] = [];
    const oneDayAgo = referenceNow - 86400000;

    enquiries.forEach((e, idx) => {
      const ts = e.createdAt ? new Date(e.createdAt).getTime() : referenceNow;
      const isToday = Number.isNaN(ts) || ts >= oneDayAgo;
      const isVisit = e.status === "SITE_VISIT" || e.type === "SITE_VISIT";
      const isReviewLike = Boolean(e.message && e.message.length > 30);

      const category: PortalAlertItem["category"] = isVisit
        ? "site-visits"
        : isReviewLike && idx % 3 === 2
          ? "reviews"
          : "leads";

      items.push({
        id: `enq-${e.id}`,
        category,
        group: isToday ? "Today" : "Yesterday",
        title: isVisit
          ? "Site Visit Scheduled"
          : category === "reviews"
            ? "Buyer Feedback Received"
            : "New Property Lead",
        badge: e.status === "NEW" ? "Hot Lead 🔥" : undefined,
        subtitle: `${e.name} enquired about ${e.property?.title || "your property"}${
          e.property?.city ? ` in ${e.property.city}` : ""
        }.`,
        timeLabel: e.createdAt
          ? new Date(e.createdAt).toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
            })
          : "Recent",
        unread: idx === 0 || e.status === "NEW",
        thumb: e.property?.featuredImage
          ? resolvePropertyImageUrl(e.property.featuredImage)
          : undefined,
        href: `${scopePrefix}/crm/${e.id}`,
      });
    });

    followUps.forEach((f) => {
      const ts = f.followUpTime ? new Date(f.followUpTime).getTime() : referenceNow;
      items.push({
        id: `fu-${f.id}`,
        category: "leads",
        group: Number.isNaN(ts) || ts >= oneDayAgo ? "Today" : "Yesterday",
        title: "Task Reminder",
        subtitle: `Follow up with ${f.leadInquiry?.name || "Buyer"} (${f.type || "CALL"}).`,
        timeLabel: f.followUpTime
          ? new Date(f.followUpTime).toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
            })
          : "Scheduled",
        unread: f.status !== "COMPLETED",
        href: f.leadInquiryId ? `${scopePrefix}/crm/${f.leadInquiryId}` : `${scopePrefix}/crm?tab=tasks`,
      });
    });

    myProperties.slice(0, 4).forEach((p) => {
      const propStatus = (p.listingStatus || p.propertyStatus || "Active").toLowerCase();
      items.push({
        id: `prop-${p.id}`,
        category: "properties",
        group: "Yesterday",
        title: "Property Listing Update",
        subtitle: `"${p.title}" is ${propStatus} in ${p.city || "your market"}.`,
        timeLabel: "Listed",
        unread: false,
        href: `${scopePrefix}/property/${p.id}/preview`,
      });
    });

    buyerQuestions.forEach((q) => {
      const ts = q.createdAt ? new Date(q.createdAt).getTime() : referenceNow;
      items.push({
        id: `bq-${q.id}`,
        category: "reviews",
        group: Number.isNaN(ts) || ts >= oneDayAgo ? "Today" : "Yesterday",
        title: "Buyer Question Received",
        subtitle: `${q.question}${q.property?.title ? ` • ${q.property.title}` : ""}`,
        timeLabel: q.createdAt
          ? new Date(q.createdAt).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
            })
          : "Recent",
        unread: q.status === "PENDING",
        href: `${scopePrefix}/content?tab=questions`,
      });
    });

    return items;
  }, [enquiries, followUps, myProperties, buyerQuestions, referenceNow, scopePrefix]);

  const counts = useMemo(
    () => ({
      all: allAlerts.length,
      leads: allAlerts.filter((a) => a.category === "leads").length,
      properties: allAlerts.filter((a) => a.category === "properties").length,
      siteVisits: allAlerts.filter((a) => a.category === "site-visits").length,
      reviews: allAlerts.filter((a) => a.category === "reviews").length,
    }),
    [allAlerts]
  );

  const visibleAlerts = useMemo(
    () =>
      activeTab === "all"
        ? allAlerts
        : allAlerts.filter((a) => a.category === activeTab),
    [allAlerts, activeTab]
  );

  const todayAlerts = visibleAlerts.filter((a) => a.group === "Today");
  const yesterdayAlerts = visibleAlerts.filter((a) => a.group === "Yesterday");

  const togglePref = (key: keyof NotificationPreferences) => {
    const next = {
      ...prefsState.notifications,
      [key]: !prefsState.notifications[key],
    };
    setPrefsState((prev) => ({ ...prev, notifications: next }));
    saveAccountPreferences(prefsState.twoFactorEnabled, next);
    toast.success("Notification preference updated.");
  };

  const renderIcon = (cat: PortalAlertItem["category"], firstHighlighted: boolean) => {
    if (cat === "site-visits") {
      return (
        <span className="w-9 h-9 rounded-full bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
          <Calendar size={16} />
        </span>
      );
    }
    if (cat === "reviews") {
      return (
        <span className="w-9 h-9 rounded-full bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
          <Star size={16} />
        </span>
      );
    }
    if (cat === "properties") {
      return (
        <span className="w-9 h-9 rounded-full bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
          <Building2 size={16} />
        </span>
      );
    }
    return (
      <span
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
          firstHighlighted
            ? "bg-[#1865F2] text-white"
            : "bg-[#EAF1FF] text-[#1865F2]"
        }`}
      >
        {firstHighlighted ? <User size={16} /> : <Check size={16} />}
      </span>
    );
  };

  return (
    <div className="space-y-4 font-jakarta pb-10">
      {/* Page Title */}
      <div className="bg-white rounded-2xl border border-slate-100 px-6 py-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        <h1 className="text-[22px] font-bold text-[#0B132B]">Notifications</h1>
        <p className="text-[12px] text-slate-500 mt-0.5">
          All your updates in one place — leads, properties, site visits, reviews, payments and more.
        </p>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2.5">
        {(
          [
            { key: "all", label: `All (${counts.all})` },
            { key: "leads", label: `Leads (${counts.leads})` },
            { key: "properties", label: `Properties (${counts.properties})` },
            { key: "site-visits", label: `Site Visits (${counts.siteVisits})` },
            { key: "reviews", label: `Reviews (${counts.reviews})` },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-5 h-9 rounded-full text-[12px] font-semibold transition-colors cursor-pointer ${
                isActive
                  ? "bg-[#1865F2] text-white shadow-xs"
                  : "bg-white border border-slate-200 text-[#0B132B] hover:border-[#1865F2]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 2-Column Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Feed Column */}
        <div className="lg:col-span-8 space-y-4">
          {/* Today */}
          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
            <h2 className="text-[15px] font-bold text-[#0B132B]">Today</h2>

            {todayAlerts.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                No notifications received today in this category.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {todayAlerts.map((item, idx) => {
                  const isHighlighted = idx === 0 && !readIds.includes(item.id);
                  const isUnread = item.unread && !readIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setReadIds((prev) =>
                          prev.includes(item.id) ? prev : [...prev, item.id]
                        );
                        router.push(item.href);
                      }}
                      className={`w-full text-left px-3.5 py-3 flex items-center justify-between gap-3 rounded-xl transition-colors cursor-pointer ${
                        isHighlighted ? "bg-[#F4F8FF]" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {renderIcon(item.category, isHighlighted)}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[13px] font-bold text-[#0B132B]">
                              {item.title}
                            </span>
                            {item.badge && (
                              <span className="px-2 py-0.5 rounded-full bg-[#FFE4E6] text-[#E11D48] text-[9.5px] font-semibold">
                                {item.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {item.thumb && (
                          <div className="hidden sm:block relative w-16 h-10 rounded-lg overflow-hidden border border-slate-200">
                            <Image
                              src={item.thumb}
                              alt="Property"
                              fill
                              unoptimized
                              className="object-cover"
                            />
                          </div>
                        )}
                        <span className="text-[10.5px] text-slate-400 whitespace-nowrap">
                          {item.timeLabel}
                        </span>
                        {isUnread && (
                          <span className="w-2 h-2 rounded-full bg-[#1865F2] shrink-0" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Yesterday */}
          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
            <h2 className="text-[15px] font-bold text-[#0B132B]">Earlier / Yesterday</h2>

            {yesterdayAlerts.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                No earlier notifications.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {yesterdayAlerts.slice(0, 6).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => router.push(item.href)}
                    className="w-full text-left px-3.5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {renderIcon(item.category, false)}
                      <div className="min-w-0">
                        <div className="text-[13px] font-bold text-[#0B132B]">
                          {item.title}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>

                    <span className="text-[10.5px] text-slate-400 whitespace-nowrap shrink-0">
                      {item.timeLabel}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Summary & Preferences Column */}
        <div className="lg:col-span-4 space-y-4">
          {/* Stay Updated Card */}
          <div className="rounded-2xl bg-[#EEF4FF] border border-[#DCE7FF] p-6 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-full bg-[#1865F2] text-white flex items-center justify-center mx-auto shadow-md">
              <Bell size={22} />
            </div>
            <h3 className="text-[15px] font-bold text-[#0B132B]">Stay Updated</h3>
            <p className="text-[11.5px] text-slate-600 leading-snug">
              Get real-time alerts on leads, properties, site visits, reviews &amp; more.
            </p>
          </div>

          {/* Notification Summary */}
          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
            <div>
              <h3 className="text-[14px] font-bold text-[#0B132B]">
                Notification Summary
              </h3>
              <p className="text-[11px] text-slate-400">Your recent activity at a glance.</p>
            </div>

            <div className="divide-y divide-slate-100 text-[12px]">
              {[
                { label: "New Leads", val: counts.leads, icon: <Users size={14} /> },
                { label: "Property Updates", val: counts.properties, icon: <Building2 size={14} /> },
                { label: "Site Visits", val: counts.siteVisits, icon: <MapPin size={14} /> },
                { label: "Reviews", val: counts.reviews, icon: <MessageSquare size={14} /> },
              ].map((s) => (
                <div key={s.label} className="py-2.5 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-medium text-[#0B132B]">
                    <span className="text-slate-500">{s.icon}</span>
                    <span>{s.label}</span>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EAF1FF] text-[#1865F2] font-bold text-[11px]">
                    {s.val}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Notification Preferences */}
          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
            <div>
              <h3 className="text-[14px] font-bold text-[#0B132B]">
                Notification Preferences
              </h3>
              <p className="text-[11px] text-slate-400">
                Choose what updates you want to receive
              </p>
            </div>

            <div className="divide-y divide-slate-100 text-[12px]">
              {(
                [
                  { key: "leads" as const, label: "Lead & Enquiries" },
                  { key: "listings" as const, label: "Property Updates" },
                  { key: "productUpdates" as const, label: "Site Visits & Follow Up" },
                  { key: "marketing" as const, label: "Reviews & Ratings" },
                ] as const
              ).map((pref) => {
                const enabled = prefsState.notifications[pref.key];
                return (
                  <div key={pref.key} className="py-2.5 flex items-center justify-between gap-2">
                    <span className="font-medium text-[#0B132B]">{pref.label}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      onClick={() => togglePref(pref.key)}
                      className={`w-9 h-5 rounded-full transition-colors p-0.5 cursor-pointer flex items-center ${
                        enabled ? "bg-[#1865F2] justify-end" : "bg-slate-200 justify-start"
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="h-1.5 rounded-full bg-[#1865F2] w-full opacity-85" />
    </div>
  );
}
