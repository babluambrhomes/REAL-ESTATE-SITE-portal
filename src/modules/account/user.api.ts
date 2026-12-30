import { apiClient } from "@/config/axios";
import type { User } from "@/types";

export interface UserProfileResponse {
  statusCode: number;
  data: User;
  message: string;
}

export interface UpdateUserProfileInput {
  firstName?: string;
  lastName?: string;
  gender?: "MALE" | "FEMALE" | "OTHER";
  dateOfBirth?: string;
  addressLine?: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
}

export function extractUserFromProfileResponse(res: unknown): User | null {
  const payload = res as { data?: User | { user?: User } } | null | undefined;
  const data = payload?.data;
  if (!data || typeof data !== "object") return null;
  if ("user" in data && data.user && typeof data.user === "object") {
    return data.user;
  }
  return data as User;
}

export const userApi = {
  getProfile: () =>
    apiClient
      .get<UserProfileResponse>("/users/profile")
      .then((res) => res.data),

  updateProfile: (data: UpdateUserProfileInput) =>
    apiClient
      .put<UserProfileResponse>("/users/profile", data)
      .then((res) => res.data),

  updateAvatar: (formData: FormData) =>
    apiClient
      .put<UserProfileResponse>("/users/profile/avatar", formData)
      .then((res) => res.data),
};

export type SupportTicketStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "WAITING_ON_CUSTOMER"
  | "RESOLVED"
  | "CLOSED"
  | "REOPENED";

export interface SellerSupportTicket {
  id: string;
  ticketNo?: string;
  subject: string;
  message: string;
  category?: string | null;
  priority?: string | null;
  status: SupportTicketStatus;
  backendReply?: string | null;
  rating?: number | null;
  feedbackComment?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateSupportTicketInput {
  subject: string;
  message: string;
  category?: string;
  priority?: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  channel?: "WEB" | "EMAIL" | "PHONE" | "WHATSAPP" | "CHAT";
  organizationId?: string;
}

export interface PendingWorkspaceInvitation {
  id: string;
  email: string;
  expiresAt?: string;
  createdAt?: string;
  role?: { id?: string; roleName?: string; name?: string };
  organization?: { id?: string; name?: string; logoUrl?: string | null };
  invitedByUser?: { person?: { firstName?: string; lastName?: string } };
}

export const supportApi = {
  listMyTickets: (params?: { page?: number; limit?: number; status?: string }) =>
    apiClient
      .get<{
        statusCode?: number;
        success?: boolean;
        data?: SellerSupportTicket[] | { data?: SellerSupportTicket[] };
      }>("/support/tickets/me", { params })
      .then((res) => res.data),

  getMyTicket: (ticketId: string) =>
    apiClient
      .get<{ statusCode?: number; success?: boolean; data?: SellerSupportTicket }>(
        `/support/tickets/me/${encodeURIComponent(ticketId)}`
      )
      .then((res) => res.data),

  createTicket: (data: CreateSupportTicketInput) =>
    apiClient
      .post<{ statusCode?: number; success?: boolean; message?: string; data?: SellerSupportTicket }>(
        "/support/tickets",
        data
      )
      .then((res) => res.data),

  submitFeedback: (
    ticketId: string,
    data: { rating: number; feedbackComment?: string }
  ) =>
    apiClient
      .patch<{ statusCode?: number; success?: boolean; message?: string; data?: SellerSupportTicket }>(
        `/support/tickets/me/${encodeURIComponent(ticketId)}/feedback`,
        data
      )
      .then((res) => res.data),
};

export const userInvitationsApi = {
  listMyOrganizationInvitations: () =>
    apiClient
      .get<{ statusCode?: number; success?: boolean; data?: PendingWorkspaceInvitation[] }>(
        "/organizations/invitations/mine"
      )
      .then((res) => res.data),

  acceptOrganizationInvitation: (token: string) =>
    apiClient
      .post<{ statusCode?: number; success?: boolean; message?: string; data?: unknown }>(
        "/organizations/invitations/accept",
        { token }
      )
      .then((res) => res.data),

  listMyPlatformInvitations: () =>
    apiClient
      .get<{ statusCode?: number; success?: boolean; data?: PendingWorkspaceInvitation[] }>(
        "/platform/invitations/mine"
      )
      .then((res) => res.data),

  acceptPlatformInvitation: (token: string) =>
    apiClient
      .post<{ statusCode?: number; success?: boolean; message?: string; data?: unknown }>(
        "/platform/invitations/accept",
        { token }
      )
      .then((res) => res.data),
};
