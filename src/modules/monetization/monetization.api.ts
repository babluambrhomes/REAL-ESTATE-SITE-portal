import { apiClient } from "@/config/axios";

export type BillingCycle = "MONTHLY" | "YEARLY" | "ONE_TIME";
export type TargetAudience = "INDIVIDUAL" | "ORGANIZATION" | "ALL";
export type AddOnCategory = "LISTING" | "LEADS" | "TEAM" | "BOOST";
export type PaymentPurpose = "SUBSCRIPTION" | "ADD_ON";

export interface PlanLimits {
  propertyListings?: number;
  activeListings?: number;
  leadsPerProperty?: number;
  teamMembers?: number;
  [key: string]: number | boolean | string | undefined;
}

export interface SubscriptionPlanItem {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  target: TargetAudience;
  billingCycle: BillingCycle;
  price: number | string;
  currency?: string;
  limits?: PlanLimits;
  features?: string[];
  isActive?: boolean;
  sortOrder?: number;
}

export interface AddOnOptionItem {
  id: string;
  addOnId?: string;
  label?: string | null;
  price: number | string;
  currency?: string;
  quantity?: number | null;
  durationDays?: number | null;
  config?: Record<string, unknown>;
  isActive?: boolean;
  sortOrder?: number;
}

export interface AddOnItem {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  category: AddOnCategory;
  applicableTo: TargetAudience;
  billingCycle: BillingCycle;
  config?: Record<string, unknown>;
  isActive?: boolean;
  sortOrder?: number;
  options?: AddOnOptionItem[];
}

export interface PlanSubscriptionItem {
  id: string;
  planId: string;
  billingCycle: BillingCycle;
  status: string;
  currentPeriodStart: string;
  currentPeriodEnd?: string | null;
  cancelAtPeriodEnd?: boolean;
  canceledAt?: string | null;
  autoRenew?: boolean;
  plan?: SubscriptionPlanItem;
}

export interface AddOnSubscriptionItem {
  id: string;
  addOnOptionId: string;
  targetEntityId?: string | null;
  totalQuantity?: number | null;
  remainingQuantity?: number | null;
  startDate: string;
  endDate?: string | null;
  status: string;
  addOnOption?: AddOnOptionItem & { addOn?: AddOnItem };
}

export interface MonetizationPaymentItem {
  id: string;
  purpose: PaymentPurpose;
  status: string;
  subtotal?: number | string;
  taxAmount?: number | string;
  discountAmount?: number | string;
  amount: number | string;
  currency?: string;
  invoiceNumber?: string | null;
  invoiceUrl?: string | null;
  provider?: string;
  providerOrderId?: string | null;
  providerPaymentId?: string | null;
  paymentMethod?: string | null;
  paidAt?: string | null;
  createdAt?: string;
  plan?: SubscriptionPlanItem | null;
  addOnOption?: (AddOnOptionItem & { addOn?: AddOnItem }) | null;
}

export interface MonetizationResponse<T> {
  success?: boolean;
  statusCode?: number;
  message?: string;
  data?: T;
}

export interface CreateSubscriptionPlanInput {
  code: string;
  name: string;
  description?: string;
  target: TargetAudience;
  billingCycle: BillingCycle;
  price: number;
  currency?: string;
  limits?: PlanLimits;
  features?: string[];
  isActive?: boolean;
  sortOrder?: number;
}

export interface CreateAddOnInput {
  code: string;
  name: string;
  description?: string;
  category: AddOnCategory;
  applicableTo?: TargetAudience;
  billingCycle?: BillingCycle;
  config?: Record<string, unknown>;
  isActive?: boolean;
  sortOrder?: number;
}

export interface CreateAddOnOptionInput {
  label?: string;
  price: number;
  currency?: string;
  quantity?: number;
  durationDays?: number;
  isActive?: boolean;
  sortOrder?: number;
  config?: Record<string, unknown>;
}

export const monetizationApi = {
  listPublicPlans: (params?: {
    page?: number;
    limit?: number;
    target?: TargetAudience;
    billingCycle?: BillingCycle;
  }) =>
    apiClient
      .get<MonetizationResponse<SubscriptionPlanItem[] | { data?: SubscriptionPlanItem[] }>>(
        "/monetization/plans",
        { params }
      )
      .then((res) => res.data),

  getPublicPlan: (planId: string) =>
    apiClient
      .get<MonetizationResponse<SubscriptionPlanItem>>(
        `/monetization/plans/${encodeURIComponent(planId)}`
      )
      .then((res) => res.data),

  listPublicAddOns: (params?: {
    page?: number;
    limit?: number;
    category?: AddOnCategory;
    applicableTo?: TargetAudience;
  }) =>
    apiClient
      .get<MonetizationResponse<AddOnItem[] | { data?: AddOnItem[] }>>(
        "/monetization/add-ons",
        { params }
      )
      .then((res) => res.data),

  getPublicAddOn: (addOnId: string) =>
    apiClient
      .get<MonetizationResponse<AddOnItem>>(
        `/monetization/add-ons/${encodeURIComponent(addOnId)}`
      )
      .then((res) => res.data),

  listMySubscriptions: (params?: { page?: number; limit?: number; status?: string }) =>
    apiClient
      .get<MonetizationResponse<PlanSubscriptionItem[] | { data?: PlanSubscriptionItem[] }>>(
        "/monetization/subscriptions/me",
        { params }
      )
      .then((res) => res.data),

  getMySubscription: (subscriptionId: string) =>
    apiClient
      .get<MonetizationResponse<PlanSubscriptionItem>>(
        `/monetization/subscriptions/me/${encodeURIComponent(subscriptionId)}`
      )
      .then((res) => res.data),

  subscribePlan: (data: { planId: string; autoRenew?: boolean }) =>
    apiClient
      .post<MonetizationResponse<PlanSubscriptionItem>>("/monetization/subscriptions", data)
      .then((res) => res.data),

  cancelSubscription: (subscriptionId: string, data?: { cancelAtPeriodEnd?: boolean }) =>
    apiClient
      .patch<MonetizationResponse<PlanSubscriptionItem>>(
        `/monetization/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`,
        data ?? { cancelAtPeriodEnd: true }
      )
      .then((res) => res.data),

  listMyAddOnSubscriptions: (params?: { page?: number; limit?: number; status?: string }) =>
    apiClient
      .get<MonetizationResponse<AddOnSubscriptionItem[] | { data?: AddOnSubscriptionItem[] }>>(
        "/monetization/add-on-subscriptions/me",
        { params }
      )
      .then((res) => res.data),

  getMyAddOnSubscription: (addOnSubscriptionId: string) =>
    apiClient
      .get<MonetizationResponse<AddOnSubscriptionItem>>(
        `/monetization/add-on-subscriptions/me/${encodeURIComponent(addOnSubscriptionId)}`
      )
      .then((res) => res.data),

  subscribeAddOn: (data: { addOnOptionId: string; targetEntityId?: string }) =>
    apiClient
      .post<MonetizationResponse<AddOnSubscriptionItem>>(
        "/monetization/add-on-subscriptions",
        data
      )
      .then((res) => res.data),

  cancelAddOnSubscription: (addOnSubscriptionId: string) =>
    apiClient
      .patch<MonetizationResponse<AddOnSubscriptionItem>>(
        `/monetization/add-on-subscriptions/${encodeURIComponent(addOnSubscriptionId)}/cancel`,
        {}
      )
      .then((res) => res.data),

  listMyPayments: (params?: { page?: number; limit?: number; status?: string }) =>
    apiClient
      .get<MonetizationResponse<MonetizationPaymentItem[] | { data?: MonetizationPaymentItem[] }>>(
        "/monetization/payments/me",
        { params }
      )
      .then((res) => res.data),

  createPaymentOrder: (data: {
    purpose: PaymentPurpose;
    planId?: string;
    addOnOptionId?: string;
    idempotencyKey: string;
  }) =>
    apiClient
      .post<MonetizationResponse<MonetizationPaymentItem>>(
        "/monetization/payments/order",
        data
      )
      .then((res) => res.data),

  confirmPayment: (data: {
    paymentId: string;
    success: boolean;
    providerPaymentId?: string;
    providerSignature?: string;
  }) =>
    apiClient
      .post<MonetizationResponse<MonetizationPaymentItem>>(
        "/monetization/payments/confirm",
        data
      )
      .then((res) => res.data),

  adminListPlans: (params?: { page?: number; limit?: number }) =>
    apiClient
      .get<MonetizationResponse<SubscriptionPlanItem[] | { data?: SubscriptionPlanItem[] }>>(
        "/monetization/plans/admin/all",
        { params }
      )
      .then((res) => res.data),

  adminGetPlan: (planId: string) =>
    apiClient
      .get<MonetizationResponse<SubscriptionPlanItem>>(
        `/monetization/plans/admin/${encodeURIComponent(planId)}`
      )
      .then((res) => res.data),

  adminCreatePlan: (data: CreateSubscriptionPlanInput) =>
    apiClient
      .post<MonetizationResponse<SubscriptionPlanItem>>("/monetization/plans", data)
      .then((res) => res.data),

  adminUpdatePlan: (planId: string, data: Partial<CreateSubscriptionPlanInput>) =>
    apiClient
      .patch<MonetizationResponse<SubscriptionPlanItem>>(
        `/monetization/plans/${encodeURIComponent(planId)}`,
        data
      )
      .then((res) => res.data),

  adminDeletePlan: (planId: string) =>
    apiClient
      .delete<MonetizationResponse<unknown>>(
        `/monetization/plans/${encodeURIComponent(planId)}`
      )
      .then((res) => res.data),

  adminListAddOns: (params?: { page?: number; limit?: number }) =>
    apiClient
      .get<MonetizationResponse<AddOnItem[] | { data?: AddOnItem[] }>>(
        "/monetization/add-ons/admin/all",
        { params }
      )
      .then((res) => res.data),

  adminGetAddOn: (addOnId: string) =>
    apiClient
      .get<MonetizationResponse<AddOnItem>>(
        `/monetization/add-ons/admin/${encodeURIComponent(addOnId)}`
      )
      .then((res) => res.data),

  adminCreateAddOn: (data: CreateAddOnInput) =>
    apiClient
      .post<MonetizationResponse<AddOnItem>>("/monetization/add-ons", data)
      .then((res) => res.data),

  adminUpdateAddOn: (addOnId: string, data: Partial<CreateAddOnInput>) =>
    apiClient
      .patch<MonetizationResponse<AddOnItem>>(
        `/monetization/add-ons/${encodeURIComponent(addOnId)}`,
        data
      )
      .then((res) => res.data),

  adminDeleteAddOn: (addOnId: string) =>
    apiClient
      .delete<MonetizationResponse<unknown>>(
        `/monetization/add-ons/${encodeURIComponent(addOnId)}`
      )
      .then((res) => res.data),

  adminCreateAddOnOption: (addOnId: string, data: CreateAddOnOptionInput) =>
    apiClient
      .post<MonetizationResponse<AddOnOptionItem>>(
        `/monetization/add-ons/${encodeURIComponent(addOnId)}/options`,
        data
      )
      .then((res) => res.data),

  adminUpdateAddOnOption: (
    addOnId: string,
    addOnOptionId: string,
    data: Partial<CreateAddOnOptionInput>
  ) =>
    apiClient
      .patch<MonetizationResponse<AddOnOptionItem>>(
        `/monetization/add-ons/${encodeURIComponent(addOnId)}/options/${encodeURIComponent(addOnOptionId)}`,
        data
      )
      .then((res) => res.data),

  adminDeleteAddOnOption: (addOnId: string, addOnOptionId: string) =>
    apiClient
      .delete<MonetizationResponse<unknown>>(
        `/monetization/add-ons/${encodeURIComponent(addOnId)}/options/${encodeURIComponent(addOnOptionId)}`
      )
      .then((res) => res.data),
};

const FEATURE_LABELS: Record<string, string> = {
  dedicated_support: "Dedicated Customer Support",
  virtual_tour: "360° Virtual Tour Showcase",
  priority_visibility: "Priority Search Visibility",
  priority_property_visibility: "Priority Property Placement",
  verified_badge: "Verified Seller Badge",
  team_access: "Team & Role Management",
  analytics_access: "Detailed Analytics & Insights",
};

export function extractMonetizationList<T>(
  response?: MonetizationResponse<T[] | { data?: T[]; items?: T[] }> | null
): T[] {
  const payload = response?.data;
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    if (Array.isArray(payload.data)) return payload.data;
    if (Array.isArray(payload.items)) return payload.items;
  }
  return [];
}

export function formatMoneyInr(value: number | string | undefined | null): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num) || num <= 0) return "Free";
  return `₹${num.toLocaleString("en-IN")}`;
}

export function buildPlanFeatureLines(
  limits?: PlanLimits,
  features?: string[]
): string[] {
  const lines: string[] = [];

  if (typeof limits?.propertyListings === "number") {
    lines.push(
      limits.propertyListings < 0
        ? "Unlimited Property Listings"
        : `List up to ${limits.propertyListings} Properties`
    );
  }
  if (typeof limits?.activeListings === "number") {
    lines.push(
      limits.activeListings < 0
        ? "Unlimited Active Listings"
        : `${limits.activeListings} Active Listings`
    );
  }
  if (typeof limits?.leadsPerProperty === "number") {
    lines.push(
      limits.leadsPerProperty < 0
        ? "Unlimited Buyer Leads per Property"
        : `${limits.leadsPerProperty} Buyer Enquiries / Property`
    );
  }
  if (typeof limits?.teamMembers === "number" && limits.teamMembers > 1) {
    lines.push(`Up to ${limits.teamMembers} Team Members`);
  }

  for (const key of features ?? []) {
    lines.push(
      FEATURE_LABELS[key] ??
        key
          .replace(/[_-]+/g, " ")
          .replace(/\b\w/g, (ch) => ch.toUpperCase())
    );
  }

  return lines;
}

export function formatBillingDate(raw?: string | null): string {
  if (!raw) return "—";
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
