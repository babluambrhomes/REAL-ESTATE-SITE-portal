"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, ChevronDown, Download, Upload } from "lucide-react";
import toast from "react-hot-toast";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setSelectedWorkspace } from "@/store/workspace.slice";
import { useDashboardSummary } from "@/modules/dashboard/dashboard.hooks";
import { usePermissions } from "@/helpers/usePermissions";
import {
  getScopeHomePath,
  getScopedPortalPath,
  resolveUserScope,
} from "@/helpers/accessControl";
import { crmApi, type ApiEnquiry, type ApiFollowUp } from "@/modules/crm/crm.api";
import { useMyProperties } from "@/modules/property/property.hooks";
import { formatPriceInr, isPropertyLive } from "@/modules/property/property.helpers";
import {
  getIncompleteAccountTab,
  normalizePersonFullName,
} from "@/modules/account/account.helpers";
import type { Workspace } from "@/types";

function WorkspaceSwitcher() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const { workspaces, selectedWorkspaceId } = useAppSelector((state) => state.workspace);
  const user = useAppSelector((state) => state.auth.user);
  const [manualOpen, setManualOpen] = useState(false);
  const [selectionDismissed, setSelectionDismissed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const active = workspaces.find((workspace) => workspace.id === selectedWorkspaceId);
  const needsSelection = selectedWorkspaceId === null && workspaces.length > 0;
  const isOpen = needsSelection ? !selectionDismissed : manualOpen;

  const toggleOpen = () => {
    if (needsSelection) setSelectionDismissed((dismissed) => !dismissed);
    else setManualOpen((open) => !open);
  };

  useEffect(() => {
    if (!isOpen) return;
    const close = () => {
      if (needsSelection) setSelectionDismissed(true);
      else setManualOpen(false);
    };
    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) close();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, needsSelection]);

  const handleSelect = (workspace: Workspace) => {
    dispatch(setSelectedWorkspace(workspace.id));
    queryClient.removeQueries();
    setManualOpen(false);
    setSelectionDismissed(false);
    const targetHome = getScopeHomePath(resolveUserScope(workspace, user));
    if (targetHome && targetHome !== "/unauthorized") {
      router.replace(targetHome);
    }
    toast.success(`Switched to ${workspace.label}`);
  };

  if (workspaces.length === 0) {
    return (
      <button
        type="button"
        disabled
        className="flex h-11 cursor-not-allowed items-center rounded-xl border border-slate-200 bg-white px-3 text-[12px] font-bold text-slate-400 opacity-60"
      >
        No workspace
      </button>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={active ? `Workspace: ${active.label}` : "Select workspace"}
        onClick={toggleOpen}
        className="flex h-11 items-center gap-2.5 rounded-xl border border-slate-200 bg-white py-1 pl-3 pr-2.5 shadow-2xs transition-colors hover:border-[#1865F2] cursor-pointer"
      >
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-[12px] font-bold text-[#0B132B]">
            {active?.label ?? "Select workspace"}
          </span>
        </span>
        <ChevronDown
          size={14}
          className={`shrink-0 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Select workspace"
          className="absolute left-0 top-full z-50 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl"
        >
          <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Switch workspace
          </p>
          {workspaces.map((workspace) => {
            const isActive = workspace.id === selectedWorkspaceId;
            return (
              <button
                key={workspace.id}
                type="button"
                role="option"
                aria-selected={isActive}
                onClick={() => handleSelect(workspace)}
                className={`mb-0.5 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                  isActive ? "bg-[#EAF2FF]" : "hover:bg-slate-50"
                }`}
              >
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-[12px] font-bold text-[#0B132B]">
                    {workspace.label}
                  </span>
                </span>
                {isActive && (
                  <Check size={15} className="shrink-0 text-[#1865F2]" strokeWidth={2.5} />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface PortalHeaderProps {
  onSearch?: (query: string) => void;
}

export const PortalHeader = ({ onSearch }: PortalHeaderProps) => {
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const workspaceId = useAppSelector((state) => state.workspace.selectedWorkspaceId);
  const router = useRouter();
  const pathname = usePathname();

  const [searchVal, setSearchVal] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMessages, setShowMessages] = useState(false);
  const [markedAllRead, setMarkedAllRead] = useState(false);

  const { data: dashboardSummary, isLoading: isSummaryLoading } = useDashboardSummary();
  const { can, canAny, userScope, isOperations } = usePermissions();
  const { data: myProperties = [] } = useMyProperties();

  const fallbackCompletion = useMemo(() => {
    const checks = [
      Boolean(user?.person?.firstName),
      Boolean(user?.person?.city),
      Boolean(user?.email),
      Boolean(user?.phone),
      dashboardSummary?.kyc?.status === "VERIFIED",
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [user, dashboardSummary]);

  const profilePercentage =
    dashboardSummary?.profile?.percentage !== undefined
      ? dashboardSummary.profile.percentage
      : isSummaryLoading
        ? undefined
        : fallbackCompletion;

  const crmHref = getScopedPortalPath(pathname, userScope, "/crm");
  const propertyHref = getScopedPortalPath(pathname, userScope, "/property");
  const accountHref = getScopedPortalPath(pathname, userScope, "/account");

  const completeProfileHref = useMemo(() => {
    const tab = getIncompleteAccountTab(dashboardSummary, user);
    return tab === "my-profile" ? accountHref : `${accountHref}?tab=${tab}`;
  }, [accountHref, dashboardSummary, user]);

  const quickSearchMatches = useMemo(() => {
    const q = searchVal.trim().toLowerCase();
    if (!q) return [];
    return myProperties
      .filter((p) =>
        [p.title, p.city, p.addressLine, p.propertyType]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(q))
      )
      .slice(0, 5);
  }, [myProperties, searchVal]);

  const { data: recentEnquiries = [] } = useQuery<ApiEnquiry[]>({
    queryKey: ["header", "recent-enquiries", workspaceId ?? "individual"],
    enabled: isAuthenticated && !isOperations && can("lead.read"),
    queryFn: async () => {
      const res = await crmApi.getEnquiries({ limit: 5 });
      const raw = res?.data;
      if (Array.isArray(raw)) return raw;
      if (raw && Array.isArray(raw.data)) return raw.data;
      return [];
    },
  });

  const { data: todayFollowUps = [] } = useQuery<ApiFollowUp[]>({
    queryKey: ["crm-follow-ups", "today", workspaceId ?? "individual"],
    enabled: isAuthenticated && !isOperations && can("lead.read"),
    retry: false,
    queryFn: async () => {
      try {
        const res = await crmApi.getTodayFollowUps();
        const raw = res?.data;
        if (Array.isArray(raw)) return raw;
        if (raw && Array.isArray(raw.data)) return raw.data;
        return [];
      } catch {
        return [];
      }
    },
  });

  const userName =
    normalizePersonFullName(user, null, user?.email || "");

  const pendingTodayFollowUps = todayFollowUps.filter(
    (f) => f.status !== "COMPLETED" && f.status !== "CANCELLED"
  );

  const unreadAlerts = markedAllRead
    ? []
    : recentEnquiries.filter((e) => e.status === "NEW" || e.status === "SITE_VISIT");

  const totalAlertCount = markedAllRead
    ? 0
    : unreadAlerts.length + pendingTodayFollowUps.length;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchFocused(false);
    if (onSearch) {
      onSearch(searchVal);
      return;
    }
    const trimmed = searchVal.trim();
    if (trimmed) {
      router.push(`${propertyHref}?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push(propertyHref);
    }
  };

  const operationsBreadcrumb = useMemo(() => {
    if (!isOperations) return null;
    if (pathname === "/operations") return null;
    if (pathname.startsWith("/operations/users")) return "Super Admin /Users";
    if (pathname.startsWith("/operations/properties")) return "Super Admin /Properties";
    if (pathname.startsWith("/operations/revenue")) return "Super Admin /Revenue";
    if (pathname.startsWith("/operations/content")) return "Super Admin /Content";
    if (pathname.startsWith("/operations/team")) return "Super Admin /Team";
    if (pathname.startsWith("/operations/help-support")) return "Super Admin /Support";
    if (pathname.startsWith("/operations/settings")) return "Super Admin /Settings";
    return "Super Admin";
  }, [isOperations, pathname]);

  return (
    <header className="w-full bg-transparent flex flex-col lg:flex-row lg:items-center justify-between gap-3 font-jakarta relative z-30">
      <div className="min-w-0">
        <h1
          title={isOperations ? operationsBreadcrumb ?? "Hello, Roofin" : `Hi, ${userName}`}
          className="text-[20px] sm:text-[22px] font-bold text-[#0B132B] tracking-tight truncate max-w-[260px] sm:max-w-[340px] xl:max-w-[400px]"
        >
          {isOperations ? operationsBreadcrumb ?? "Hello, Roofin" : `Hi, ${userName}`}
        </h1>
        {isOperations && (
          <p className="text-xs text-slate-500 mt-0.5">
            Here&apos;s what&apos;s happening on Roofin today.
          </p>
        )}
      </div>

      <div className="flex flex-wrap xl:flex-nowrap items-center gap-2 sm:gap-2.5 relative shrink-0">
        <WorkspaceSwitcher />

        {/* Search Bar Input */}
        {(isOperations || can("property.read")) && (
          <div className="relative w-full sm:w-[240px] lg:w-[240px]">
            <form
              onSubmit={(e) => {
                if (isOperations) {
                  e.preventDefault();
                  const trimmed = searchVal.trim();
                  if (trimmed) {
                    router.push(`/operations/properties?search=${encodeURIComponent(trimmed)}`);
                  }
                  return;
                }
                handleSearchSubmit(e);
              }}
              className="relative flex items-center bg-white border border-slate-200 rounded-full pl-4 pr-1 py-1 shadow-2xs focus-within:border-[#1865F2] transition-colors w-full"
            >
              <input
                type="text"
                placeholder={isOperations ? "Search Anything..." : "Search Properties..."}
                value={searchVal}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => {
                  setSearchVal(e.target.value);
                  setSearchFocused(true);
                }}
                className="w-full text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none bg-transparent"
              />
              <button
                type="submit"
                className="w-8 h-8 rounded-full bg-[#1865F2] hover:bg-blue-700 text-white flex items-center justify-center shrink-0 transition-colors shadow-xs cursor-pointer p-1.5"
              >
                <Image
                  src="/icon/dashboard/search-glass.svg"
                  alt="Search"
                  width={14}
                  height={14}
                  className="object-contain"
                />
              </button>
            </form>

            {!isOperations && searchFocused && searchVal.trim() && (
              <div className="absolute left-0 right-0 top-full mt-2 w-72 sm:w-80 rounded-xl border border-slate-200 bg-white p-2 shadow-xl z-50 animate-in fade-in zoom-in-95">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Matching Listings ({quickSearchMatches.length})
                </div>
                {quickSearchMatches.length === 0 ? (
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setSearchFocused(false);
                      router.push(`${propertyHref}?search=${encodeURIComponent(searchVal.trim())}`);
                    }}
                    className="w-full px-2.5 py-2 text-left text-xs text-slate-600 hover:bg-slate-50 rounded-lg cursor-pointer"
                  >
                    Search &ldquo;{searchVal.trim()}&rdquo; in My Properties →
                  </button>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                    {quickSearchMatches.map((item) => {
                      const price = Number(
                        item.minPrice ?? item.variant?.price ?? item.variants?.[0]?.price ?? 0
                      );
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setSearchFocused(false);
                            router.push(`${propertyHref}/${encodeURIComponent(item.id)}/preview`);
                          }}
                          className="w-full px-2.5 py-2 text-left hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <strong className="text-slate-800 truncate">{item.title}</strong>
                            <span
                              className={`text-[10px] font-bold shrink-0 ${
                                isPropertyLive(item) ? "text-emerald-600" : "text-amber-600"
                              }`}
                            >
                              {isPropertyLive(item) ? "Live" : "Under Review"}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-500 mt-0.5">
                            <span className="truncate">{item.city || item.addressLine || "—"}</span>
                            <span className="font-semibold text-[#1865F2] shrink-0">
                              {price > 0 ? formatPriceInr(price) : "—"}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Enquiries / Messages Quick View */}
        <div
          className={
            isOperations ||
            canAny(["commonQuestion.read", "buyerQuestion.read", "lead.read"])
              ? "relative"
              : "hidden"
          }
        >
          <button
            type="button"
            onClick={() => {
              if (isOperations) {
                router.push("/operations/help-support");
                return;
              }
              setShowMessages(!showMessages);
              setShowNotifications(false);
            }}
            className="w-9 h-9 rounded-full bg-white border border-slate-200 hover:border-slate-300 text-slate-600 hover:text-[#1865F2] flex items-center justify-center transition-colors shadow-2xs relative cursor-pointer overflow-hidden p-1.5"
            title={isOperations ? "Support Tickets" : "Recent Enquiries"}
          >
            <Image
              src="/icon/dashboard/chat-bubble.svg"
              alt="Enquiries"
              width={20}
              height={20}
              className="object-contain"
            />
          </button>

          {showMessages && (
            <div className="absolute right-0 top-full mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-xl z-50 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-xs font-bold text-[#0B132B]">Buyer Enquiries</span>
                <span className="text-[10px] text-[#1865F2] font-semibold">
                  {recentEnquiries.length} Recent
                </span>
              </div>
              <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                {recentEnquiries.length === 0 ? (
                  <p className="py-5 text-center text-[11px] text-slate-400">
                    No buyer messages yet.
                  </p>
                ) : (
                  recentEnquiries.map((msg) => (
                    <div
                      key={msg.id}
                      onClick={() => {
                        setShowMessages(false);
                        router.push(`${crmHref}/${msg.id}`);
                      }}
                      className="py-2.5 px-1 hover:bg-slate-50 cursor-pointer rounded-lg transition-colors"
                    >
                      <div className="flex justify-between items-center text-xs">
                        <strong className="text-slate-800 font-semibold truncate">
                          {msg.name || "Lead"}
                        </strong>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {msg.createdAt
                            ? new Date(msg.createdAt).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                              })
                            : ""}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {msg.message || msg.property?.title || "Interested in your listing"}
                      </p>
                    </div>
                  ))
                )}
              </div>
              <div className="pt-2 mt-1 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowMessages(false);
                    router.push(crmHref);
                  }}
                  className="w-full py-1.5 text-center text-[11px] font-bold text-[#1865F2] hover:bg-blue-50 rounded-lg cursor-pointer"
                >
                  Open All in CRM →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Notification Bell */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowMessages(false);
            }}
            className="w-9 h-9 rounded-full bg-white border border-slate-200 hover:border-slate-300 text-slate-600 hover:text-[#1865F2] flex items-center justify-center transition-colors shadow-2xs relative cursor-pointer overflow-hidden p-1.5"
            title="Notifications"
          >
            <Image
              src="/icon/dashboard/bell-badge.svg"
              alt="Notifications"
              width={20}
              height={20}
              className="object-contain"
            />
            {totalAlertCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#1865F2] rounded-full" />
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 top-full mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl z-50 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-xs font-bold text-[#0B132B]">Recent Alerts</span>
                <button
                  type="button"
                  onClick={() => {
                    setMarkedAllRead(true);
                    toast.success("All notifications marked as read");
                  }}
                  className="text-[10.5px] text-[#1865F2] font-semibold hover:underline cursor-pointer"
                >
                  Mark all read
                </button>
              </div>
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {pendingTodayFollowUps.map((f) => {
                  const targetHref = f.leadInquiryId ? `${crmHref}/${f.leadInquiryId}` : crmHref;
                  const timeLabel = f.followUpTime
                    ? new Date(f.followUpTime).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "Today";
                  return (
                    <div
                      key={`fu-${f.id}`}
                      onClick={() => {
                        setShowNotifications(false);
                        router.push(targetHref);
                      }}
                      className={`py-2.5 px-1.5 rounded-lg hover:bg-amber-50/70 cursor-pointer transition-colors ${
                        !markedAllRead ? "bg-amber-50/40" : ""
                      }`}
                    >
                      <div className="flex justify-between items-center text-xs">
                        <strong className="text-amber-800 font-bold">
                          Follow-up Reminder ({f.type || "CALL"})
                        </strong>
                        <span className="text-[10px] font-semibold text-amber-600">{timeLabel}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                        {f.leadInquiry?.name || "Buyer"}: {f.message || "Scheduled follow-up due today"}
                      </p>
                    </div>
                  );
                })}
                {recentEnquiries.length === 0 && pendingTodayFollowUps.length === 0 ? (
                  <p className="py-5 text-center text-[11px] text-slate-400">
                    No new alerts.
                  </p>
                ) : (
                  recentEnquiries.map((item) => {
                    const isUnread = !markedAllRead && (item.status === "NEW" || item.status === "SITE_VISIT");
                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          setShowNotifications(false);
                          router.push(`${crmHref}/${item.id}`);
                        }}
                        className={`py-2.5 px-1.5 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors ${
                          isUnread ? "bg-blue-50/40" : ""
                        }`}
                      >
                        <div className="flex justify-between items-center text-xs">
                          <strong className="text-slate-900 font-bold">
                            {item.status === "SITE_VISIT" ? "Site Visit Requested" : "Buyer Enquiry"}
                          </strong>
                          <span className="text-[10px] text-slate-400">
                            {item.createdAt
                              ? new Date(item.createdAt).toLocaleDateString("en-IN", {
                                  day: "numeric",
                                  month: "short",
                                })
                              : ""}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                          {item.name} enquired about {item.property?.title || "your property"}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
              <div className="pt-2 mt-1 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowNotifications(false);
                    router.push(getScopedPortalPath(pathname, userScope, "/notifications"));
                  }}
                  className="w-full py-1.5 text-center text-[11px] font-bold text-[#1865F2] hover:bg-blue-50 rounded-lg cursor-pointer"
                >
                  View All Notifications →
                </button>
              </div>
            </div>
          )}
        </div>

        {isOperations && (
          <div className="hidden xl:flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.push("/operations/users/buyers")}
              className="h-9 px-3.5 rounded-full bg-white border border-slate-200 hover:border-[#1865F2] text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Download size={13} className="text-slate-500" />
              <span>Import Users</span>
            </button>
            <button
              type="button"
              onClick={() => router.push("/operations/users/sellers")}
              className="h-9 px-3.5 rounded-full bg-white border border-slate-200 hover:border-[#1865F2] text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Upload size={13} className="text-slate-500" />
              <span>Export Users</span>
            </button>
          </div>
        )}

        {/* Profile Completion Card */}
        <div
          className={
            !isOperations && can("sellerProfile.read")
              ? "hidden lg:flex flex-col justify-center bg-white border border-slate-200 rounded-xl px-3.5 py-2 shadow-2xs min-w-[210px]"
              : "hidden"
          }
        >
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 mb-1">
            <span>Profile Completion</span>
            {isSummaryLoading && profilePercentage === undefined ? (
              <span className="h-3 w-8 animate-pulse rounded bg-slate-100" />
            ) : (
              <span className="text-[#0B132B]">{profilePercentage ?? 0}%</span>
            )}
          </div>

          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mb-1">
            <div
              className="h-full bg-[#1865F2] rounded-full transition-all duration-500"
              style={{
                width: `${Math.max(0, Math.min(100, profilePercentage ?? 0))}%`,
              }}
            />
          </div>

          <div className="flex items-center justify-between text-[9.5px]">
            <span className="text-slate-400 truncate max-w-[130px]">
              Complete Your Profile To Get More Leads.
            </span>
            <button
              type="button"
              onClick={() => router.push(completeProfileHref)}
              className="text-[#1865F2] font-semibold hover:underline flex items-center gap-0.5 shrink-0 cursor-pointer"
            >
              <span>Complete Now</span>
              <ArrowRight size={10} />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
