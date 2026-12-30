"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  IndianRupee,
  MoreHorizontal,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import toast from "react-hot-toast";
import { getApiErrorMessage } from "@/helpers";
import {
  extractMonetizationList,
  formatBillingDate,
  formatMoneyInr,
  monetizationApi,
  type AddOnItem,
  type BillingCycle,
  type MonetizationPaymentItem,
  type PlanSubscriptionItem,
  type SubscriptionPlanItem,
  type TargetAudience,
} from "@/modules/monetization/monetization.api";

interface OperationsRevenueViewProps {
  mode: "overview" | "plans" | "transactions";
}

const REVENUE_TREND_SERIES = [
  { month: "Jul", amount: 8 },
  { month: "Aug", amount: 13 },
  { month: "Sep", amount: 15 },
  { month: "Oct", amount: 19 },
  { month: "Nov", amount: 21 },
  { month: "Dec", amount: 28 },
];

const REVENUE_BY_PLAN = [
  { name: "Organisation", value: 52, color: "#1865F2" },
  { name: "Individual seller", value: 33, color: "#60A5FA" },
  { name: "Promotions", value: 15, color: "#BFDBFE" },
];

export function OperationsRevenueView({ mode }: OperationsRevenueViewProps) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [subTab, setSubTab] = useState("all");
  const [catalogMode, setCatalogMode] = useState<"plans" | "addons">("plans");

  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlanItem | null>(null);
  const [planCode, setPlanCode] = useState("");
  const [planName, setPlanName] = useState("");
  const [planDesc, setPlanDesc] = useState("");
  const [planTarget, setPlanTarget] = useState<TargetAudience>("INDIVIDUAL");
  const [planCycle, setPlanCycle] = useState<BillingCycle>("MONTHLY");
  const [planPrice, setPlanPrice] = useState("499");
  const [planListingLimit, setPlanListingLimit] = useState("5");

  const [addOnModalOpen, setAddOnModalOpen] = useState(false);
  const [addOnCode, setAddOnCode] = useState("");
  const [addOnName, setAddOnName] = useState("");
  const [addOnDesc, setAddOnDesc] = useState("");

  const plansQuery = useQuery<SubscriptionPlanItem[]>({
    queryKey: ["operations", "monetization", "plans"],
    queryFn: async () => {
      try {
        const res = await monetizationApi.adminListPlans({ page: 1, limit: 50 });
        return extractMonetizationList<SubscriptionPlanItem>(res);
      } catch {
        const pub = await monetizationApi.listPublicPlans({ page: 1, limit: 50 }).catch(() => null);
        return extractMonetizationList<SubscriptionPlanItem>(pub);
      }
    },
  });

  const addOnsQuery = useQuery<AddOnItem[]>({
    queryKey: ["operations", "monetization", "addons"],
    queryFn: async () => {
      try {
        const res = await monetizationApi.adminListAddOns({ page: 1, limit: 50 });
        return extractMonetizationList<AddOnItem>(res);
      } catch {
        const pub = await monetizationApi.listPublicAddOns({ page: 1, limit: 50 }).catch(() => null);
        return extractMonetizationList<AddOnItem>(pub);
      }
    },
  });

  const subscriptionsQuery = useQuery<PlanSubscriptionItem[]>({
    queryKey: ["operations", "monetization", "subscriptions"],
    queryFn: async () => {
      try {
        const res = await monetizationApi.listMySubscriptions({ page: 1, limit: 50 });
        return extractMonetizationList<PlanSubscriptionItem>(res);
      } catch {
        return [];
      }
    },
  });

  const paymentsQuery = useQuery<MonetizationPaymentItem[]>({
    queryKey: ["operations", "monetization", "payments"],
    queryFn: async () => {
      try {
        const res = await monetizationApi.listMyPayments({ page: 1, limit: 50 });
        return extractMonetizationList<MonetizationPaymentItem>(res);
      } catch {
        return [];
      }
    },
  });

  const invalidateMonetization = () =>
    queryClient.invalidateQueries({ queryKey: ["operations", "monetization"] });

  const savePlanMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        code: planCode.trim() || `PLAN_${Date.now()}`,
        name: planName.trim(),
        description: planDesc.trim() || undefined,
        target: planTarget,
        billingCycle: planCycle,
        price: Number(planPrice) || 0,
        currency: "INR",
        limits: {
          ...(editingPlan?.limits ?? {}),
          activeListings: Number(planListingLimit) || 5,
        },
        isActive: true,
      };
      if (editingPlan) {
        return monetizationApi.adminUpdatePlan(editingPlan.id, payload);
      }
      return monetizationApi.adminCreatePlan(payload);
    },
    onSuccess: () => {
      toast.success(editingPlan ? "Plan updated." : "Subscription plan created.");
      setPlanModalOpen(false);
      setEditingPlan(null);
      void invalidateMonetization();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Could not save subscription plan."));
    },
  });

  const deletePlanMutation = useMutation({
    mutationFn: (id: string) => monetizationApi.adminDeletePlan(id),
    onSuccess: () => {
      toast.success("Plan deleted.");
      void invalidateMonetization();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Could not delete plan."));
    },
  });

  const createAddOnMutation = useMutation({
    mutationFn: () =>
      monetizationApi.adminCreateAddOn({
        code: addOnCode.trim() || `ADDON_${Date.now()}`,
        name: addOnName.trim(),
        description: addOnDesc.trim() || undefined,
        category: "LISTING",
        applicableTo: "ALL",
        billingCycle: "ONE_TIME",
        isActive: true,
      }),
    onSuccess: () => {
      toast.success("Add-on created.");
      setAddOnModalOpen(false);
      setAddOnCode("");
      setAddOnName("");
      setAddOnDesc("");
      void invalidateMonetization();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Could not create add-on."));
    },
  });

  const deleteAddOnMutation = useMutation({
    mutationFn: (id: string) => monetizationApi.adminDeleteAddOn(id),
    onSuccess: () => {
      toast.success("Add-on deleted.");
      void invalidateMonetization();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Could not delete add-on."));
    },
  });

  const plans = plansQuery.data ?? [];
  const addOns = addOnsQuery.data ?? [];
  const subscriptions = useMemo(() => subscriptionsQuery.data ?? [], [subscriptionsQuery.data]);
  const payments = useMemo(() => paymentsQuery.data ?? [], [paymentsQuery.data]);

  const totalRevenueAmount = payments
    .filter((p) => p.status === "PAID" || p.status === "SUCCESS")
    .reduce((sum, p) => sum + Number(p.amount ?? 0), 0);

  const filteredSubs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subscriptions.filter((s) => {
      const st = (s.status || "").toUpperCase();
      if (subTab === "active" && st !== "ACTIVE") return false;
      if (subTab === "expired" && st !== "EXPIRED" && st !== "CANCELED") return false;
      if (!q) return true;
      return (s.plan?.name || s.id).toLowerCase().includes(q);
    });
  }, [subscriptions, subTab, search]);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      const st = (p.status || "").toUpperCase();
      if (subTab === "successful" && st !== "PAID" && st !== "SUCCESS") return false;
      if (subTab === "processing" && st !== "PENDING") return false;
      if (subTab === "refunds" && st !== "REFUNDED") return false;
      if (subTab === "failed" && st !== "FAILED") return false;
      if (!q) return true;
      return (
        (p.invoiceNumber || p.id).toLowerCase().includes(q) ||
        (p.purpose || "").toLowerCase().includes(q)
      );
    });
  }, [payments, subTab, search]);

  const openNewPlanModal = () => {
    setEditingPlan(null);
    setPlanCode("");
    setPlanName("");
    setPlanDesc("");
    setPlanTarget("INDIVIDUAL");
    setPlanCycle("MONTHLY");
    setPlanPrice("499");
    setPlanListingLimit("5");
    setPlanModalOpen(true);
  };

  const openEditPlanModal = (plan: SubscriptionPlanItem) => {
    setEditingPlan(plan);
    setPlanCode(plan.code);
    setPlanName(plan.name);
    setPlanDesc(plan.description || "");
    setPlanTarget(plan.target === "ORGANIZATION" ? "ORGANIZATION" : "INDIVIDUAL");
    setPlanCycle(plan.billingCycle === "YEARLY" ? "YEARLY" : "MONTHLY");
    setPlanPrice(String(plan.price ?? 0));
    setPlanListingLimit(
      String(plan.limits?.activeListings ?? plan.limits?.propertyListings ?? 5)
    );
    setPlanModalOpen(true);
  };

  const handleExportPayments = () => {
    const rows = payments.map((p) =>
      `"${p.invoiceNumber || p.id}","${p.purpose}","${p.amount}","${p.status}","${formatBillingDate(p.createdAt)}"`
    );
    const blob = new Blob([["Invoice,Purpose,Amount,Status,Date", ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "roofin-transactions.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (mode === "overview") {
    return (
      <div className="space-y-5 font-jakarta pb-10">
        <div className="rounded-2xl bg-white border border-slate-100 px-6 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] border-l-[3.5px] border-l-[#1865F2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-[19px] font-bold text-[#0B132B]">Revenue overview</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Monitor platform monetization, active plans and transaction trends.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportPayments}
            className="h-9 px-4 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <Download size={14} />
            <span>Export Report</span>
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Revenue", val: formatMoneyInr(totalRevenueAmount), icon: IndianRupee, bg: "bg-[#EAF1FF] text-[#1865F2]" },
            { label: "Plans Configured", val: String(plans.length), icon: Package, bg: "bg-pink-50 text-pink-600" },
            { label: "Active subscriptions", val: String(subscriptions.filter((s) => s.status === "ACTIVE").length), icon: Users, bg: "bg-emerald-50 text-emerald-600" },
            { label: "Refunds", val: String(payments.filter((p) => p.status === "REFUNDED").length), icon: RotateCcw, bg: "bg-rose-50 text-rose-500" },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div
                key={k.label}
                className="rounded-2xl bg-white border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center gap-3.5"
              >
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${k.bg}`}>
                  <Icon size={18} />
                </span>
                <div>
                  <div className="text-[20px] font-extrabold text-[#0B132B] leading-tight">
                    {k.val}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500">{k.label}</div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold text-[#0B132B]">Revenue trend</h3>
              <span className="h-8 px-3 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-600 inline-flex items-center">
                Last 6 months
              </span>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={REVENUE_TREND_SERIES} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#94A3B8" }} />
                  <YAxis axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}L`} tick={{ fontSize: 10, fill: "#94A3B8" }} />
                  <Tooltip />
                  <Bar dataKey="amount" radius={[6, 6, 0, 0]} maxBarSize={36}>
                    {REVENUE_TREND_SERIES.map((item, idx) => (
                      <Cell key={item.month} fill={idx === REVENUE_TREND_SERIES.length - 1 ? "#1865F2" : "#93C5FD"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
            <h3 className="text-[15px] font-bold text-[#0B132B]">Revenue by plan</h3>
            <div className="flex items-center gap-4">
              <div className="relative w-36 h-36 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={REVENUE_BY_PLAN}
                      dataKey="value"
                      innerRadius={44}
                      outerRadius={64}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {REVENUE_BY_PLAN.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-sm font-extrabold text-[#0B132B]">
                    {formatMoneyInr(totalRevenueAmount)}
                  </span>
                  <span className="text-[10px] text-slate-400">Platform</span>
                </div>
              </div>
              <div className="flex-1 space-y-2.5 text-xs">
                {REVENUE_BY_PLAN.map((item) => (
                  <div key={item.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-slate-700 font-medium">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <span>{item.name}</span>
                    </span>
                    <span className="font-bold text-[#0B132B]">{item.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-bold text-[#0B132B]">Recent transactions</h3>
            <Link
              href="/operations/revenue/transactions"
              className="h-8 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1"
            >
              <span>View transactions</span>
              <ArrowRight size={12} />
            </Link>
          </div>
          {payments.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No recent transactions recorded.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">Customer</th>
                    <th className="py-2.5 px-3">Payment for</th>
                    <th className="py-2.5 px-3">Transaction ID</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.slice(0, 5).map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 px-3 font-bold text-[#0B132B]">
                        {p.plan?.name || p.addOnOption?.addOn?.name || "Customer"}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{p.purpose}</td>
                      <td className="py-2.5 px-3 text-slate-600">{p.invoiceNumber || p.id.slice(0, 10)}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#0B132B]">
                        {formatMoneyInr(p.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (mode === "plans") {
    return (
      <div className="space-y-5 font-jakarta pb-10">
        <div className="rounded-2xl bg-white border border-slate-100 px-6 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] border-l-[3.5px] border-l-[#1865F2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-[19px] font-bold text-[#0B132B]">Plans &amp; Subscriptions</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage seller plans, add-ons, subscription periods and renewals.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCatalogMode(catalogMode === "plans" ? "addons" : "plans")}
              className="h-9 px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
            >
              {catalogMode === "plans" ? `View Add-Ons (${addOns.length})` : `View Plans (${plans.length})`}
            </button>
            <button
              type="button"
              onClick={() => (catalogMode === "plans" ? openNewPlanModal() : setAddOnModalOpen(true))}
              className="h-9 px-4 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={14} />
              <span>{catalogMode === "plans" ? "Create plan" : "Create add-on"}</span>
            </button>
          </div>
        </div>

        {/* Top Plan / Add-On Catalog Cards */}
        {catalogMode === "plans" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {plans.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
                No subscription plans returned by backend yet. Click &ldquo;Create plan&rdquo; to add one.
              </div>
            ) : (
              plans.map((plan) => (
                <div
                  key={plan.id}
                  className="rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-full bg-[#EAF1FF] text-[#1865F2] flex items-center justify-center shrink-0">
                        {plan.target === "ORGANIZATION" ? <Building2 size={15} /> : <Users size={15} />}
                      </span>
                      <div>
                        <div className="text-sm font-bold text-[#0B132B]">{plan.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {plan.target} • {plan.code}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditPlanModal(plan)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer inline-flex items-center gap-1"
                      >
                        <Pencil size={11} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePlanMutation.mutate(plan.id)}
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50 cursor-pointer"
                        title="Delete plan"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-baseline justify-between pt-2 border-t border-slate-100">
                    <div>
                      <span className="text-lg font-extrabold text-[#0B132B]">
                        {formatMoneyInr(plan.price)}
                      </span>
                      <span className="text-[11px] text-slate-400 ml-1">/ {plan.billingCycle}</span>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-600">
                      Listings:{" "}
                      {plan.limits?.activeListings ??
                        plan.limits?.propertyListings ??
                        "Unlimited"}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {addOns.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
                No add-ons configured yet.
              </div>
            ) : (
              addOns.map((addOn) => (
                <div
                  key={addOn.id}
                  className="rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[#0B132B]">{addOn.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {addOn.category} • {addOn.billingCycle}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteAddOnMutation.mutate(addOn.id)}
                      className="p-1.5 rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                  <p className="text-xs text-slate-500">{addOn.description || "Workspace add-on"}</p>
                  <div className="text-[11px] font-semibold text-[#1865F2]">
                    {addOn.options?.length ?? 0} option(s)
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Subscriptions Table */}
        <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <h3 className="text-[16px] font-bold text-[#0B132B]">Subscriptions</h3>
          <div className="flex flex-wrap items-center gap-5 border-b border-slate-100 text-xs font-semibold">
            {[
              { id: "all", label: "All subscriptions" },
              { id: "active", label: "Active" },
              { id: "expired", label: "Expired" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
                  subTab === t.id ? "border-[#1865F2] text-[#1865F2]" : "border-transparent text-slate-500"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search records..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs outline-none focus:border-[#1865F2]"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold">
                <tr>
                  <th className="py-3 px-3">Subscriber / ID</th>
                  <th className="py-3 px-3">Plan</th>
                  <th className="py-3 px-3">Billing cycle</th>
                  <th className="py-3 px-3">Expiry</th>
                  <th className="py-3 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSubs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No subscriptions found.
                    </td>
                  </tr>
                ) : (
                  filteredSubs.map((s) => (
                    <tr key={s.id}>
                      <td className="py-3 px-3 font-bold text-[#0B132B]">{s.id.slice(0, 12)}</td>
                      <td className="py-3 px-3 text-slate-700">{s.plan?.name || s.planId}</td>
                      <td className="py-3 px-3 text-slate-600">{s.billingCycle}</td>
                      <td className="py-3 px-3 text-slate-600">{formatBillingDate(s.currentPeriodEnd)}</td>
                      <td className="py-3 px-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[10.5px] font-semibold">
                          • {s.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Create / Edit Plan Modal */}
        {planModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 border border-slate-200 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[#0B132B]">
                  {editingPlan ? "Edit Subscription Plan" : "Create Subscription Plan"}
                </h4>
                <button type="button" onClick={() => setPlanModalOpen(false)} className="text-slate-400 cursor-pointer">
                  <X size={16} />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  savePlanMutation.mutate();
                }}
                className="space-y-3 text-xs"
              >
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Code *</label>
                    <input
                      type="text"
                      value={planCode}
                      onChange={(e) => setPlanCode(e.target.value)}
                      placeholder="IND_PRO_MONTHLY"
                      required
                      className="w-full h-9 px-3 rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Name *</label>
                    <input
                      type="text"
                      value={planName}
                      onChange={(e) => setPlanName(e.target.value)}
                      placeholder="Pro Seller"
                      required
                      className="w-full h-9 px-3 rounded-lg border border-slate-200"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Target</label>
                    <select
                      value={planTarget}
                      onChange={(e) => setPlanTarget(e.target.value as TargetAudience)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white"
                    >
                      <option value="INDIVIDUAL">INDIVIDUAL</option>
                      <option value="ORGANIZATION">ORGANIZATION</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Billing Cycle</label>
                    <select
                      value={planCycle}
                      onChange={(e) => setPlanCycle(e.target.value as BillingCycle)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white"
                    >
                      <option value="MONTHLY">MONTHLY</option>
                      <option value="YEARLY">YEARLY</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Price (INR)</label>
                    <input
                      type="number"
                      value={planPrice}
                      onChange={(e) => setPlanPrice(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Property Limit</label>
                    <input
                      type="number"
                      value={planListingLimit}
                      onChange={(e) => setPlanListingLimit(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-200"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Description</label>
                  <input
                    type="text"
                    value={planDesc}
                    onChange={(e) => setPlanDesc(e.target.value)}
                    placeholder="Plan benefits..."
                    className="w-full h-9 px-3 rounded-lg border border-slate-200"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setPlanModalOpen(false)}
                    className="h-9 px-4 rounded-lg border border-slate-200 font-semibold text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savePlanMutation.isPending}
                    className="h-9 px-5 rounded-lg bg-[#1865F2] text-white font-bold cursor-pointer disabled:opacity-50"
                  >
                    {savePlanMutation.isPending ? "Saving..." : "Save Plan"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Create Add-On Modal */}
        {addOnModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 border border-slate-200 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[#0B132B]">Create Add-On</h4>
                <button type="button" onClick={() => setAddOnModalOpen(false)} className="text-slate-400 cursor-pointer">
                  <X size={16} />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createAddOnMutation.mutate();
                }}
                className="space-y-3 text-xs"
              >
                <input
                  type="text"
                  value={addOnCode}
                  onChange={(e) => setAddOnCode(e.target.value)}
                  placeholder="Code (e.g. EXTRA_LISTINGS)"
                  required
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
                <input
                  type="text"
                  value={addOnName}
                  onChange={(e) => setAddOnName(e.target.value)}
                  placeholder="Add-on Name"
                  required
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
                <input
                  type="text"
                  value={addOnDesc}
                  onChange={(e) => setAddOnDesc(e.target.value)}
                  placeholder="Description"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAddOnModalOpen(false)}
                    className="h-9 px-4 rounded-lg border border-slate-200 font-semibold text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createAddOnMutation.isPending}
                    className="h-9 px-5 rounded-lg bg-[#1865F2] text-white font-bold cursor-pointer disabled:opacity-50"
                  >
                    Create Add-On
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5 font-jakarta pb-10">
      <div className="rounded-2xl bg-white border border-slate-100 px-6 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] border-l-[3.5px] border-l-[#1865F2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[19px] font-bold text-[#0B132B]">Transactions</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track payments, invoices and refund requests.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportPayments}
          className="h-9 px-4 rounded-xl bg-[#1865F2] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <Download size={14} />
          <span>Export Transaction</span>
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Successful payments", val: formatMoneyInr(totalRevenueAmount), icon: IndianRupee, bg: "bg-[#EAF1FF] text-[#1865F2]" },
          { label: "Transactions", val: String(payments.length), icon: CheckCircle2, bg: "bg-emerald-50 text-emerald-600" },
          { label: "Processing", val: String(payments.filter((p) => p.status === "PENDING").length), icon: Clock, bg: "bg-amber-50 text-amber-600" },
          { label: "Refunded", val: String(payments.filter((p) => p.status === "REFUNDED").length), icon: CreditCard, bg: "bg-purple-50 text-purple-600" },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className="rounded-2xl bg-white border border-slate-100 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center gap-3.5"
            >
              <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${k.bg}`}>
                <Icon size={18} />
              </span>
              <div>
                <div className="text-[20px] font-extrabold text-[#0B132B] leading-tight">
                  {k.val}
                </div>
                <div className="text-[11px] font-medium text-slate-500">{k.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
        <h3 className="text-[16px] font-bold text-[#0B132B]">All transactions</h3>
        <div className="flex flex-wrap items-center gap-5 border-b border-slate-100 text-xs font-semibold">
          {[
            { id: "all", label: "All" },
            { id: "successful", label: "Successful" },
            { id: "processing", label: "Processing" },
            { id: "refunds", label: "Refunds" },
            { id: "failed", label: "Failed" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
                subTab === t.id ? "border-[#1865F2] text-[#1865F2]" : "border-transparent text-slate-500"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search records..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs outline-none focus:border-[#1865F2]"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[680px]">
            <thead className="bg-slate-50 text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-3">Transaction ID</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Payment for</th>
                <th className="py-3 px-3">Amount</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No transactions found.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-3 font-bold text-[#0B132B]">{p.invoiceNumber || p.id.slice(0, 10)}</td>
                    <td className="py-3 px-3 text-slate-700">
                      {p.plan?.name || p.addOnOption?.addOn?.name || "Customer"}
                    </td>
                    <td className="py-3 px-3 text-slate-600">{p.purpose}</td>
                    <td className="py-3 px-3 font-bold text-[#0B132B]">{formatMoneyInr(p.amount)}</td>
                    <td className="py-3 px-3 text-slate-600">{formatBillingDate(p.paidAt || p.createdAt)}</td>
                    <td className="py-3 px-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[10.5px] font-semibold">
                        • {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right text-slate-400">
                      <MoreHorizontal size={15} className="inline" />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
