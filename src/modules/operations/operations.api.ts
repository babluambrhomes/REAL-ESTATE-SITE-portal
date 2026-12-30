import { apiClient } from "@/config/axios";

export interface OperationsApiResponse<T = unknown> {
  statusCode: number;
  success: boolean;
  message?: string;
  data: T;
}

export interface PlatformDashboardSummary {
  workspace: { id: string; type: string; name: string };
  account: { status: string; emailVerified: boolean; phoneVerified: boolean };
  metrics: {
    organizations: { total: number; active: number };
    sellers: { individual: number };
    listings?: { total: number; published: number };
    properties?: { total: number; published: number };
    users: { total: number };
    team: { activeMembers: number; pendingInvitations: number };
  };
  verification: {
    pendingOrganizations: number;
    pendingIndividuals: number;
  };
}

export interface PlatformUserRecord {
  id: string;
  email?: string | null;
  phone?: string | null;
  status?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  createdAt?: string;
  lastLoginAt?: string | null;
  person?: {
    firstName?: string | null;
    lastName?: string | null;
    city?: string | null;
    state?: string | null;
    avatarUrl?: string | null;
  } | null;
  sellerProfile?: {
    id?: string;
    name?: string;
    sellerType?: string;
    verificationStatus?: string;
    slug?: string;
  } | null;
  memberships?: Array<{
    id?: string;
    scope?: string;
    status?: string;
    organization?: {
      id?: string;
      name?: string;
      verificationStatus?: string;
    } | null;
  }>;
}

export interface PlatformAdminProperty {
  id: string;
  listingCode?: string;
  propertyCode?: string;
  title: string;
  slug?: string;
  transactionType?: string;
  listingType?: string;
  propertyType?: string;
  propertyStatus?: string;
  listingStatus?: string;
  verificationStatus?: string;
  city?: string | null;
  state?: string | null;
  addressLine?: string | null;
  featuredImage?: string | null;
  minPrice?: number | string | null;
  viewsCount?: number;
  likesCount?: number;
  createdAt?: string;
  user?: {
    id?: string;
    email?: string;
    person?: { firstName?: string | null; lastName?: string | null } | null;
  } | null;
  organization?: {
    id?: string;
    name?: string;
  } | null;
  configurations?: Array<{
    id?: string;
    variantName?: string;
    transactionTypes?: string[];
    apartmentDetails?: { bedrooms?: number };
    villaDetails?: { bedrooms?: number };
    houseDetails?: { bedrooms?: number };
    saleDetails?: { price?: string | number };
    rentDetails?: { monthlyRent?: string | number };
    leaseDetails?: { leaseAmount?: string | number };
  }>;
  variants?: Array<{
    id?: string;
    variantName?: string;
    bedrooms?: number;
    price?: string | number;
    images?: Array<{ url?: string; isFeatured?: boolean }>;
  }>;
}

export interface PlatformMemberItem {
  id: string;
  userId?: string;
  status: string;
  permissions?: string[];
  createdAt?: string;
  user?: {
    id?: string;
    email?: string | null;
    phone?: string | null;
    person?: { firstName?: string | null; lastName?: string | null } | null;
  } | null;
  role?: {
    id?: string;
    name?: string;
  } | null;
}

export interface PlatformInvitationItem {
  id: string;
  email: string;
  phone?: string | null;
  status: string;
  permissions?: string[];
  expiresAt?: string;
  createdAt?: string;
}

export interface PlatformBlogPostItem {
  id: string;
  title: string;
  slug?: string;
  content?: string;
  status?: string;
  metaKeywords?: string | null;
  viewsCount?: number;
  createdAt?: string;
  updatedAt?: string;
  author?: {
    person?: { firstName?: string | null; lastName?: string | null } | null;
    email?: string | null;
  } | null;
}

export interface PlatformSupportTicketItem {
  id: string;
  subject?: string;
  category?: string;
  status?: string;
  priority?: string;
  createdAt?: string;
  updatedAt?: string;
  user?: {
    email?: string | null;
    person?: { firstName?: string | null; lastName?: string | null } | null;
  } | null;
}

export const PLATFORM_PERMISSION_KEYS = [
  { key: "dashboard:read", label: "View Dashboard", group: "Dashboard" },
  { key: "dashboard:analytics", label: "View Dashboard Analytics", group: "Dashboard" },
  { key: "user:read", label: "View Users", group: "Users" },
  { key: "user:update", label: "Edit Users", group: "Users" },
  { key: "user:suspend", label: "Suspend Users", group: "Users" },
  { key: "seller:read", label: "View Sellers", group: "Sellers" },
  { key: "seller:verify", label: "Verify Sellers", group: "Sellers" },
  { key: "organization:read", label: "View Organizations", group: "Organisations" },
  { key: "organization:verify", label: "Verify Organizations", group: "Organisations" },
  { key: "listing:read", label: "View All Listings", group: "Listings" },
  { key: "listing:verify", label: "Verify Listings", group: "Listings" },
  { key: "listing:reject", label: "Reject Listings", group: "Listings" },
  { key: "listing:publish", label: "Publish Listings", group: "Listings" },
  { key: "listing:unpublish", label: "Unpublish Listings", group: "Listings" },
  { key: "blogPost:read", label: "View Platform Blogs", group: "Content" },
  { key: "blogPost:manage", label: "Manage Platform Blogs", group: "Content" },
  { key: "supportTicket:read", label: "View Support Tickets", group: "Support" },
  { key: "supportTicket:manage", label: "Manage Support Tickets", group: "Support" },
  { key: "member:read", label: "View Admin Members", group: "Team" },
] as const;

export function extractOperationsList<T>(res: unknown): T[] {
  const payload = (res as { data?: T[] | { data?: T[]; items?: T[]; users?: T[]; properties?: T[] } })?.data;
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    if (Array.isArray(payload.data)) return payload.data;
    if (Array.isArray(payload.items)) return payload.items;
    if (Array.isArray(payload.users)) return payload.users;
    if (Array.isArray(payload.properties)) return payload.properties;
  }
  return [];
}

export function formatShortDate(raw?: string | null): string {
  if (!raw) return "—";
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export const operationsApi = {
  getPlatformDashboard: () =>
    apiClient
      .get<OperationsApiResponse<PlatformDashboardSummary>>("/platform/dashboard/summary")
      .then((res) => res.data),

  listUsers: (params?: { page?: number; limit?: number }) =>
    apiClient
      .get<OperationsApiResponse<PlatformUserRecord[] | { data?: PlatformUserRecord[] }>>("/users", {
        params,
      })
      .then((res) => res.data),

  getUserById: (id: string) =>
    apiClient
      .get<OperationsApiResponse<PlatformUserRecord>>(`/users/${encodeURIComponent(id)}`)
      .then((res) => res.data),

  listPropertiesAdmin: (params?: {
    page?: number;
    limit?: number;
    listingStatus?: string;
    verificationStatus?: string;
  }) =>
    apiClient
      .get<OperationsApiResponse<PlatformAdminProperty[] | { data?: PlatformAdminProperty[] }>>(
        "/listings/admin",
        { params }
      )
      .then((res) => res.data),

  verifyProperty: (propertyId: string, verificationStatus: "VERIFIED" | "REJECTED" | "PENDING") =>
    apiClient
      .patch<OperationsApiResponse<PlatformAdminProperty>>(
        `/listings/${encodeURIComponent(propertyId)}/verify`,
        { verificationStatus }
      )
      .then((res) => res.data),

  setPropertyListingStatus: (
    propertyId: string,
    listingStatus: "DRAFT" | "PUBLISHED" | "PAUSED" | "EXPIRED" | "REJECTED" | "DELETED"
  ) =>
    apiClient
      .patch<OperationsApiResponse<PlatformAdminProperty>>(
        `/listings/${encodeURIComponent(propertyId)}/listing-status`,
        { listingStatus }
      )
      .then((res) => res.data),

  listPlatformMembers: (params?: { page?: number; limit?: number; status?: string }) =>
    apiClient
      .get<OperationsApiResponse<PlatformMemberItem[] | { data?: PlatformMemberItem[] }>>(
        "/platform/members",
        { params }
      )
      .then((res) => res.data),

  listPlatformInvitations: () =>
    apiClient
      .get<OperationsApiResponse<PlatformInvitationItem[] | { data?: PlatformInvitationItem[] }>>(
        "/platform/invitations"
      )
      .then((res) => res.data),

  invitePlatformEmployee: (data: {
    email: string;
    phone?: string;
    permissions: string[];
    expiresInHours?: number;
  }) =>
    apiClient
      .post<OperationsApiResponse<PlatformInvitationItem>>("/platform/invitations", data)
      .then((res) => res.data),

  cancelPlatformInvitation: (invitationId: string) =>
    apiClient
      .delete<OperationsApiResponse<unknown>>(
        `/platform/invitations/${encodeURIComponent(invitationId)}`
      )
      .then((res) => res.data),

  updateEmployeePermissions: (memberId: string, permissions: string[]) =>
    apiClient
      .patch<OperationsApiResponse<PlatformMemberItem>>(
        `/platform/members/${encodeURIComponent(memberId)}/permissions`,
        { permissions }
      )
      .then((res) => res.data),

  updatePlatformMemberStatus: (memberId: string, status: "ACTIVE" | "SUSPENDED") =>
    apiClient
      .patch<OperationsApiResponse<PlatformMemberItem>>(
        `/platform/members/${encodeURIComponent(memberId)}/status`,
        { status }
      )
      .then((res) => res.data),

  removePlatformMember: (memberId: string) =>
    apiClient
      .delete<OperationsApiResponse<unknown>>(`/platform/members/${encodeURIComponent(memberId)}`)
      .then((res) => res.data),

  listPlatformBlogs: (params?: { page?: number; limit?: number; status?: string }) =>
    apiClient
      .get<OperationsApiResponse<PlatformBlogPostItem[] | { data?: PlatformBlogPostItem[] }>>(
        "/platform/blog-posts",
        { params }
      )
      .then((res) => res.data),

  createPlatformBlog: (data: {
    title: string;
    content: string;
    metaKeywords?: string;
    status?: "DRAFT" | "PUBLISHED";
  }) =>
    apiClient
      .post<OperationsApiResponse<PlatformBlogPostItem>>("/platform/blog-posts", data)
      .then((res) => res.data),

  changePlatformBlogStatus: (blogId: string, status: "DRAFT" | "PUBLISHED") =>
    apiClient
      .patch<OperationsApiResponse<PlatformBlogPostItem>>(
        `/platform/blog-posts/${encodeURIComponent(blogId)}/status`,
        { status }
      )
      .then((res) => res.data),

  deletePlatformBlog: (blogId: string) =>
    apiClient
      .delete<OperationsApiResponse<unknown>>(`/platform/blog-posts/${encodeURIComponent(blogId)}`)
      .then((res) => res.data),

  listPlatformTickets: (params?: { page?: number; limit?: number; status?: string }) =>
    apiClient
      .get<OperationsApiResponse<PlatformSupportTicketItem[] | { data?: PlatformSupportTicketItem[] }>>(
        "/platform/support/tickets",
        { params }
      )
      .then((res) => res.data),

  getPlatformTicketStats: () =>
    apiClient
      .get<OperationsApiResponse<Record<string, number>>>("/platform/support/tickets/stats")
      .then((res) => res.data),
};
