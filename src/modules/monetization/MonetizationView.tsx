"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CreditCard,
  Download,
  Flame,
  Loader2,
  Package,
  Printer,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import toast from "react-hot-toast";
import { Can } from "@/guards/Can";
import { getApiErrorMessage } from "@/helpers";
import { usePermissions } from "@/helpers/usePermissions";
import { useAppSelector } from "@/store/hooks";
import {
  monetizationApi,
  type AddOnCategory,
  type AddOnItem,
  type AddOnOptionItem,
  type AddOnSubscriptionItem,
  type MonetizationPaymentItem,
  type PlanSubscriptionItem,
  type SubscriptionPlanItem,
} from "./monetization.api";
import {
  buildPlanFeatureLines,
  extractMonetizationList,
  formatBillingDate,
  formatMoneyInr,
} from "./monetization.helpers";

type CheckoutStage = "choose" | "billing" | "processing" | "success";
type CatalogTab = "plans" | "addons" | "subscriptions" | "payments";

interface ActiveReceipt {
  orderId: string;
  invoiceNo: string;
  itemName: string;
  itemBadge: string;
  cycleLabel: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  paymentMethod: string;
  dateLabel: string;
}

const ADD_ON_CATEGORIES: Array<{ id: "ALL" | AddOnCategory; label: string }> = [
  { id: "ALL", label: "All Add-Ons" },
  { id: "LISTING", label: "Extra Listings" },
  { id: "LEADS", label: "Buyer Leads" },
  { id: "TEAM", label: "Team Seats" },
  { id: "BOOST", label: "Property Boost" },
];

export function MonetizationView() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAppSelector((s) => s.auth.user);
  const { userScope } = usePermissions();
  const scopePrefix = userScope === "ORGANIZATION" ? "/organization" : "/seller";
  const planTarget = userScope === "ORGANIZATION" ? "ORGANIZATION" : "INDIVIDUAL";

  const [catalogTab, setCatalogTab] = useState<CatalogTab>("plans");
  const [billingCycle, setBillingCycle] = useState<"MONTHLY" | "YEARLY">("MONTHLY");
  const [addOnCategory, setAddOnCategory] = useState<"ALL" | AddOnCategory>("ALL");
  const [subStatusFilter, setSubStatusFilter] = useState<"ALL" | "ACTIVE" | "CANCELED" | "EXPIRED">("ALL");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<"ALL" | "PENDING" | "PAID" | "FAILED">("ALL");

  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanItem | null>(null);
  const [selectedAddOn, setSelectedAddOn] = useState<{
    addOn: AddOnItem;
    option: AddOnOptionItem;
  } | null>(null);
  const [detailModal, setDetailModal] = useState<
    | { kind: "plan"; data: PlanSubscriptionItem }
    | { kind: "addon"; data: AddOnSubscriptionItem }
    | null
  >(null);
  const [stage, setStage] = useState<CheckoutStage>("choose");
  const [activeReceipt, setActiveReceipt] = useState<ActiveReceipt | null>(null);
  const [invoiceOpen, setInvoiceOpen] = useState(false);

  const [billingEntity, setBillingEntity] = useState<"business" | "individual">(
    userScope === "ORGANIZATION" ? "business" : "individual"
  );
  const [orgName, setOrgName] = useState(
    [user?.person?.firstName, user?.person?.lastName].filter(Boolean).join(" ") ||
      "Roofin Seller"
  );
  const [gstNumber, setGstNumber] = useState("");
  const [panNumber, setPanNumber] = useState("");
  const [billingAddress, setBillingAddress] = useState(
    "Greater Noida, Gautam Budh Nagar, Uttar Pradesh"
  );
  const [city, setCity] = useState(user?.person?.city || "Greater Noida");
  const [stateName, setStateName] = useState(user?.person?.state || "Uttar Pradesh");
  const [pinCode, setPinCode] = useState("201310");
  const [useAddressForInvoice, setUseAddressForInvoice] = useState(true);

  const plansQuery = useQuery<SubscriptionPlanItem[], Error>({
    queryKey: ["monetization", "plans", planTarget, billingCycle],
    queryFn: async () => {
      const res = await monetizationApi.listPublicPlans({
        page: 1,
        limit: 20,
        target: planTarget,
        billingCycle,
      });
      return extractMonetizationList<SubscriptionPlanItem>(res).sort(
        (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
      );
    },
  });

  const addOnsQuery = useQuery<AddOnItem[], Error>({
    queryKey: ["monetization", "add-ons", addOnCategory],
    queryFn: async () => {
      const res = await monetizationApi.listPublicAddOns({
        page: 1,
        limit: 20,
        ...(addOnCategory !== "ALL" ? { category: addOnCategory } : {}),
      });
      return extractMonetizationList<AddOnItem>(res).sort(
        (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
      );
    },
  });

  const mySubsQuery = useQuery<PlanSubscriptionItem[], Error>({
    queryKey: ["monetization", "subscriptions", "me", subStatusFilter],
    queryFn: async () => {
      const res = await monetizationApi.listMySubscriptions({
        page: 1,
        limit: 20,
        ...(subStatusFilter !== "ALL" ? { status: subStatusFilter } : {}),
      });
      return extractMonetizationList<PlanSubscriptionItem>(res);
    },
  });

  const myAddOnSubsQuery = useQuery<AddOnSubscriptionItem[], Error>({
    queryKey: ["monetization", "add-on-subscriptions", "me", subStatusFilter],
    queryFn: async () => {
      const res = await monetizationApi.listMyAddOnSubscriptions({
        page: 1,
        limit: 20,
        ...(subStatusFilter !== "ALL" ? { status: subStatusFilter } : {}),
      });
      return extractMonetizationList<AddOnSubscriptionItem>(res);
    },
  });

  const myPaymentsQuery = useQuery<MonetizationPaymentItem[], Error>({
    queryKey: ["monetization", "payments", "me", paymentStatusFilter],
    queryFn: async () => {
      const res = await monetizationApi.listMyPayments({
        page: 1,
        limit: 20,
        ...(paymentStatusFilter !== "ALL" ? { status: paymentStatusFilter } : {}),
      });
      return extractMonetizationList<MonetizationPaymentItem>(res);
    },
  });

  const invalidateMonetization = () =>
    queryClient.invalidateQueries({ queryKey: ["monetization"] });

  const inspectPlanSubMutation = useMutation({
    mutationFn: (subscriptionId: string) => monetizationApi.getMySubscription(subscriptionId),
    onSuccess: (res, subscriptionId) => {
      const fallback = mySubscriptions.find((s) => s.id === subscriptionId);
      const data = res?.data ?? fallback;
      if (data) setDetailModal({ kind: "plan", data });
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Could not load subscription details."));
    },
  });

  const inspectAddOnSubMutation = useMutation({
    mutationFn: (addOnSubscriptionId: string) =>
      monetizationApi.getMyAddOnSubscription(addOnSubscriptionId),
    onSuccess: (res, addOnSubscriptionId) => {
      const fallback = myAddOnSubscriptions.find((s) => s.id === addOnSubscriptionId);
      const data = res?.data ?? fallback;
      if (data) setDetailModal({ kind: "addon", data });
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Could not load add-on subscription details."));
    },
  });

  const confirmPaymentMutation = useMutation({
    mutationFn: (paymentId: string) =>
      monetizationApi.confirmPayment({
        paymentId,
        success: true,
        providerPaymentId: `manual_portal_${Date.now()}`,
      }),
    onSuccess: () => {
      toast.success("Payment confirmed and subscription activated");
      void invalidateMonetization();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Could not confirm payment."));
    },
  });

  const cancelPlanMutation = useMutation({
    mutationFn: (subscriptionId: string) =>
      monetizationApi.cancelSubscription(subscriptionId, { cancelAtPeriodEnd: true }),
    onSuccess: () => {
      toast.success("Subscription scheduled for cancellation at period end");
      void invalidateMonetization();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Could not cancel subscription."));
    },
  });

  const cancelAddOnMutation = useMutation({
    mutationFn: (addOnSubscriptionId: string) =>
      monetizationApi.cancelAddOnSubscription(addOnSubscriptionId),
    onSuccess: () => {
      toast.success("Add-on subscription cancelled");
      void invalidateMonetization();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Could not cancel add-on subscription."));
    },
  });

  const plans = useMemo(() => plansQuery.data ?? [], [plansQuery.data]);
  const addOns = addOnsQuery.data ?? [];
  const mySubscriptions = mySubsQuery.data ?? [];
  const myAddOnSubscriptions = myAddOnSubsQuery.data ?? [];
  const myPayments = myPaymentsQuery.data ?? [];

  const checkoutSummary = useMemo(() => {
    if (selectedAddOn) {
      const price = Number(selectedAddOn.option.price ?? 0);
      return {
        kind: "ADD_ON" as const,
        name: selectedAddOn.addOn.name,
        badge: selectedAddOn.addOn.category,
        tagline:
          selectedAddOn.option.label ||
          selectedAddOn.addOn.description ||
          "Workspace & Listing Add-On",
        cycle: selectedAddOn.addOn.billingCycle,
        price,
        features: [
          selectedAddOn.option.quantity
            ? `Quantity: ${selectedAddOn.option.quantity}`
            : null,
          selectedAddOn.option.durationDays
            ? `Validity: ${selectedAddOn.option.durationDays} Days`
            : null,
          selectedAddOn.addOn.description || null,
        ].filter((v): v is string => Boolean(v)),
      };
    }

    const plan = selectedPlan ?? plans[0] ?? null;
    if (!plan) return null;

    return {
      kind: "SUBSCRIPTION" as const,
      plan,
      name: plan.name,
      badge: plan.target === "ORGANIZATION" ? "Organisation Plan" : "Individual Plan",
      tagline: plan.description || "Unlock higher property limits & lead velocity.",
      cycle: plan.billingCycle,
      price: Number(plan.price ?? 0),
      features: buildPlanFeatureLines(plan.limits, plan.features),
    };
  }, [plans, selectedAddOn, selectedPlan]);

  const startPlanCheckout = (plan: SubscriptionPlanItem) => {
    setSelectedAddOn(null);
    setSelectedPlan(plan);
    setStage("billing");
  };

  const startAddOnCheckout = (addOn: AddOnItem, option: AddOnOptionItem) => {
    setSelectedPlan(null);
    setSelectedAddOn({ addOn, option });
    setStage("billing");
  };

  const handleBillingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutSummary) return;
    if (!orgName.trim() || !billingAddress.trim()) {
      toast.error("Please fill in Billing Name and Billing Address.");
      return;
    }

    setStage("processing");
    const idempotencyKey = `roofin-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    try {
      let paymentResult: MonetizationPaymentItem | undefined;

      if (checkoutSummary.kind === "SUBSCRIPTION") {
        const plan = checkoutSummary.plan;
        if (checkoutSummary.price <= 0) {
          const subRes = await monetizationApi.subscribePlan({
            planId: plan.id,
            autoRenew: true,
          });
          setActiveReceipt({
            orderId: subRes?.data?.id || idempotencyKey,
            invoiceNo: `FREE-${Math.floor(1000 + Math.random() * 8999)}`,
            itemName: plan.name,
            itemBadge: checkoutSummary.badge,
            cycleLabel: plan.billingCycle,
            subtotal: 0,
            taxAmount: 0,
            totalAmount: 0,
            paymentMethod: "Free Plan Activation",
            dateLabel: formatBillingDate(new Date().toISOString()),
          });
        } else {
          const orderRes = await monetizationApi.createPaymentOrder({
            purpose: "SUBSCRIPTION",
            planId: plan.id,
            idempotencyKey,
          });
          const paymentId = orderRes?.data?.id;
          if (paymentId) {
            const confirmRes = await monetizationApi.confirmPayment({
              paymentId,
              success: true,
              providerPaymentId: `portal_${Date.now()}`,
            });
            paymentResult = confirmRes?.data ?? orderRes?.data;
          } else {
            await monetizationApi.subscribePlan({ planId: plan.id, autoRenew: true });
          }

          const subtotal = Number(paymentResult?.subtotal ?? checkoutSummary.price);
          const taxAmount = Number(paymentResult?.taxAmount ?? Math.round(subtotal * 0.18));
          const totalAmount = Number(paymentResult?.amount ?? subtotal + taxAmount);

          setActiveReceipt({
            orderId: paymentResult?.providerOrderId || paymentResult?.id || idempotencyKey,
            invoiceNo:
              paymentResult?.invoiceNumber || `INV-${Math.floor(1000 + Math.random() * 8999)}`,
            itemName: plan.name,
            itemBadge: checkoutSummary.badge,
            cycleLabel: plan.billingCycle,
            subtotal,
            taxAmount,
            totalAmount,
            paymentMethod: paymentResult?.paymentMethod || "Online / Manual Checkout",
            dateLabel: formatBillingDate(paymentResult?.paidAt || new Date().toISOString()),
          });
        }
      } else if (selectedAddOn) {
        if (checkoutSummary.price <= 0) {
          const subRes = await monetizationApi.subscribeAddOn({
            addOnOptionId: selectedAddOn.option.id,
          });
          setActiveReceipt({
            orderId: subRes?.data?.id || idempotencyKey,
            invoiceNo: `FREE-${Math.floor(1000 + Math.random() * 8999)}`,
            itemName: `${selectedAddOn.addOn.name} (${selectedAddOn.option.label || "Option"})`,
            itemBadge: selectedAddOn.addOn.category,
            cycleLabel: selectedAddOn.addOn.billingCycle,
            subtotal: 0,
            taxAmount: 0,
            totalAmount: 0,
            paymentMethod: "Free Add-On Activation",
            dateLabel: formatBillingDate(new Date().toISOString()),
          });
        } else {
          const orderRes = await monetizationApi.createPaymentOrder({
            purpose: "ADD_ON",
            addOnOptionId: selectedAddOn.option.id,
            idempotencyKey,
          });
          const paymentId = orderRes?.data?.id;
          if (paymentId) {
            const confirmRes = await monetizationApi.confirmPayment({
              paymentId,
              success: true,
              providerPaymentId: `portal_${Date.now()}`,
            });
            paymentResult = confirmRes?.data ?? orderRes?.data;
          } else {
            await monetizationApi.subscribeAddOn({
              addOnOptionId: selectedAddOn.option.id,
            });
          }

          const subtotal = Number(paymentResult?.subtotal ?? checkoutSummary.price);
          const taxAmount = Number(paymentResult?.taxAmount ?? Math.round(subtotal * 0.18));
          const totalAmount = Number(paymentResult?.amount ?? subtotal + taxAmount);

          setActiveReceipt({
            orderId: paymentResult?.providerOrderId || paymentResult?.id || idempotencyKey,
            invoiceNo:
              paymentResult?.invoiceNumber || `INV-${Math.floor(1000 + Math.random() * 8999)}`,
            itemName: `${selectedAddOn.addOn.name} (${selectedAddOn.option.label || "Option"})`,
            itemBadge: selectedAddOn.addOn.category,
            cycleLabel: selectedAddOn.addOn.billingCycle,
            subtotal,
            taxAmount,
            totalAmount,
            paymentMethod: paymentResult?.paymentMethod || "Online / Manual Checkout",
            dateLabel: formatBillingDate(paymentResult?.paidAt || new Date().toISOString()),
          });
        }
      }

      await invalidateMonetization();
      setStage("success");
      toast.success("Plan activated successfully!");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Payment or subscription failed. Please try again."));
      setStage("billing");
    }
  };

  const requesterName =
    [user?.person?.firstName, user?.person?.lastName].filter(Boolean).join(" ") ||
    orgName ||
    "Roofin Customer";

  if (stage === "choose") {
    return (
      <div className="space-y-6 font-jakarta pb-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-100 text-[#1865F2] font-bold text-[10px] uppercase tracking-wider mb-1">
              <Rocket size={12} />
              Plans, Add-Ons &amp; Billing
            </span>
            <h2 className="text-[22px] font-bold text-[#0B132B]">
              Upgrade Your Workspace &amp; Boost Listings
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose a subscription plan, buy quota or boost add-ons, and track invoices.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {catalogTab === "plans" && (
              <div className="inline-flex items-center p-1 rounded-xl border border-slate-200 bg-slate-50">
                {(["MONTHLY", "YEARLY"] as const).map((cycle) => (
                  <button
                    key={cycle}
                    type="button"
                    onClick={() => setBillingCycle(cycle)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      billingCycle === cycle
                        ? "bg-[#1865F2] text-white shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {cycle === "MONTHLY" ? "Monthly" : "Yearly"}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => void invalidateMonetization()}
              className="h-9 px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw size={13} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Navigation Strip */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: "plans", label: `Subscription Plans (${plans.length})` },
            { id: "addons", label: `Add-Ons & Boosts (${addOns.length})` },
            {
              id: "subscriptions",
              label: `My Subscriptions (${mySubscriptions.length + myAddOnSubscriptions.length})`,
            },
            { id: "payments", label: `Payment History (${myPayments.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCatalogTab(tab.id as CatalogTab)}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap cursor-pointer ${
                catalogTab === tab.id
                  ? "bg-[#1865F2] text-white border-[#1865F2] shadow-xs"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Subscription Plans */}
        {catalogTab === "plans" && (
          <>
            {plansQuery.isError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex items-center justify-between gap-3 text-xs text-rose-800">
                <div className="flex items-center gap-2">
                  <AlertCircle size={16} className="text-rose-600 shrink-0" />
                  <span>{getApiErrorMessage(plansQuery.error, "Could not load subscription plans.")}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void plansQuery.refetch()}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw size={12} />
                  Retry
                </button>
              </div>
            )}

            {plansQuery.isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[1, 2, 3].map((idx) => (
                  <div key={idx} className="h-80 rounded-2xl bg-slate-100 animate-pulse" />
                ))}
              </div>
            ) : plans.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center space-y-2">
                <Sparkles size={28} className="mx-auto text-slate-400" />
                <p className="text-sm font-bold text-slate-700">
                  No {billingCycle.toLowerCase()} plans found for {planTarget.toLowerCase()} accounts
                </p>
                <p className="text-xs text-slate-400">
                  Switch Monthly / Yearly or check Add-Ons above.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                {plans.map((plan, idx) => {
                  const featureLines = buildPlanFeatureLines(plan.limits, plan.features);
                  const isPopular = idx === 1 || plan.code.includes("PRO");
                  const isSelected = (selectedPlan?.id ?? plans[0]?.id) === plan.id;

                  return (
                    <div
                      key={plan.id}
                      onClick={() => setSelectedPlan(plan)}
                      className={`rounded-2xl border transition-all p-6 bg-white flex flex-col justify-between relative cursor-pointer ${
                        isSelected
                          ? "border-2 border-[#1865F2] shadow-md ring-2 ring-blue-100"
                          : "border-slate-200 hover:border-slate-300 shadow-2xs"
                      }`}
                    >
                      {isPopular && (
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-[#1865F2] text-white font-bold text-[10px] uppercase tracking-wider shadow-sm flex items-center gap-1">
                          <Flame size={12} />
                          <span>Popular</span>
                        </div>
                      )}

                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                            {plan.target}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#1865F2] font-bold text-[10px]">
                            {plan.billingCycle}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-[18px] font-bold text-[#0B132B]">{plan.name}</h3>
                          <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                            {plan.description || `Code: ${plan.code}`}
                          </p>
                        </div>

                        <div className="pt-2 pb-2 border-y border-slate-100">
                          <span className="text-2xl font-black text-[#0B132B]">
                            {formatMoneyInr(plan.price)}
                          </span>
                          {Number(plan.price) > 0 && (
                            <span className="text-xs text-slate-400 font-medium ml-1">
                              / {plan.billingCycle === "YEARLY" ? "year" : "month"}
                            </span>
                          )}
                        </div>

                        <div className="space-y-2 pt-1">
                          {featureLines.map((feat) => (
                            <div key={feat} className="flex items-start gap-2 text-xs text-slate-700">
                              <div className="w-4 h-4 rounded-full bg-blue-50 text-[#1865F2] flex items-center justify-center shrink-0 mt-0.5">
                                <Check size={10} strokeWidth={3} />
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
                              startPlanCheckout(plan);
                            }}
                            className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 ${
                              isSelected
                                ? "bg-[#1865F2] hover:bg-blue-700 text-white shadow-sm"
                                : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                            }`}
                          >
                            <Zap size={14} />
                            <span>
                              {Number(plan.price) <= 0
                                ? `Activate ${plan.name}`
                                : `Subscribe ${plan.name}`}
                            </span>
                          </button>
                        </Can>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* Tab 2: Add-Ons & Boosts */}
        {catalogTab === "addons" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {ADD_ON_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setAddOnCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                    addOnCategory === cat.id
                      ? "bg-[#EAF2FF] text-[#1865F2] border-[#1865F2]"
                      : "bg-white text-slate-600 border-slate-200"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {addOnsQuery.isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2].map((idx) => (
                  <div key={idx} className="h-44 rounded-2xl bg-slate-100 animate-pulse" />
                ))}
              </div>
            ) : addOns.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center space-y-2">
                <Package size={28} className="mx-auto text-slate-400" />
                <p className="text-sm font-bold text-slate-700">No add-ons available in this category</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {addOns.map((addOn) => (
                  <div
                    key={addOn.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#1865F2] text-[10px] font-bold">
                          {addOn.category} • {addOn.billingCycle}
                        </span>
                        <h3 className="text-base font-bold text-[#0B132B] mt-1">{addOn.name}</h3>
                        {addOn.description && (
                          <p className="text-xs text-slate-500 mt-0.5">{addOn.description}</p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {(addOn.options ?? []).map((opt) => (
                        <div
                          key={opt.id}
                          className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-2 bg-slate-50/50"
                        >
                          <div>
                            <div className="text-xs font-bold text-[#0B132B]">
                              {opt.label ||
                                (opt.quantity
                                  ? `${opt.quantity} Units`
                                  : opt.durationDays
                                    ? `${opt.durationDays} Days`
                                    : "Standard Pack")}
                            </div>
                            <div className="text-xs font-extrabold text-[#1865F2] mt-0.5">
                              {formatMoneyInr(opt.price)}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => startAddOnCheckout(addOn, opt)}
                            className="px-3 py-1.5 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer"
                          >
                            Buy
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: My Active Subscriptions */}
        {catalogTab === "subscriptions" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {(["ALL", "ACTIVE", "CANCELED", "EXPIRED"] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setSubStatusFilter(status)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                    subStatusFilter === status
                      ? "bg-[#EAF2FF] text-[#1865F2] border-[#1865F2]"
                      : "bg-white text-slate-600 border-slate-200"
                  }`}
                >
                  {status === "ALL" ? "All Statuses" : status}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
                <h3 className="text-sm font-bold text-[#0B132B]">
                  Plan Subscriptions ({mySubscriptions.length})
                </h3>
                {mySubscriptions.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4">No plan subscriptions yet.</p>
                ) : (
                  <div className="space-y-3">
                    {mySubscriptions.map((sub) => (
                      <div
                        key={sub.id}
                        className="rounded-xl border border-slate-200 p-3.5 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-xs font-bold text-[#0B132B]">
                            {sub.plan?.name || sub.planId}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {sub.billingCycle} • {sub.status} • Ends{" "}
                            {formatBillingDate(sub.currentPeriodEnd)}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={inspectPlanSubMutation.isPending}
                            onClick={() => inspectPlanSubMutation.mutate(sub.id)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            Details
                          </button>
                          {sub.status === "ACTIVE" && !sub.cancelAtPeriodEnd && (
                            <button
                              type="button"
                              disabled={cancelPlanMutation.isPending}
                              onClick={() => cancelPlanMutation.mutate(sub.id)}
                              className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
                <h3 className="text-sm font-bold text-[#0B132B]">
                  Add-On Subscriptions ({myAddOnSubscriptions.length})
                </h3>
                {myAddOnSubscriptions.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4">No add-on purchases yet.</p>
                ) : (
                  <div className="space-y-3">
                    {myAddOnSubscriptions.map((sub) => (
                      <div
                        key={sub.id}
                        className="rounded-xl border border-slate-200 p-3.5 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-xs font-bold text-[#0B132B]">
                            {sub.addOnOption?.addOn?.name || "Add-On"}{" "}
                            {sub.addOnOption?.label ? `• ${sub.addOnOption.label}` : ""}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {sub.status}
                            {typeof sub.remainingQuantity === "number"
                              ? ` • Remaining: ${sub.remainingQuantity}/${sub.totalQuantity ?? sub.remainingQuantity}`
                              : ""}
                            {sub.endDate ? ` • Ends ${formatBillingDate(sub.endDate)}` : ""}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={inspectAddOnSubMutation.isPending}
                            onClick={() => inspectAddOnSubMutation.mutate(sub.id)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            Details
                          </button>
                          {sub.status === "ACTIVE" && (
                            <button
                              type="button"
                              disabled={cancelAddOnMutation.isPending}
                              onClick={() => cancelAddOnMutation.mutate(sub.id)}
                              className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {detailModal && (
              <div
                className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
                onClick={() => setDetailModal(null)}
              >
                <div
                  className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h4 className="text-sm font-bold text-[#0B132B]">
                      {detailModal.kind === "plan"
                        ? detailModal.data.plan?.name || "Subscription Details"
                        : detailModal.data.addOnOption?.addOn?.name || "Add-On Details"}
                    </h4>
                    <button
                      type="button"
                      onClick={() => setDetailModal(null)}
                      className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  {detailModal.kind === "plan" ? (
                    <dl className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <dt className="text-slate-400">Subscription ID</dt>
                        <dd className="font-semibold text-[#0B132B] truncate">{detailModal.data.id}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Status</dt>
                        <dd className="font-bold text-[#1865F2]">{detailModal.data.status}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Billing Cycle</dt>
                        <dd className="font-semibold text-[#0B132B]">{detailModal.data.billingCycle}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Auto Renew</dt>
                        <dd className="font-semibold text-[#0B132B]">
                          {detailModal.data.autoRenew ? "Enabled" : "Disabled"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Period Start</dt>
                        <dd className="font-semibold text-[#0B132B]">
                          {formatBillingDate(detailModal.data.currentPeriodStart)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Period End</dt>
                        <dd className="font-semibold text-[#0B132B]">
                          {formatBillingDate(detailModal.data.currentPeriodEnd)}
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <dl className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <dt className="text-slate-400">Add-On Subscription ID</dt>
                        <dd className="font-semibold text-[#0B132B] truncate">{detailModal.data.id}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Status</dt>
                        <dd className="font-bold text-[#1865F2]">{detailModal.data.status}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Option</dt>
                        <dd className="font-semibold text-[#0B132B]">
                          {detailModal.data.addOnOption?.label || detailModal.data.addOnOptionId}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Quota</dt>
                        <dd className="font-semibold text-[#0B132B]">
                          {detailModal.data.remainingQuantity ?? 0} / {detailModal.data.totalQuantity ?? 0}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Start Date</dt>
                        <dd className="font-semibold text-[#0B132B]">
                          {formatBillingDate(detailModal.data.startDate)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">End Date</dt>
                        <dd className="font-semibold text-[#0B132B]">
                          {formatBillingDate(detailModal.data.endDate)}
                        </dd>
                      </div>
                    </dl>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Payment History */}
        {catalogTab === "payments" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-[#0B132B]">
                My Payments ({myPayments.length})
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                {(["ALL", "PENDING", "PAID", "FAILED"] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setPaymentStatusFilter(status)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${
                      paymentStatusFilter === status
                        ? "bg-[#EAF2FF] text-[#1865F2] border-[#1865F2]"
                        : "bg-white text-slate-600 border-slate-200"
                    }`}
                  >
                    {status === "ALL" ? "All" : status}
                  </button>
                ))}
              </div>
            </div>

            {myPayments.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                <CreditCard size={24} className="mx-auto mb-2 text-slate-300" />
                No payment transactions recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                      <th className="py-2 pr-4">Invoice / ID</th>
                      <th className="py-2 pr-4">Purpose</th>
                      <th className="py-2 pr-4">Amount</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 pr-4">Date</th>
                      <th className="py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {myPayments.map((payment) => (
                      <tr key={payment.id}>
                        <td className="py-2.5 pr-4 font-bold text-[#0B132B]">
                          {payment.invoiceNumber || payment.id.slice(0, 8)}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600">
                          {payment.plan?.name ||
                            payment.addOnOption?.addOn?.name ||
                            payment.purpose}
                        </td>
                        <td className="py-2.5 pr-4 font-extrabold text-[#1865F2]">
                          {formatMoneyInr(payment.amount)}
                        </td>
                        <td className="py-2.5 pr-4">
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                            {payment.status}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 text-slate-500">
                          {formatBillingDate(payment.paidAt || payment.createdAt)}
                        </td>
                        <td className="py-2.5 text-right">
                          {payment.status === "PENDING" ? (
                            <button
                              type="button"
                              disabled={confirmPaymentMutation.isPending}
                              onClick={() => confirmPaymentMutation.mutate(payment.id)}
                              className="px-2.5 py-1 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              Confirm Payment
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck size={28} className="text-[#1865F2] shrink-0" />
            <div>
              <h4 className="text-xs font-bold text-[#0B132B]">
                Live Monetization &amp; GST Invoices
              </h4>
              <p className="text-[11px] text-slate-500">
                Subscriptions, add-on packs, and payment confirmations sync directly with Roofin backend.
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

  const subtotal = checkoutSummary?.price ?? 0;
  const gstAmount = Math.round(subtotal * 0.18);
  const totalAmount = subtotal + gstAmount;

  return (
    <div className="space-y-5 font-jakarta pb-12">
      <div className="bg-white rounded-2xl border border-slate-100 px-6 py-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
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

      {/* Checkout Stepper */}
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {checkoutSummary && (
          <div className="lg:col-span-5 bg-[#F8FAFF] rounded-2xl border border-slate-100 p-6 shadow-2xs space-y-5 relative overflow-hidden">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-2.5 z-10">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-blue-100 text-[#1865F2] text-[11px] font-semibold shadow-2xs">
                  <Building2 size={12} />
                  <span>{checkoutSummary.badge}</span>
                </span>

                <div>
                  <h2 className="text-[20px] font-bold text-[#0B132B]">{checkoutSummary.name}</h2>
                  <p className="text-[11.5px] text-slate-500">{checkoutSummary.tagline}</p>
                </div>

                <div className="text-[28px] font-extrabold text-[#0B132B] leading-none pt-1">
                  {formatMoneyInr(checkoutSummary.price)}
                  {checkoutSummary.price > 0 && (
                    <span className="text-[14px] font-medium text-slate-500">
                      {" "}
                      /{checkoutSummary.cycle}
                    </span>
                  )}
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
              {checkoutSummary.features.map((feat) => (
                <div key={feat} className="flex items-center gap-2.5 text-[12px] text-[#0B132B]">
                  <span className="w-4 h-4 rounded-full bg-[#1865F2] text-white flex items-center justify-center shrink-0">
                    <Check size={10} strokeWidth={3} />
                  </span>
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 p-6 sm:p-7 shadow-2xs">
          {stage === "billing" && (
            <form onSubmit={handleBillingSubmit} className="space-y-4">
              <div>
                <h2 className="text-[18px] font-bold text-[#0B132B]">Billing Details</h2>
                <p className="text-[11.5px] text-slate-500 mt-0.5">
                  Add your billing information to confirm your order and invoice.
                </p>
              </div>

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
                    placeholder="22AAAAA0000A1Z5"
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
                    placeholder="ABCDE1234F"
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
                  <span>Pay ₹{totalAmount.toLocaleString("en-IN")}</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </form>
          )}

          {stage === "processing" && (
            <div className="py-12 flex flex-col items-center text-center space-y-5">
              <Loader2 size={54} className="text-[#1865F2] animate-spin" strokeWidth={2} />
              <div>
                <h2 className="text-[20px] font-bold text-[#0B132B]">
                  Processing your Payment Order
                </h2>
                <p className="text-[12px] text-slate-500 mt-1">
                  Creating order and confirming subscription with server...
                </p>
              </div>
            </div>
          )}

          {stage === "success" && activeReceipt && (
            <div className="py-4 flex flex-col items-center space-y-5">
              <div className="w-14 h-14 rounded-full bg-[#22C55E] text-white flex items-center justify-center shadow-md">
                <Check size={28} strokeWidth={3} />
              </div>

              <div className="text-center">
                <h2 className="text-[20px] font-bold text-[#0B132B]">
                  Payment Successful
                </h2>
                <p className="text-[11.5px] text-slate-500 mt-0.5">
                  {activeReceipt.itemName} ({activeReceipt.itemBadge}) is now active.
                </p>
              </div>

              <div className="w-full rounded-xl border border-slate-200/80 divide-y divide-slate-100 text-[12px]">
                {[
                  { label: "Order ID", val: activeReceipt.orderId },
                  { label: "Plan / Item", val: activeReceipt.itemName },
                  { label: "Billing Cycle", val: activeReceipt.cycleLabel },
                  {
                    label: "Amount Paid",
                    val: `₹${activeReceipt.totalAmount.toLocaleString("en-IN")}`,
                  },
                  { label: "Payment Method", val: activeReceipt.paymentMethod },
                  { label: "Date", val: activeReceipt.dateLabel },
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

      {/* Printable Invoice Modal */}
      {invoiceOpen && activeReceipt && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="relative w-full max-w-[600px] bg-white rounded-xl shadow-2xl overflow-hidden my-6">
            <div className="h-2.5 bg-[#1865F2] w-full" />

            <div className="p-7 sm:p-9 space-y-6">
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
                      Invoice #{activeReceipt.invoiceNo}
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
                      Order ID:{" "}
                      <span className="font-semibold text-[#0B132B]">{activeReceipt.orderId}</span>
                    </div>
                    <div>
                      Date:{" "}
                      <span className="font-semibold text-[#0B132B]">{activeReceipt.dateLabel}</span>
                    </div>
                  </div>
                </div>
              </div>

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
                  {gstNumber && <div className="text-slate-500 mt-0.5">GST: {gstNumber}</div>}
                </div>
              </div>

              <div className="border-t border-b border-slate-100">
                <div className="grid grid-cols-12 bg-slate-100/80 px-3 py-2 text-[11px] font-bold text-[#0B132B]">
                  <span className="col-span-6">Description</span>
                  <span className="col-span-3">Billing Cycle</span>
                  <span className="col-span-3 text-right">Amount</span>
                </div>
                <div className="divide-y divide-slate-100 text-[11.5px]">
                  <div className="grid grid-cols-12 px-3 py-2.5 text-[#0B132B]">
                    <span className="col-span-6 font-semibold">{activeReceipt.itemName}</span>
                    <span className="col-span-3 text-slate-600">{activeReceipt.cycleLabel}</span>
                    <span className="col-span-3 text-right font-semibold">
                      ₹{activeReceipt.subtotal.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="grid grid-cols-12 px-3 py-2 text-slate-600">
                    <span className="col-span-6" />
                    <span className="col-span-3">GST (18%)</span>
                    <span className="col-span-3 text-right">
                      ₹{activeReceipt.taxAmount.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <div className="w-56 space-y-1.5 text-[12px]">
                  <div className="flex justify-between font-bold text-[#0B132B] pt-1">
                    <span>Total:</span>
                    <span>₹{activeReceipt.totalAmount.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-end justify-between gap-4 pt-4 border-t border-slate-100 text-[11px] text-slate-500">
                <span>Thank you for choosing Roofin!</span>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="h-9 px-4 rounded-lg bg-[#1865F2] hover:bg-blue-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer print:hidden"
                >
                  <Printer size={13} />
                  <span>Print / Save PDF</span>
                </button>
              </div>
            </div>

            <div className="h-2.5 bg-[#1865F2] w-full" />
          </div>
        </div>
      )}
    </div>
  );
}
