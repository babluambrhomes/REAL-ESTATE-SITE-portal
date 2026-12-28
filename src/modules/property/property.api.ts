import { apiClient } from "@/config/axios";
import type { CreatePropertyInput, CreatePropertyVariantInput, PortalPropertyRecord } from "@/types";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface SubmitEnquiryInput {
  name: string;
  email: string;
  phone: string;
  source?: string;
  message?: string;
  propertyId?: string;
}

export interface BookSiteVisitInput {
  visitDate: string;
  startTime: string;
  endTime?: string;
  name: string;
  email?: string;
  phone: string;
  source?: string;
  userAddress?: string;
  message?: string;
  propertyId?: string;
}

export interface PropertyFaq {
  id: string;
  propertyId: string;
  question: string;
  answer: string;
  displayOrder: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface UpsertPropertyFaqInput {
  propertyId: string;
  question: string;
  answer: string;
  displayOrder?: number;
  isActive?: boolean;
}

export interface PropertyMutationResponse<T = PortalPropertyRecord> {
  success?: boolean;
  message?: string;
  data?: T;
}

export interface ListingFormField {
  key: string;
  label: string;
  type: string;
  required?: boolean;
  options?: string[];
  placeholder?: string;
  [extra: string]: unknown;
}

export interface ListingFormOptions {
  listingType: string[];
  transactionType: string[];
  listedBy?: string[];
  ownershipType?: string[];
  furnishingStatus?: string[];
  constructionStatus?: string[];
  areaUnit?: string[];
  [extra: string]: string[] | undefined;
}

export interface ListingFormSchema {
  listingType: string;
  transactionType: string;
  detailKey?: string;
  transactionKey?: string;
  fields: ListingFormField[];
  options: ListingFormOptions;
}

export const propertyApi = {
  isUUID: (str?: string) => !!str && UUID_RE.test(str),

  getMyProperties: (params?: Record<string, unknown>) =>
    apiClient
      .get<PropertyMutationResponse<PortalPropertyRecord[] | { data?: PortalPropertyRecord[] }>>(
        "/properties/my",
        { params }
      )
      .then((res) => res.data),

  getMyProperty: (id: string) =>
    apiClient
      .get<PropertyMutationResponse<PortalPropertyRecord>>(`/properties/my/${id}`)
      .then((res) => res.data),

  getListingFormSchema: (params?: { listingType?: string; transactionType?: string }) =>
    apiClient
      .get<PropertyMutationResponse<ListingFormSchema>>("/listings/form", { params })
      .then((res) => res.data),

  createProperty: (data: CreatePropertyInput) =>
    apiClient
      .post<PropertyMutationResponse<PortalPropertyRecord>>("/properties", data)
      .then((res) => res.data),

  updateProperty: (id: string, data: Partial<CreatePropertyInput>) =>
    apiClient
      .patch<PropertyMutationResponse<PortalPropertyRecord>>(`/properties/${id}`, data)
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

  replacePropertyImages: (
    propertyId: string,
    images: Array<{ url: string; isFeatured?: boolean }>
  ) =>
    apiClient
      .put<PropertyMutationResponse<unknown>>(`/properties/${propertyId}/images`, { images })
      .then((res) => res.data),

  removePropertyImage: (propertyId: string, url: string) =>
    apiClient
      .delete<PropertyMutationResponse<unknown>>(`/properties/${propertyId}/images`, {
        data: { url },
      })
      .then((res) => res.data),

  addVariant: (propertyId: string, data: Record<string, unknown>) =>
    apiClient
      .post<PropertyMutationResponse<unknown>>(`/properties/${propertyId}/variants`, data)
      .then((res) => res.data),

  updateVariant: (
    propertyId: string,
    variantId: string,
    data: Partial<CreatePropertyVariantInput> | Record<string, unknown>
  ) =>
    apiClient
      .patch<PropertyMutationResponse<unknown>>(
        `/properties/${propertyId}/variants/${variantId}`,
        data
      )
      .then((res) => res.data),

  deleteVariant: (propertyId: string, variantId: string) =>
    apiClient
      .delete<PropertyMutationResponse<unknown>>(
        `/properties/${propertyId}/variants/${variantId}`
      )
      .then((res) => res.data),

  uploadVariantImages: (propertyId: string, variantId: string, formData: FormData) =>
    apiClient
      .post<PropertyMutationResponse<unknown>>(
        `/properties/${propertyId}/variants/${variantId}/images`,
        formData
      )
      .then((res) => res.data),

  getBrochure: (propertyId: string, variantId: string) =>
    apiClient
      .get<Blob>(`/properties/${propertyId}/variants/${variantId}/brochure`, {
        responseType: "blob",
      })
      .then((res) => res.data),

  verifyProperty: (
    propertyId: string,
    data: { verificationStatus: string; notes?: string }
  ) =>
    apiClient
      .patch<PropertyMutationResponse<PortalPropertyRecord>>(
        `/properties/${propertyId}/verify`,
        data
      )
      .then((res) => res.data),

  setListingStatus: (
    propertyId: string,
    data: { listingStatus: string }
  ) =>
    apiClient
      .patch<PropertyMutationResponse<PortalPropertyRecord>>(
        `/properties/${propertyId}/listing-status`,
        data
      )
      .then((res) => res.data),

  uploadPdf: (file: File, folder = "brochures") => {
    const formData = new FormData();
    formData.append("files", file);
    formData.append("folder", folder);
    formData.append("visibility", "PUBLIC");
    return apiClient
      .post<PropertyMutationResponse<unknown>>("/uploads/pdf", formData)
      .then((res) => res.data);
  },

  presignVideo: (data: {
    name: string;
    size: number;
    length: number;
    propertyId?: string;
    variantId?: string;
    sellerId?: string;
    organizationId?: string;
  }) =>
    apiClient
      .post<
        PropertyMutationResponse<{
          uploadUrl?: string;
          presignedUrl?: string;
          url?: string;
          videoId?: string;
        }>
      >("/videos/presign", data)
      .then((res) => res.data),

  submitEnquiry: (data: SubmitEnquiryInput) =>
    apiClient.post("/lead-inquiries/general", data).then((res) => res.data),

  bookSiteVisit: (data: BookSiteVisitInput) =>
    apiClient.post("/lead-inquiries/site-visit", data).then((res) => res.data),

  // Property FAQs
  listPropertyFaqs: (propertyId: string) =>
    apiClient
      .get("/property-faqs", { params: { propertyId } })
      .then((res) => res.data),

  getPropertyFaq: (faqId: string) =>
    apiClient.get(`/property-faqs/${faqId}`).then((res) => res.data),

  createPropertyFaq: (data: UpsertPropertyFaqInput) =>
    apiClient.post("/property-faqs", data).then((res) => res.data),

  updatePropertyFaq: (
    faqId: string,
    data: Partial<Omit<UpsertPropertyFaqInput, "propertyId">>
  ) => apiClient.patch(`/property-faqs/${faqId}`, data).then((res) => res.data),

  deletePropertyFaq: (faqId: string) =>
    apiClient.delete(`/property-faqs/${faqId}`).then((res) => res.data),

  reorderPropertyFaqs: (
    propertyId: string,
    faqs: Array<{ id: string; displayOrder: number }>
  ) =>
    apiClient
      .patch("/property-faqs/reorder", { propertyId, faqs })
      .then((res) => res.data),
};
