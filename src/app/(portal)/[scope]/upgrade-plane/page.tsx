"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Download,
  Flame,
  Loader2,
  Printer,
  Rocket,
  ShieldCheck,
  X,
  Zap,
} from "lucide-react";
import toast from "react-hot-toast";
import { Can } from "@/guards/Can";
import { usePermissions } from "@/helpers/usePermissions";
import { useMyProperties } from "@/modules/property/property.hooks";
import { useAppSelector } from "@/store/hooks";

export type CheckoutStage = "choose" | "billing" | "processing" | "success";

export const BOOST_PLANS = [
  {
    id: "plan-7",
    name: "Pro",
    tagline: "More properties, More opportunities",
    badgeLabel: "Organisation Plan",
    duration: "m",
    cycleLabel: "Monthly",
    multiplier: "3x Leads",
    price: "₹999",
    numericPrice: 999,
    features: [
      "List up to 2 Properties",
      "Up to 3 Team Members",
      "5 Buyer Enquiries per Property / Month",
      "Professional Organisation Profile",
      "Individual Team Member Profiles",
      "Complete CRM Access",
      "Team & Access Management",
      "Business Dashboard Access",
    ],
    popular: false,
  },
  {
    id: "plan-30",
    name: "Pro Growth",
    tagline: "Best value for genuine sellers",
    badgeLabel: "Popular Plan",
    duration: "30 Days",
    cycleLabel: "Monthly",
    multiplier: "5x Leads",
    price: "₹2,499",
    numericPrice: 2499,
    features: [
      "Priority placement across portals",
      "Verified Seller checkmark",
      "Buyer outreach notifications",
      "Dedicated buyer enquiry tracking",
      "Priority customer support",
      "Unlimited Lead Follow-up Reminders",
      "Featured Micro-Market Spotlight",
    ],
    popular: true,
  },
  {
    id: "plan-vip",
    name: "VIP Spotlight",
    tagline: "Maximum reach for premium homes",
    badgeLabel: "Enterprise Plan",
    duration: "60 Days",
    cycleLabel: "Bi-Monthly",
    multiplier: "10x Leads",
    price: "₹4,999",
    numericPrice: 4999,
    features: [
      "Top placement in selected locality",
      "Featured gallery showcase",
      "Direct lead notifications",
      "Unlimited buyer matching alerts",
      "Priority listing assistance",
      "Full Team Role & RBAC Controls",
      "Custom Public Brand Showcase",
    ],
    popular: false,
  },
];


export default function PortalBoostProperty() {
  const router = useRouter();
  const user = useAppSelector((s) => s.auth.user);
  const { userScope } = usePermissions();
  const scopePrefix = userScope === "ORGANIZATION" ? "/organization" : "/seller";
  const { data: myProperties = [] } = useMyProperties();

  const [selectedPlanId, setSelectedPlanId] = useState("plan-7");
  const [userSelectedPropertyId, setUserSelectedPropertyId] = useState<string>("");
  const [stage, setStage] = useState<CheckoutStage>("choose");

  // Billing Details State
  const [billingEntity, setBillingEntity] = useState<"business" | "individual">(
    userScope === "ORGANIZATION" ? "business" : "individual"
  );
  const [orgName, setOrgName] = useState("Amber Home Real Estate Pvt. Ltd.");
  const [gstNumber, setGstNumber] = useState("");
  const [panNumber, setPanNumber] = useState("");
  const [billingAddress, setBillingAddress] = useState(
    "Plot No 12, Knowledge Park, Greater Noida, Gautam Budh Nagar, Uttar Pradesh - 201310"
  );
  const [city, setCity] = useState(user?.person?.city || "Greater Noida");
  const [stateName, setStateName] = useState(user?.person?.state || "Uttar Pradesh");
  const [pinCode, setPinCode] = useState("201310");
  const [useAddressForInvoice, setUseAddressForInvoice] = useState(true);
  const [invoiceOpen, setInvoiceOpen] = useState(false);

  const [orderSnapshot] = useState(() => ({
    orderId: `RFCG-${new Date().getFullYear()}${String(Math.floor(10000 + Math.random() * 89999))}`,
    invoiceNo: `INV-${Math.floor(1000 + Math.random() * 8999)}`,
    dateLabel: new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    timeLabel: new Date().toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  }));

  useEffect(() => {
    if (stage !== "processing") return;
    const timer = setTimeout(() => {
      setStage("success");
    }, 1400);
    return () => clearTimeout(timer);
  }, [stage]);

  const effectivePropertyId = userSelectedPropertyId || (myProperties[0]?.id ?? "");
  const activePlan = BOOST_PLANS.find((p) => p.id === selectedPlanId) ?? BOOST_PLANS[0];

  const handleSelectPlan = (planId: string) => {
    setSelectedPlanId(planId);
    setStage("billing");
  };

  const handleBillingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim() || !billingAddress.trim()) {
      toast.error("Please fill in Billing Name and Billing Address.");
      return;
    }
    setStage("processing");
  };

  const requesterName =
    [user?.person?.firstName, user?.person?.lastName].filter(Boolean).join(" ") ||
    orgName ||
    "Roofin Customer";

  /* -------------------------------------------------------------------------
     STEP 1: CHOOSE PLAN (Existing plans grid + quick checkout entry)
     ------------------------------------------------------------------------- */
  if (stage === "choose") {
    return (
      <div className="space-y-6 font-jakarta pb-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-[#1865F2] font-bold text-[10px] uppercase tracking-wider flex items-center gap-1">
                <Rocket size={12} />
                Boost Property &amp; Plans
              </span>
            </div>
            <h2 className="text-[22px] font-bold text-[#0B132B]">
              Get Up to 10x More Genuine Buyer Leads
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose a workspace or listing boost plan to unlock priority visibility and leads.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-600 whitespace-nowrap">
              Select Property:
            </label>
            <select
              value={effectivePropertyId}
              onChange={(e) => setUserSelectedPropertyId(e.target.value)}
              className="h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white shadow-2xs focus:outline-none focus:border-[#1865F2] max-w-[260px]"
            >
              {myProperties.length === 0 ? (
                <option value="">Workspace Plan</option>
              ) : (
                myProperties.map((prop) => (
                  <option key={prop.id} value={prop.id}>
                    {prop.title} {prop.city ? `• ${prop.city}` : ""}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {BOOST_PLANS.map((plan) => {
            const isSelected = selectedPlanId === plan.id;
            return (
              <div
                key={plan.id}
                onClick={() => setSelectedPlanId(plan.id)}
                className={`rounded-2xl border transition-all p-6 bg-white flex flex-col justify-between relative cursor-pointer ${
                  isSelected
                    ? "border-2 border-[#1865F2] shadow-md ring-2 ring-blue-100"
                    : "border-slate-200 hover:border-slate-300 shadow-2xs"
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-[#1865F2] text-white font-bold text-[10px] uppercase tracking-wider shadow-sm flex items-center gap-1">
                    <Flame size={12} />
                    <span>Most Popular</span>
                  </div>
                )}

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">
                      {plan.badgeLabel}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-extrabold text-xs">
                      {plan.multiplier}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-[19px] font-bold text-[#0B132B]">{plan.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{plan.tagline}</p>
                  </div>

                  <div className="pt-2 pb-1 border-y border-slate-100">
                    <span className="text-2xl font-black text-[#0B132B]">{plan.price}</span>
                    <span className="text-xs text-slate-400 font-medium ml-1">
                      / {plan.duration}
                    </span>
                  </div>

                  <div className="space-y-2.5 pt-2">
                    {plan.features.map((feat) => (
                      <div key={feat} className="flex items-start gap-2.5 text-xs text-slate-700">
                        <div className="w-4 h-4 rounded-full bg-blue-50 text-[#1865F2] flex items-center justify-center shrink-0 mt-0.5">
                          <Check size={11} strokeWidth={3} />
                        </div>
                        <span className="leading-tight">{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-6">
                  <Can anyOf={["property.publish", "subscription.manage", "billing.manage"]}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectPlan(plan.id);
                      }}
                      className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 ${
                        isSelected
                          ? "bg-[#1865F2] hover:bg-blue-700 text-white shadow-sm"
                          : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                      }`}
                    >
                      <Zap size={14} />
                      <span>Continue with {plan.name}</span>
                    </button>
                  </Can>
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck size={28} className="text-[#1865F2] shrink-0" />
            <div>
              <h4 className="text-xs font-bold text-[#0B132B]">
                Verified Buyer Enquiries &amp; GST Invoices
              </h4>
              <p className="text-[11px] text-slate-500">
                Download compliant PDF invoices and manage workspace upgrades in one flow.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => router.push(`${scopePrefix}/property`)}
            className="text-xs font-bold text-[#1865F2] hover:underline cursor-pointer"
          >
            Back to Properties →
          </button>
        </div>
      </div>
    );
  }

  /* -------------------------------------------------------------------------
     STEPS 2 & 3: BILLING DETAILS / PAYMENT PROCESSING / SUCCESS (Figma 1:1)
     ------------------------------------------------------------------------- */
  const gstAmount = Math.round(activePlan.numericPrice * 0.18);
  const totalAmount = activePlan.numericPrice + gstAmount;

  return (
    <div className="space-y-5 font-jakarta pb-12">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-100 px-6 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold text-[#0B132B]">
            Complete <span className="text-[#1865F2]">Your Purchase</span>
          </h1>
          <p className="text-[11.5px] text-slate-500 mt-0.5">
            You&apos;re just one step away from activating your plan.
          </p>
        </div>

        {stage === "billing" && (
          <button
            type="button"
            onClick={() => setStage("choose")}
            className="h-9 px-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0B132B] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft size={13} />
            <span>Change Plan</span>
          </button>
        )}
      </div>

      {/* 3-Step Checkout Stepper */}
      <div className="flex items-center justify-center gap-3 sm:gap-5 px-4 py-1 text-[12px]">
        <div className="flex items-center gap-2 shrink-0">
          <span className="w-6 h-6 rounded-full bg-[#1865F2] text-white flex items-center justify-center text-[11px] font-bold">
            <Check size={12} strokeWidth={3} />
          </span>
          <span className="font-semibold text-[#0B132B]">Choose Plan</span>
        </div>

        <span className="w-12 sm:w-20 h-[1.5px] bg-[#1865F2]" />

        <div className="flex items-center gap-2 shrink-0">
          <span className="w-6 h-6 rounded-full bg-[#1865F2] text-white flex items-center justify-center text-[11px] font-bold">
            {stage === "billing" ? "2" : <Check size={12} strokeWidth={3} />}
          </span>
          <span className="font-semibold text-[#1865F2]">Billing Details</span>
        </div>

        <span
          className={`w-12 sm:w-20 h-[1.5px] ${
            stage === "processing" || stage === "success" ? "bg-[#1865F2]" : "bg-slate-200"
          }`}
        />

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
              stage === "processing" || stage === "success"
                ? "bg-[#1865F2] text-white"
                : "border border-[#0B132B] text-[#0B132B] bg-white"
            }`}
          >
            3
          </span>
          <span
            className={`font-semibold ${
              stage === "processing" || stage === "success"
                ? "text-[#1865F2]"
                : "text-[#0B132B]"
            }`}
          >
            Payment &amp; Confirmation
          </span>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Selected Plan Summary Card (matches Figma left card) */}
        <div className="lg:col-span-5 bg-[#F8FAFF] rounded-2xl border border-slate-100 p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-5 relative overflow-hidden">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2.5 z-10">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-blue-100 text-[#1865F2] text-[11px] font-semibold shadow-2xs">
                <Building2 size={12} />
                <span>{activePlan.badgeLabel}</span>
              </span>

              <div>
                <h2 className="text-[20px] font-bold text-[#0B132B]">{activePlan.name}</h2>
                <p className="text-[11.5px] text-slate-500">{activePlan.tagline}</p>
              </div>

              <div className="text-[28px] font-extrabold text-[#0B132B] leading-none pt-1">
                {activePlan.price}
                <span className="text-[14px] font-medium text-slate-500">
                  {" "}
                  /{activePlan.duration}
                </span>
              </div>
            </div>

            <div className="relative w-32 h-24 shrink-0">
              <Image
                src="/images/profile/villa-completed-figma.png"
                alt="Plan Visual"
                fill
                className="object-contain"
              />
            </div>
          </div>

          <div className="border-t border-slate-200/80 pt-4 space-y-3">
            {activePlan.features.map((feat) => (
              <div key={feat} className="flex items-center gap-2.5 text-[12px] text-[#0B132B]">
                <span className="w-4 h-4 rounded-full bg-[#1865F2] text-white flex items-center justify-center shrink-0">
                  <Check size={10} strokeWidth={3} />
                </span>
                <span>{feat}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Dynamic Checkout Stage */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 p-6 sm:p-7 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          {stage === "billing" && (
            <form onSubmit={handleBillingSubmit} className="space-y-4">
              <div>
                <h2 className="text-[18px] font-bold text-[#0B132B]">Billing Details</h2>
                <p className="text-[11.5px] text-slate-500 mt-0.5">
                  Add your organisation&apos;s billing information for the invoice.
                </p>
              </div>

              {/* Radio Toggle Cards */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setBillingEntity("business")}
                  className={`h-10 px-3.5 rounded-xl border text-left flex items-center gap-2.5 text-[12px] font-semibold cursor-pointer ${
                    billingEntity === "business"
                      ? "bg-[#EFF5FF] border-[#1865F2] text-[#1865F2]"
                      : "bg-white border-slate-200 text-slate-600"
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      billingEntity === "business" ? "border-[#1865F2]" : "border-slate-300"
                    }`}
                  >
                    {billingEntity === "business" && (
                      <span className="w-2 h-2 rounded-full bg-[#1865F2]" />
                    )}
                  </span>
                  <span>Business / Organisation</span>
                </button>

                <button
                  type="button"
                  onClick={() => setBillingEntity("individual")}
                  className={`h-10 px-3.5 rounded-xl border text-left flex items-center gap-2.5 text-[12px] font-semibold cursor-pointer ${
                    billingEntity === "individual"
                      ? "bg-[#EFF5FF] border-[#1865F2] text-[#1865F2]"
                      : "bg-white border-slate-200 text-slate-600"
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      billingEntity === "individual" ? "border-[#1865F2]" : "border-slate-300"
                    }`}
                  >
                    {billingEntity === "individual" && (
                      <span className="w-2 h-2 rounded-full bg-[#1865F2]" />
                    )}
                  </span>
                  <span>Individual</span>
                </button>
              </div>

              <div>
                <label className="block text-[11.5px] font-semibold text-[#0B132B] mb-1">
                  {billingEntity === "business" ? "Organisation Name" : "Full Billing Name"}
                </label>
                <input
                  type="text"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  required
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-xs text-[#0B132B] focus:outline-none focus:border-[#1865F2]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11.5px] font-semibold text-[#0B132B] mb-1">
                    GST (Optional)
                  </label>
                  <input
                    type="text"
                    value={gstNumber}
                    onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                    placeholder="07ABHAUHAUDSAHA52183"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-xs text-[#0B132B] focus:outline-none focus:border-[#1865F2]"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-semibold text-[#0B132B] mb-1">
                    PAN (Optional)
                  </label>
                  <input
                    type="text"
                    value={panNumber}
                    onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                    placeholder="SAHA52183"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-xs text-[#0B132B] focus:outline-none focus:border-[#1865F2]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11.5px] font-semibold text-[#0B132B] mb-1">
                  Billing Address
                </label>
                <textarea
                  rows={2}
                  value={billingAddress}
                  onChange={(e) => setBillingAddress(e.target.value)}
                  required
                  className="w-full p-3 rounded-lg border border-slate-200 text-xs text-[#0B132B] focus:outline-none focus:border-[#1865F2] resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11.5px] font-semibold text-[#0B132B] mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-[#0B132B]"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-semibold text-[#0B132B] mb-1">
                    State
                  </label>
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-[#0B132B]"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-semibold text-[#0B132B] mb-1">
                    PIN Code
                  </label>
                  <input
                    type="text"
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs text-[#0B132B]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <label className="flex items-center gap-2 text-[12px] text-[#0B132B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useAddressForInvoice}
                    onChange={(e) => setUseAddressForInvoice(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#1865F2]"
                  />
                  <span>Use this address for my invoice</span>
                </label>

                <button
                  type="submit"
                  className="h-10 px-6 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-[12px] font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Save &amp; Continue</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </form>
          )}

          {stage === "processing" && (
            <div className="py-10 flex flex-col items-center text-center space-y-6">
              <Loader2 size={58} className="text-[#1865F2] animate-spin" strokeWidth={2} />

              <div>
                <h2 className="text-[20px] font-bold text-[#0B132B]">
                  Processing your Payment
                </h2>
                <p className="text-[12px] text-slate-500 mt-1">
                  Please do not close or refresh this page. This may take a few seconds.
                </p>
              </div>

              <div className="w-full max-w-sm rounded-xl border border-slate-100 divide-y divide-slate-100 text-[12.5px] font-medium text-[#0B132B]">
                <div className="px-4 py-3 flex items-center justify-between">
                  <span className="inline-flex items-center gap-2">
                    <Check size={14} className="text-emerald-600" />
                    <span>Plan Selected</span>
                  </span>
                  <Check size={14} className="text-emerald-600" />
                </div>
                <div className="px-4 py-3 flex items-center justify-between">
                  <span className="inline-flex items-center gap-2">
                    <Check size={14} className="text-emerald-600" />
                    <span>Billing Details</span>
                  </span>
                  <Check size={14} className="text-emerald-600" />
                </div>
                <div className="px-4 py-3 flex items-center justify-between">
                  <span className="inline-flex items-center gap-2">
                    <Check size={14} className="text-emerald-600" />
                    <span>Payment Processing</span>
                  </span>
                  <Loader2 size={14} className="text-[#1865F2] animate-spin" />
                </div>
              </div>
            </div>
          )}

          {stage === "success" && (
            <div className="py-4 flex flex-col items-center space-y-5">
              {/* Confetti Checkmark */}
              <div className="relative w-20 h-16 flex items-center justify-center">
                <span className="w-2 h-1 bg-[#1865F2] rounded-full absolute -left-8 top-2 rotate-12 opacity-75" />
                <span className="w-1.5 h-1.5 bg-amber-400 rounded-full absolute -left-3 bottom-2" />
                <span className="w-2 h-1 bg-rose-400 rounded-full absolute -right-7 top-3 -rotate-12 opacity-75" />
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full absolute -right-4 bottom-2" />
                <div className="w-14 h-14 rounded-full bg-[#22C55E] text-white flex items-center justify-center shadow-md">
                  <Check size={28} strokeWidth={3} />
                </div>
              </div>

              <div className="text-center">
                <h2 className="text-[20px] font-bold text-[#0B132B]">
                  Payment Successfull
                </h2>
                <p className="text-[11.5px] text-slate-500 mt-0.5">
                  Your {activePlan.name} Plan ({activePlan.badgeLabel}) is now active.
                </p>
              </div>

              <div className="w-full rounded-xl border border-slate-200/80 divide-y divide-slate-100 text-[12px]">
                {[
                  { label: "Order ID", val: orderSnapshot.orderId },
                  { label: "Plan", val: `${activePlan.name} (${activePlan.badgeLabel})` },
                  { label: "Billing Cycle", val: activePlan.cycleLabel },
                  { label: "Amount Paid", val: activePlan.price },
                  { label: "Payment Method", val: "UPI / Online Checkout" },
                  {
                    label: "Date & Time",
                    val: `${orderSnapshot.dateLabel}, ${orderSnapshot.timeLabel}`,
                  },
                ].map((r) => (
                  <div key={r.label} className="px-4 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-slate-500">{r.label}</span>
                    <span className="font-bold text-[#0B132B]">{r.val}</span>
                  </div>
                ))}
              </div>

              <div className="w-full flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setInvoiceOpen(true)}
                  className="h-10 px-5 rounded-lg border border-blue-200 hover:bg-[#F4F8FF] text-[#1865F2] text-[12px] font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Download size={14} />
                  <span>Download Invoice</span>
                </button>

                <button
                  type="button"
                  onClick={() => router.push(scopePrefix)}
                  className="h-10 px-6 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-[12px] font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Go to Dashboard</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Printable Invoice Modal (Figma Screenshot 47bd6575.png 1:1) */}
      {invoiceOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="relative w-full max-w-[600px] bg-white rounded-xl shadow-2xl overflow-hidden my-6">
            {/* Top Blue Accent Bar */}
            <div className="h-2.5 bg-[#1865F2] w-full" />

            <div className="p-7 sm:p-9 space-y-6">
              {/* Top Controls */}
              <div className="flex items-start justify-between gap-4">
                <span
                  role="img"
                  aria-label="Roofin"
                  className="inline-block w-[124px] h-[32px] bg-[#1865F2]"
                  style={{
                    maskImage: "url('/icon/sidebar/roofin-logo-full.svg')",
                    WebkitMaskImage: "url('/icon/sidebar/roofin-logo-full.svg')",
                    maskRepeat: "no-repeat",
                    WebkitMaskRepeat: "no-repeat",
                    maskPosition: "left center",
                    WebkitMaskPosition: "left center",
                    maskSize: "contain",
                    WebkitMaskSize: "contain",
                  }}
                />

                <div className="text-right space-y-1">
                  <div className="flex items-center justify-end gap-2">
                    <h3 className="text-[18px] font-bold text-[#0B132B]">
                      Invoice #{orderSnapshot.invoiceNo}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setInvoiceOpen(false)}
                      className="p-1 rounded-md hover:bg-slate-100 text-slate-400 cursor-pointer print:hidden"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div className="text-[11px] text-slate-500 space-y-0.5">
                    <div>
                      Invoice Number:{" "}
                      <span className="font-semibold text-[#0B132B]">{orderSnapshot.orderId}</span>
                    </div>
                    <div>
                      Date Release:{" "}
                      <span className="font-semibold text-[#0B132B]">{orderSnapshot.dateLabel}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* From / Billed To */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[11.5px]">
                <div>
                  <span className="text-slate-400 block">From:</span>
                  <span className="font-bold text-[#0B132B]">Roofin Technologies Pvt. Ltd.</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Billed to:</span>
                  <div className="font-bold text-[#0B132B]">{requesterName}</div>
                  <div className="text-slate-600 mt-0.5">
                    {billingAddress}, {city}, {stateName} - {pinCode}
                  </div>
                  {gstNumber && (
                    <div className="text-slate-500 mt-0.5">GST: {gstNumber}</div>
                  )}
                </div>
              </div>

              {/* Itemized Table */}
              <div className="border-t border-b border-slate-100">
                <div className="grid grid-cols-12 bg-slate-100/80 px-3 py-2 text-[11px] font-bold text-[#0B132B]">
                  <span className="col-span-6">Description</span>
                  <span className="col-span-3">Billing Cycle</span>
                  <span className="col-span-3 text-right">Amount</span>
                </div>
                <div className="divide-y divide-slate-100 text-[11.5px]">
                  <div className="grid grid-cols-12 px-3 py-2.5 text-[#0B132B]">
                    <span className="col-span-6 font-semibold">{activePlan.name} Plan</span>
                    <span className="col-span-3 text-slate-600">{activePlan.cycleLabel}</span>
                    <span className="col-span-3 text-right font-semibold">
                      ₹{activePlan.numericPrice}
                    </span>
                  </div>
                  <div className="grid grid-cols-12 px-3 py-2 text-slate-600">
                    <span className="col-span-6" />
                    <span className="col-span-3">Subtotal</span>
                    <span className="col-span-3 text-right">₹{activePlan.numericPrice}</span>
                  </div>
                  <div className="grid grid-cols-12 px-3 py-2 text-slate-600">
                    <span className="col-span-6" />
                    <span className="col-span-3">GST (18%)</span>
                    <span className="col-span-3 text-right">₹{gstAmount}</span>
                  </div>
                </div>
              </div>

              {/* Totals Summary */}
              <div className="flex justify-end">
                <div className="w-56 space-y-1.5 text-[12px]">
                  <div className="flex justify-between text-slate-500">
                    <span>Subtotal:</span>
                    <span>₹{activePlan.numericPrice}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Tax (18%):</span>
                    <span>₹{gstAmount}</span>
                  </div>
                  <div className="flex justify-between font-bold text-[#0B132B] border-t border-slate-100 pt-1.5">
                    <span>Total:</span>
                    <span>₹{totalAmount}</span>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-end justify-between gap-4 pt-4 border-t border-slate-100 text-[11px] text-slate-500">
                <span>Thank you for choosing Roofin!</span>
                <div className="flex items-center gap-2 print:hidden">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="h-9 px-4 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer size={13} />
                    <span>Print / Save PDF</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="h-2.5 bg-[#1865F2] w-full" />
          </div>
        </div>
      )}
    </div>
  );
}
