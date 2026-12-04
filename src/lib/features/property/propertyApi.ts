import { apiClient } from "@/lib/axios";
import type { CreatePropertyInput, PortalPropertyRecord } from "@/types";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface SubmitEnquiryInput {
  name: string;
  email: string;
  phone: string;
  message?: string;
  propertyId?: string;
}

export interface BookSiteVisitInput {
  visitDate: string;
  startTime: string;
  name: string;
  phone: string;
  message?: string;
  propertyId?: string;
}

export interface PropertyMutationResponse<T = PortalPropertyRecord> {
  success?: boolean;
  message?: string;
  data?: T;
}

export const propertyApi = {
  isUUID: (str?: string) => !!str && UUID_RE.test(str),

  getMyProperties: (params?: Record<string, unknown>) =>
    apiClient
      .get<PropertyMutationResponse<PortalPropertyRecord[] | { data?: PortalPropertyRecord[] }>>(
        "/properties/me",
        { params }
      )
      .then((res) => res.data),

  getMyProperty: (id: string) =>
    apiClient
      .get<PropertyMutationResponse<PortalPropertyRecord>>(`/properties/me/${id}`)
      .then((res) => res.data),

  createProperty: (data: CreatePropertyInput) =>
    apiClient
      .post<PropertyMutationResponse<PortalPropertyRecord>>("/properties", data)
      .then((res) => res.data),

  updateProperty: (id: string, data: Partial<CreatePropertyInput>) =>
    apiClient
      .put<PropertyMutationResponse<PortalPropertyRecord>>(`/properties/${id}`, data)
      .then((res) => res.data),

  updatePropertyStatus: (id: string, propertyStatus: string) =>
    apiClient
      .patch<PropertyMutationResponse<PortalPropertyRecord>>(`/properties/${id}/status`, {
        propertyStatus,
      })
      .then((res) => res.data),

  deleteProperty: (id: string) =>
    apiClient
      .delete<PropertyMutationResponse<unknown>>(`/properties/${id}`)
      .then((res) => res.data),

  uploadPropertyImages: (propertyId: string, formData: FormData) =>
    apiClient
      .post<PropertyMutationResponse<unknown>>(`/properties/${propertyId}/images`, formData)
      .then((res) => res.data),

  submitEnquiry: (data: SubmitEnquiryInput) =>
    apiClient.post("/enquiries", data).then((res) => res.data),

  bookSiteVisit: (data: BookSiteVisitInput) =>
    apiClient.post("/site-visits", data).then((res) => res.data),
};
