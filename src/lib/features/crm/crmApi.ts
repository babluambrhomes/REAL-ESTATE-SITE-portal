import { apiClient } from "@/lib/axios";

export interface ApiEnquiry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  message?: string;
  status: "NEW" | "CONTACTED" | "SITE_VISIT" | "CONVERTED" | "NOT_RESPOND" | "CANCELLED";
  comment?: string;
  createdAt: string;
  property?: {
    id: string;
    title: string;
    city?: string;
    propertyType?: string;
    minPrice?: number | string;
  };
}

export interface ApiSiteVisit {
  id: string;
  visitDate: string;
  startTime: string;
  endTime?: string;
  status: "REQUESTED" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "RESCHEDULED";
  meetingPoint?: string;
  comment?: string;
  name?: string;
  phone?: string;
  email?: string;
  createdAt: string;
  property?: {
    id: string;
    title: string;
    city?: string;
  };
}

export const crmApi = {
  // Fetch seller's enquiries / leads
  getEnquiries: (params?: { page?: number; limit?: number; status?: string; search?: string }) =>
    apiClient
      .get<{ statusCode: number; success: boolean; data: { data: ApiEnquiry[]; meta: Record<string, unknown> } }>(
        "/lead-inquiries/manage",
        { params: params?.limit ? { ...params, limit: Math.min(params.limit, 50) } : params }
      )
      .then((res) => res.data),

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
      .then((res) => res.data),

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

  // Follow-ups
  getFollowUps: (params?: { leadInquiryId?: string; limit?: number }) =>
    apiClient
      .get("/follow-ups", {
        params: params?.limit ? { ...params, limit: Math.min(params.limit, 50) } : params,
      })
      .then((res) => res.data),

  createFollowUp: (data: {
    leadInquiryId: string;
    type: string;
    followUpTime: string;
    reminderTime?: string;
    message?: string;
  }) =>
    apiClient.post("/follow-ups", data).then((res) => res.data),
};
