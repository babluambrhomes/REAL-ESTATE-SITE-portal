"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Building2,
  Check,
  Eye,
  Home,
  Lock,
  ShieldCheck,
  TrendingUp,
  User,
  FileText,
} from "lucide-react";
import type { AccountTabId } from "./account.helpers";

interface ProfileCompletedViewProps {
  variant: "stepper" | "overview";
  scopePrefix: string;
  publicSlug?: string;
  profilePercentage?: number;
  onSelectTab: (tab: AccountTabId) => void;
  onCancel?: () => void;
  onContinue?: () => void;
}

const COMPLETED_SECTIONS: Array<{
  num: string;
  id: AccountTabId;
  title: string;
  desc: string;
  icon: React.ReactNode;
  iconBg: string;
}> = [
  {
    num: "1",
    id: "my-profile",
    title: "My Profile",
    desc: "Profile overview and completion.",
    icon: <User size={16} className="text-white" />,
    iconBg: "bg-[#1865F2]",
  },
  {
    num: "2",
    id: "personal-info",
    title: "Personal Information",
    desc: "Your basic and contact details.",
    icon: <FileText size={16} className="text-white" />,
    iconBg: "bg-[#1865F2]",
  },
  {
    num: "3",
    id: "business-info",
    title: "Business Information",
    desc: "Agency details and operating locations.",
    icon: <Building2 size={16} className="text-white" />,
    iconBg: "bg-[#1865F2]",
  },
  {
    num: "4",
    id: "verification",
    title: "Verification",
    desc: "Mobile, email and business verification.",
    icon: <ShieldCheck size={16} className="text-white" />,
    iconBg: "bg-[#1865F2]",
  },
  {
    num: "5",
    id: "public-profile",
    title: "Public Profile",
    desc: "Your buyer-facing profile.",
    icon: <Eye size={16} className="text-white" />,
    iconBg: "bg-[#1865F2]",
  },
  {
    num: "6",
    id: "security",
    title: "Account & Security",
    desc: "Login details and preferences.",
    icon: <Lock size={16} className="text-white" />,
    iconBg: "bg-[#1865F2]",
  },
];

export function ProfileCompletedView({
  variant,
  scopePrefix,
  profilePercentage = 100,
  onSelectTab,
  onCancel,
  onContinue,
}: ProfileCompletedViewProps) {
  const router = useRouter();
  const safeStrength = Math.max(0, Math.min(100, Math.round(profilePercentage)));

  const handleDashboard = () => router.push(scopePrefix || "/seller");
  const handlePostProperty = () => router.push(`${scopePrefix || "/seller"}/property/add-new`);
  const handleBoostListings = () => router.push(`${scopePrefix || "/seller"}/upgrade-plane`);
  const handlePublicProfile = () => onSelectTab("public-profile");

  if (variant === "stepper") {
    return (
      <div className="space-y-5 font-jakarta">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-2xs space-y-6">
          {/* Confetti Success Header */}
          <div className="relative flex flex-col items-center text-center pt-2 pb-1">
            <div className="relative w-20 h-16 flex items-center justify-center">
              <span className="w-2 h-1 bg-[#1865F2] rounded-full absolute -left-8 top-2 rotate-12 opacity-70" />
              <span className="w-1.5 h-1.5 bg-amber-400 rounded-full absolute -left-3 top-9" />
              <span className="w-2 h-1 bg-rose-400 rounded-full absolute right-[-24px] top-3 -rotate-12 opacity-75" />
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full absolute -right-4 bottom-2" />
              <div className="w-14 h-14 rounded-full bg-[#DCFCE7] flex items-center justify-center">
                <div className="w-9 h-9 rounded-full bg-[#22C55E] text-white flex items-center justify-center shadow-xs">
                  <Check size={18} strokeWidth={3} />
                </div>
              </div>
            </div>

            <h2 className="text-[20px] font-bold text-[#0B132B] mt-2">
              Profile Completed!
            </h2>
            <p className="text-[11.5px] text-slate-500 mt-1">
              Your profile is now complete and ready to attract buyers on Roofin.
            </p>

            <div className="flex flex-col items-center gap-2 mt-4 w-full max-w-[220px]">
              <button
                type="button"
                onClick={handleDashboard}
                className="w-full h-9 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>Go to Dashboard</span>
                <ArrowRight size={13} />
              </button>
              <button
                type="button"
                onClick={handlePublicProfile}
                className="w-full h-9 rounded-lg bg-[#F4F8FF] hover:bg-blue-50 text-[#1865F2] text-[11.5px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Eye size={13} />
                <span>View My Public Profile</span>
              </button>
            </div>
          </div>

          {/* Completed Sections Strip */}
          <div className="rounded-xl bg-[#F4F8FF]/70 border border-[#E6EEFF] p-4 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-[12.5px] font-bold text-[#0B132B]">
                  Completed Sections
                </h3>
                <p className="text-[10.5px] text-slate-500">
                  Your have successfully completed all the required information.
                </p>
              </div>
              <div className="w-full sm:w-44 space-y-1">
                <div className="text-right text-[10px] font-bold text-[#0B132B]">
                  {safeStrength}% Complete
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#1865F2]"
                    style={{ width: `${safeStrength}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {COMPLETED_SECTIONS.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => onSelectTab(sec.id)}
                  className="bg-white rounded-xl border border-slate-100 hover:border-blue-200 p-3 text-left transition-all cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="w-5 h-5 rounded-md bg-slate-100 text-[10px] font-bold text-slate-600 flex items-center justify-center">
                      {sec.num}
                    </span>
                    <span className="w-4 h-4 rounded-full bg-[#22C55E] text-white flex items-center justify-center">
                      <Check size={10} strokeWidth={3} />
                    </span>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-[#0B132B] leading-snug">
                      {sec.title}
                    </div>
                    <p className="text-[9.5px] text-slate-400 mt-0.5 leading-snug">
                      {sec.desc}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* What's Next? */}
          <div className="rounded-xl bg-[#F4F8FF]/70 border border-[#E6EEFF] p-4 space-y-3">
            <div>
              <h3 className="text-[12.5px] font-bold text-[#0B132B]">What&apos;s Next?</h3>
              <p className="text-[10.5px] text-slate-500">
                Start listing properties and connect with genuine buyers.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={handlePostProperty}
                className="bg-white rounded-xl border border-slate-100 hover:border-[#1865F2] p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
                    <Home size={16} />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-bold text-[#0B132B]">
                      Post a Property
                    </div>
                    <p className="text-[10px] text-slate-400 truncate">
                      List your property in a few simple steps.
                    </p>
                  </div>
                </div>
                <ArrowRight size={13} className="text-slate-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={handleBoostListings}
                className="bg-white rounded-xl border border-slate-100 hover:border-rose-300 p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-[#FFE4E6] text-[#E11D48] flex items-center justify-center shrink-0">
                    <TrendingUp size={16} />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-bold text-[#0B132B]">
                      Boost Your Listings
                    </div>
                    <p className="text-[10px] text-slate-400 truncate">
                      Get more visibility and leads.
                    </p>
                  </div>
                </div>
                <ArrowRight size={13} className="text-slate-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={handleDashboard}
                className="bg-white rounded-xl border border-slate-100 hover:border-emerald-300 p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-lg bg-[#E6F9F1] text-[#10B981] flex items-center justify-center shrink-0">
                    <BarChart3 size={16} />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-bold text-[#0B132B]">
                      View Dashboard
                    </div>
                    <p className="text-[10px] text-slate-400 truncate">
                      Track your listings, leads and performance.
                    </p>
                  </div>
                </div>
                <ArrowRight size={13} className="text-slate-400 shrink-0" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Action Bar + Progress Bar */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onCancel ?? (() => onSelectTab("security"))}
            className="h-9 px-5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[12px] font-semibold text-[#0B132B] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <ArrowLeft size={13} />
            <span>Cancel</span>
          </button>

          <button
            type="button"
            onClick={onContinue ?? (() => onSelectTab("my-profile"))}
            className="h-9 px-5 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <span>Save &amp; Continue</span>
            <ArrowRight size={13} />
          </button>
        </div>

        <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
          <div className="h-full rounded-full bg-[#1865F2] w-full" />
        </div>
      </div>
    );
  }

  /* Variant B: Rich Completed Overview Hero (Figma Screenshot 2) */
  return (
    <div className="space-y-5 font-jakarta">
      {/* Hero Banner */}
      <div className="relative rounded-2xl bg-gradient-to-r from-[#EEF4FF] via-[#F4F8FF] to-[#E6F0FF] border border-[#DCE7FF] p-6 sm:p-8 overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-6 space-y-4 z-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-emerald-200 text-[11px] font-semibold text-emerald-700 shadow-2xs">
            <Check size={12} className="text-emerald-600" strokeWidth={3} />
            <span>All steps completed</span>
          </span>

          <h2 className="text-2xl sm:text-[32px] font-extrabold text-[#0B132B] leading-tight tracking-tight">
            Profile <span className="text-[#1865F2]">Completed!</span>
          </h2>

          <p className="text-[13px] text-slate-600 leading-relaxed max-w-md">
            Your profile is now complete and ready to attract buyers on Roofin.
            Start listing properties and grow your business.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleDashboard}
              className="h-10 px-5 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-[12.5px] font-semibold inline-flex items-center gap-2 shadow-sm cursor-pointer transition-colors"
            >
              <span>Go to Dashboard</span>
              <ArrowRight size={14} />
            </button>
            <button
              type="button"
              onClick={handlePublicProfile}
              className="h-10 px-5 rounded-xl bg-white border border-slate-200 hover:border-[#1865F2] text-[#0B132B] text-[12.5px] font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Eye size={14} className="text-[#1865F2]" />
              <span>View My Public Profile</span>
            </button>
          </div>
        </div>

        {/* Right Architectural Villa Graphic + Floating Badges */}
        <div className="lg:col-span-6 relative flex items-center justify-center min-h-[210px]">
          <div className="relative w-full max-w-[380px] h-[200px] sm:h-[220px]">
            <Image
              src="/images/profile/villa-completed-figma.png"
              alt="Completed Seller Profile"
              fill
              className="object-contain drop-shadow-md"
            />
          </div>

          <div className="hidden sm:block absolute left-2 top-3 bg-white/95 backdrop-blur-xs rounded-xl border border-slate-100 shadow-md px-3.5 py-2.5 w-44">
            <div className="text-[10px] font-semibold text-slate-500">Profile Strength</div>
            <div className="text-[15px] font-extrabold text-[#0B132B] mt-0.5">
              {safeStrength}%
            </div>
            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden mt-1.5">
              <div
                className="h-full rounded-full bg-[#1865F2]"
                style={{ width: `${safeStrength}%` }}
              />
            </div>
          </div>

          <div className="hidden sm:flex absolute right-2 top-5 bg-white/95 backdrop-blur-xs rounded-xl border border-slate-100 shadow-md px-3 py-2 items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
              <Check size={11} strokeWidth={3} />
            </span>
            <span className="text-[11px] font-bold text-[#0B132B] leading-tight">
              Verified
              <br />
              Professional
            </span>
          </div>
        </div>
      </div>

      {/* Completed Sections Grid */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
        <div>
          <h3 className="text-[15px] font-bold text-[#0B132B]">Completed Sections</h3>
          <p className="text-[11.5px] text-slate-500 mt-0.5">
            You have successfully completed all the required information.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          {COMPLETED_SECTIONS.map((sec) => (
            <div
              key={sec.id}
              className="relative rounded-xl border border-slate-200/80 bg-white hover:border-[#1865F2]/50 p-4 flex flex-col items-center text-center justify-between gap-3 transition-all"
            >
              <div className="w-full flex items-center justify-between">
                <span className="w-5 h-5 rounded-md bg-slate-100 text-[10.5px] font-bold text-slate-600 flex items-center justify-center">
                  {sec.num}
                </span>
                <span className="w-5 h-5 rounded-full bg-[#22C55E] text-white flex items-center justify-center">
                  <Check size={11} strokeWidth={3} />
                </span>
              </div>

              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-xs ${sec.iconBg}`}>
                {sec.icon}
              </div>

              <div className="space-y-1">
                <h4 className="text-[12px] font-bold text-[#0B132B]">{sec.title}</h4>
                <p className="text-[10px] text-slate-400 leading-snug">{sec.desc}</p>
              </div>

              <button
                type="button"
                onClick={() => onSelectTab(sec.id)}
                className="text-[11px] font-bold text-[#1865F2] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>View Details</span>
                <ArrowRight size={11} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* What's Next? */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-bold text-[#0B132B]">What&apos;s Next?</h3>
            <p className="text-[11.5px] text-slate-500 mt-0.5">
              Start listing properties and make the most of Roofin.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDashboard}
            className="text-[11.5px] font-bold text-[#1865F2] hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <span>Explore All Features</span>
            <ArrowRight size={12} />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <button
            type="button"
            onClick={handlePostProperty}
            className="p-4 rounded-xl bg-[#F4F8FF] border border-[#E2ECFF] hover:border-[#1865F2] flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-white text-[#1865F2] flex items-center justify-center shrink-0 shadow-2xs">
                <Home size={17} />
              </span>
              <div className="min-w-0">
                <div className="text-[12.5px] font-bold text-[#0B132B]">Post a Property</div>
                <p className="text-[10.5px] text-slate-500 mt-0.5 truncate">
                  List your property in a few simple steps and reach genuine buyers.
                </p>
              </div>
            </div>
            <ArrowRight size={14} className="text-slate-500 shrink-0" />
          </button>

          <button
            type="button"
            onClick={handleBoostListings}
            className="p-4 rounded-xl bg-[#FFF4F5] border border-[#FFE1E5] hover:border-rose-300 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-white text-[#E11D48] flex items-center justify-center shrink-0 shadow-2xs">
                <TrendingUp size={17} />
              </span>
              <div className="min-w-0">
                <div className="text-[12.5px] font-bold text-[#0B132B]">
                  Boost Your Listings
                </div>
                <p className="text-[10.5px] text-slate-500 mt-0.5 truncate">
                  Get more visibility, leads and faster results.
                </p>
              </div>
            </div>
            <ArrowRight size={14} className="text-slate-500 shrink-0" />
          </button>

          <button
            type="button"
            onClick={handleDashboard}
            className="p-4 rounded-xl bg-[#F0FDF4] border border-[#DCFCE7] hover:border-emerald-300 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-white text-[#10B981] flex items-center justify-center shrink-0 shadow-2xs">
                <BarChart3 size={17} />
              </span>
              <div className="min-w-0">
                <div className="text-[12.5px] font-bold text-[#0B132B]">View Dashboard</div>
                <p className="text-[10.5px] text-slate-500 mt-0.5 truncate">
                  Track your listings, leads and performance.
                </p>
              </div>
            </div>
            <ArrowRight size={14} className="text-slate-500 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
}
