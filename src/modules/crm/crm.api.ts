import { apiClient } from "@/config/axios";
import type {
  CommonQuestionStatus,
  FollowUpStatus,
  FollowUpType,
  LeadSource,
  LeadStatus,
} from "@/types";

export interface ApiFollowUp {
  id: string;
  leadInquiryId: string;
  type: `${FollowUpType}` | string;
  status?: `${FollowUpStatus}` | string;
  followUpTime: string;
  reminderTime?: string | null;
  message?: string | null;
  createdAt?: string;
  leadInquiry?: {
    id?: string;
    name?: string;
    phone?: string;
    listing?: {
      id?: string;
      title?: string;
    } | null;
    property?: {
      id?: string;
      title?: string;
    } | null;
  } | null;
}

export interface ApiCommonQuestion {
  id: string;
  question: string;
  answer?: string | null;
  status: `${CommonQuestionStatus}` | string;
  type?: string;
  listingId?: string | null;
  propertyId?: string | null;
  listing?: {
    id?: string;
    title?: string;
    city?: string;
    listingType?: string;
  } | null;
  property?: {
    id?: string;
    title?: string;
    city?: string;
  } | null;
  buyer?: {
    id?: string;
    email?: string;
    person?: { firstName?: string; lastName?: string } | null;
  } | null;
  user?: {
    id?: string;
    email?: string;
    firstName?: string;
    lastName?: string;
  } | null;
  answeredAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiEnquiry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  message?: string;
  source?: `${LeadSource}` | string;
  type?: string;
  status: `${LeadStatus}` | "CONVERTED" | "NOT_RESPOND";
  comment?: string;
  assignedTo?: string | { id?: string; firstName?: string; lastName?: string; name?: string; email?: string } | null;
  visitDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  createdAt: string;
  followUps?: ApiFollowUp[];
  listing?: {
    id: string;
    title: string;
    city?: string;
    listingType?: string;
    minPrice?: number | string;
    featuredImage?: string | null;
  } | null;
  property?: {
    id: string;
    title: string;
    city?: string;
    propertyType?: string;
    minPrice?: number | string;
    featuredImage?: string | null;
  };
}

export interface ApiSiteVisit {
  id: string;
  visitDate: string;
  startTime: string;
  endTime?: string;
  status: `${LeadStatus}` | "REQUESTED";
  meetingPoint?: string;
  comment?: string;
  name?: string;
  phone?: string;
  email?: string;
  createdAt: string;
  listing?: {
    id: string;
    title: string;
    city?: string;
  } | null;
  property?: {
    id: string;
    title: string;
    city?: string;
  };
}

function normalizeListingOnLead<
  T extends {
    listing?: { id: string; title: string; city?: string; listingType?: string; minPrice?: number | string; featuredImage?: string | null } | null;
    property?: { id: string; title: string; city?: string; propertyType?: string; minPrice?: number | string; featuredImage?: string | null };
  },
>(item: T): T {
  if (!item || item.property || !item.listing) return item;
  return {
    ...item,
    property: {
      id: item.listing.id,
      title: item.listing.title,
      city: item.listing.city,
      propertyType: item.listing.listingType,
      minPrice: item.listing.minPrice,
      featuredImage: item.listing.featuredImage,
    },
  };
}

function normalizeQuestionItem(q: ApiCommonQuestion): ApiCommonQuestion {
  return {
    ...q,
    propertyId: q.propertyId ?? q.listingId ?? null,
    property: q.property ?? (q.listing ? { id: q.listing.id, title: q.listing.title, city: q.listing.city } : null),
  };
}

let todayFollowUpsUnsupported = false;

function filterFollowUpsForToday(list: ApiFollowUp[]): ApiFollowUp[] {
  const todayStr = new Date().toDateString();
  return list.filter((item) => {
    if (!item.followUpTime) return false;
    const d = new Date(item.followUpTime);
    return !Number.isNaN(d.getTime()) && d.toDateString() === todayStr;
  });
}

export const crmApi = {
  // Fetch seller's enquiries / leads
  getEnquiries: (params?: { page?: number; limit?: number; status?: string; search?: string }) =>
    apiClient
      .get<{ statusCode: number; success: boolean; data: { data: ApiEnquiry[]; meta: Record<string, unknown> } }>(
        "/lead-inquiries/manage",
        { params: params?.limit ? { ...params, limit: Math.min(params.limit, 50) } : params }
      )
      .then((res) => {
        const body = res.data;
        if (Array.isArray(body?.data?.data)) {
          body.data.data = body.data.data.map(normalizeListingOnLead);
        }
        return body;
      }),

  // Fetch single managed enquiry by ID
  getEnquiryById: (id: string) =>
    apiClient
      .get<{ statusCode: number; success: boolean; data: ApiEnquiry }>(
        `/lead-inquiries/manage/${encodeURIComponent(id)}`
      )
      .then((res) => {
        const body = res.data;
        if (body?.data) body.data = normalizeListingOnLead(body.data);
        return body;
      }),

  // Get lead metrics & counts
  getEnquiryStats: () =>
    apiClient
      .get<{ statusCode: number; success: boolean; data: Record<string, number> }>(
        "/lead-inquiries/manage/stats"
      )
      .then((res) => res.data),

  // Update lead status (e.g. NEW -> CONTACTED -> SITE_VISIT)
  updateEnquiryStatus: (id: string, status: string, comment?: string) =>
    apiClient
      .patch(`/lead-inquiries/manage/${id}/status`, comment ? { status, comment } : { status })
      .then((res) => res.data),

  // Add/update notes/comment for a lead
  updateEnquiryComment: (id: string, comment: string) =>
    apiClient
      .post(`/lead-inquiries/manage/${id}/comments`, { comment })
      .then((res) => res.data),

  // Delete an inquiry
  deleteEnquiry: (id: string) =>
    apiClient
      .delete(`/lead-inquiries/manage/${id}`)
      .then((res) => res.data),

  // Assign a managed lead to an organization member
  assignLead: (id: string, memberId: string) =>
    apiClient
      .patch(`/lead-inquiries/manage/${encodeURIComponent(id)}/assign`, { memberId })
      .then((res) => res.data),

  // Get seller's site visits
  getSellerSiteVisits: (params?: { page?: number; limit?: number; status?: string }) =>
    apiClient
      .get<{ statusCode: number; success: boolean; data: { data: ApiSiteVisit[]; meta: Record<string, unknown> } }>(
        "/lead-inquiries/manage",
        {
          params: {
            ...(params?.limit ? { ...params, limit: Math.min(params.limit, 50) } : params),
            type: "SITE_VISIT",
          },
        }
      )
      .then((res) => {
        const body = res.data;
        if (Array.isArray(body?.data?.data)) {
          body.data.data = body.data.data.map(normalizeListingOnLead);
        }
        return body;
      }),

  // Get site visit counts & stats
  getSellerSiteVisitStats: () =>
    apiClient
      .get<{ statusCode: number; success: boolean; data: Record<string, number> }>(
        "/lead-inquiries/manage/stats",
        { params: { type: "SITE_VISIT" } }
      )
      .then((res) => res.data),

  // Confirm / Complete / Cancel site visit
  updateSiteVisitStatus: (id: string, status: string) =>
    apiClient
      .patch(`/lead-inquiries/manage/${id}/status`, { status })
      .then((res) => res.data),

  // Reschedule site visit
  rescheduleSiteVisit: (
    id: string,
    data: { visitDate: string; startTime: string; endTime?: string; comment?: string }
  ) =>
    apiClient
      .patch(`/lead-inquiries/manage/${id}/reschedule`, data)
      .then((res) => res.data),

  // Cancel a managed lead / site visit
  cancelManagedLead: (id: string, reason = "Cancelled by seller.") =>
    apiClient
      .patch(`/lead-inquiries/manage/${encodeURIComponent(id)}/cancel`, { reason })
      .then((res) => res.data),

  // Follow-ups
  getFollowUps: (params?: { leadInquiryId?: string; limit?: number }) =>
    apiClient
      .get("/follow-ups", {
        params: params?.limit ? { ...params, limit: Math.min(params.limit, 50) } : params,
      })
      .then((res) => res.data),

  getTodayFollowUps: async () => {
    if (!todayFollowUpsUnsupported) {
      try {
        return await apiClient.get("/follow-ups/today").then((res) => res.data);
      } catch (err: unknown) {
        const status = (err as { response?: { status?: number } })?.response?.status;
        if (status !== 404) throw err;
        todayFollowUpsUnsupported = true;
      }
    }
    const allRes = await apiClient
      .get("/follow-ups", { params: { limit: 50 } })
      .then((res) => res.data);
    const raw = allRes?.data;
    const list: ApiFollowUp[] = Array.isArray(raw)
      ? raw
      : Array.isArray(raw?.data)
        ? raw.data
        : [];
    return {
      success: true,
      data: filterFollowUpsForToday(list),
    };
  },

  createFollowUp: (data: {
    leadInquiryId: string;
    type: string;
    followUpTime: string;
    reminderTime?: string;
    message?: string;
  }) =>
    apiClient
      .post("/follow-ups", {
        ...data,
        reminderTime: data.reminderTime || data.followUpTime,
      })
      .then((res) => res.data),

  getFollowUp: (followUpId: string) =>
    apiClient.get(`/follow-ups/${encodeURIComponent(followUpId)}`).then((res) => res.data),

  updateFollowUp: (
    followUpId: string,
    data: { followUpTime?: string; reminderTime?: string; message?: string }
  ) =>
    apiClient
      .patch(`/follow-ups/${encodeURIComponent(followUpId)}`, data)
      .then((res) => res.data),

  completeFollowUp: (followUpId: string, outcome = "Completed") =>
    apiClient
      .patch(`/follow-ups/${encodeURIComponent(followUpId)}/complete`, { outcome })
      .then((res) => res.data),

  cancelFollowUp: (followUpId: string, outcome = "Cancelled") =>
    apiClient
      .patch(`/follow-ups/${encodeURIComponent(followUpId)}/cancel`, { outcome })
      .then((res) => res.data),

  deleteFollowUp: (followUpId: string) =>
    apiClient
      .delete(`/follow-ups/${encodeURIComponent(followUpId)}`)
      .then((res) => res.data),

  // Seller Buyer Questions (common-questions)
  listSellerQuestions: (params?: { status?: string; search?: string; page?: number; limit?: number }) =>
    apiClient.get("/common-questions/seller", { params }).then((res) => {
      const body = res.data;
      if (Array.isArray(body?.data)) {
        body.data = body.data.map(normalizeQuestionItem);
      } else if (Array.isArray(body?.data?.data)) {
        body.data.data = body.data.data.map(normalizeQuestionItem);
      }
      return body;
    }),

  getSellerQuestionStats: () =>
    apiClient.get("/common-questions/seller/stats").then((res) => res.data),

  getSellerQuestion: (questionId: string) =>
    apiClient.get(`/common-questions/seller/${questionId}`).then((res) => {
      const body = res.data;
      if (body?.data) body.data = normalizeQuestionItem(body.data);
      return body;
    }),

  answerSellerQuestion: (questionId: string, answer: string) =>
    apiClient
      .patch(`/common-questions/seller/${questionId}/answer`, { answer })
      .then((res) => res.data),

  updateSellerQuestionStatus: (questionId: string, status: "PENDING" | "ANSWERED" | "CLOSED") =>
    apiClient
      .patch(`/common-questions/seller/${questionId}/status`, { status })
      .then((res) => res.data),

  deleteSellerQuestion: (questionId: string) =>
    apiClient.delete(`/common-questions/seller/${questionId}`).then((res) => res.data),
};
