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
  listingId?: string;
  propertyId?: string;
  question: string;
  answer: string;
  displayOrder: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface UpsertPropertyFaqInput {
  listingId?: string;
  propertyId?: string;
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
  class?: string;
  [extra: string]: unknown;
}

export interface ListingFormOptions {
  listingType: string[];
  transactionType: string[];
  listingStatus?: string[];
  constructionStatus?: string[];
  furnishingStatus?: string[];
  ownershipType?: string[];
  listedBy?: string[];
  facingDirection?: string[];
  parkingType?: string[];
  areaUnit?: string[];
  genderPreference?: string[];
  [extra: string]: string[] | undefined;
}

export interface ListingFormSchema {
  listingType: string;
  transactionType: string;
  detailKey?: string;
  transactionKey?: string;
  requestedListingType?: string;
  aliasApplied?: string | null;
  fields: ListingFormField[];
  options: ListingFormOptions;
}

export interface LocationSuggestionItem {
  id: string;
  provider?: string;
  providerPlaceId?: string;
  formattedAddress: string;
  addressLine?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  pincode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export const locationApi = {
  autocomplete: (q: string) =>
    apiClient
      .get<PropertyMutationResponse<{ items?: LocationSuggestionItem[] }>>(
        "/locations/autocomplete",
        { params: { q } }
      )
      .then((res) => res.data),

  suggestions: () =>
    apiClient
      .get<PropertyMutationResponse<{ items?: LocationSuggestionItem[] }>>(
        "/locations/suggestions"
      )
      .then((res) => res.data),
};

export const propertyApi = {
  isUUID: (str?: string) => !!str && UUID_RE.test(str),

  getMyProperties: (params?: Record<string, unknown>) =>
    apiClient
      .get<PropertyMutationResponse<PortalPropertyRecord[] | { data?: PortalPropertyRecord[] }>>(
        "/listings/my",
        { params }
      )
      .then((res) => res.data),

  getMyProperty: (id: string) =>
    apiClient
      .get<PropertyMutationResponse<PortalPropertyRecord>>(`/listings/my/${id}`)
      .then((res) => res.data),

  getListingFormSchema: (params?: { listingType?: string; transactionType?: string }) =>
    apiClient
      .get<PropertyMutationResponse<ListingFormSchema>>("/listings/form", { params })
      .then((res) => res.data),

  createProperty: (data: CreatePropertyInput) =>
    apiClient
      .post<PropertyMutationResponse<PortalPropertyRecord>>("/listings", data)
      .then((res) => res.data),

  updateProperty: (id: string, data: Partial<CreatePropertyInput>) =>
    apiClient
      .patch<PropertyMutationResponse<PortalPropertyRecord>>(`/listings/${id}`, data)
      .then((res) => res.data),

  updatePropertyStatus: (id: string, status: string) => {
    const upper = status.trim().toUpperCase();
    const listingStatus =
      upper === "DRAFT" || upper === "PUBLISHED" || upper === "PAUSED"
        ? upper
        : upper === "AVAILABLE" || upper === "ACTIVE"
          ? "PUBLISHED"
          : "PAUSED";
    return apiClient
      .patch<PropertyMutationResponse<PortalPropertyRecord>>(`/listings/${id}/status`, {
        listingStatus,
      })
      .then((res) => res.data);
  },

  deleteProperty: (id: string) =>
    apiClient
      .delete<PropertyMutationResponse<unknown>>(`/listings/${id}`)
      .then((res) => res.data),

  uploadPropertyImages: (propertyId: string, formData: FormData) =>
    apiClient
      .post<PropertyMutationResponse<unknown>>(`/listings/${propertyId}/images`, formData)
      .then((res) => res.data),

  replacePropertyImages: (
    propertyId: string,
    images: Array<{ url: string; isFeatured?: boolean }>
  ) =>
    apiClient
      .put<PropertyMutationResponse<unknown>>(`/listings/${propertyId}/images`, { images })
      .then((res) => res.data),

  removePropertyImage: (propertyId: string, url: string) =>
    apiClient
      .delete<PropertyMutationResponse<unknown>>(`/listings/${propertyId}/images`, {
        data: { url },
      })
      .then((res) => res.data),

  addVariant: (propertyId: string, data: Record<string, unknown>) =>
    apiClient
      .post<PropertyMutationResponse<unknown>>(`/listings/${propertyId}/configurations`, data)
      .then((res) => res.data),

  updateVariant: (
    propertyId: string,
    variantId: string,
    data: Partial<CreatePropertyVariantInput> | Record<string, unknown>
  ) =>
    apiClient
      .patch<PropertyMutationResponse<unknown>>(
        `/listings/${propertyId}/configurations/${variantId}`,
        data
      )
      .then((res) => res.data),

  deleteVariant: (propertyId: string, variantId: string) =>
    apiClient
      .delete<PropertyMutationResponse<unknown>>(
        `/listings/${propertyId}/configurations/${variantId}`
      )
      .then((res) => res.data),

  uploadVariantImages: (propertyId: string, formData: FormData) =>
    apiClient
      .post<PropertyMutationResponse<unknown>>(`/listings/${propertyId}/images`, formData)
      .then((res) => res.data),

  getBrochure: (propertyId: string) =>
    apiClient
      .get<Blob>(`/listings/${propertyId}/brochure`, {
        responseType: "blob",
      })
      .then((res) => res.data),

  verifyProperty: (
    propertyId: string,
    data: { verificationStatus: string; notes?: string }
  ) =>
    apiClient
      .patch<PropertyMutationResponse<PortalPropertyRecord>>(
        `/listings/${propertyId}/verify`,
        data
      )
      .then((res) => res.data),

  setListingStatus: (
    propertyId: string,
    data: { listingStatus: string }
  ) =>
    apiClient
      .patch<PropertyMutationResponse<PortalPropertyRecord>>(
        `/listings/${propertyId}/listing-status`,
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
    listingId?: string;
    propertyId?: string;
    sellerId?: string;
    organizationId?: string;
  }) => {
    const listingId = data.listingId ?? data.propertyId;
    return apiClient
      .post<
        PropertyMutationResponse<{
          uploadUrl?: string;
          presignedUrl?: string;
          url?: string;
          videoId?: string;
        }>
      >("/videos/presign", {
        name: data.name,
        size: data.size,
        length: data.length,
        ...(listingId ? { listingId } : {}),
        ...(data.sellerId ? { sellerId: data.sellerId } : {}),
        ...(data.organizationId ? { organizationId: data.organizationId } : {}),
      })
      .then((res) => res.data);
  },

  submitEnquiry: (data: SubmitEnquiryInput) => {
    const { propertyId, ...rest } = data;
    return apiClient
      .post("/lead-inquiries/general", {
        ...rest,
        ...(propertyId ? { listingId: propertyId } : {}),
      })
      .then((res) => res.data);
  },

  bookSiteVisit: (data: BookSiteVisitInput) => {
    const { propertyId, ...rest } = data;
    return apiClient
      .post("/lead-inquiries/site-visit", {
        ...rest,
        ...(propertyId ? { listingId: propertyId } : {}),
      })
      .then((res) => res.data);
  },

  // Listing FAQs
  listPropertyFaqs: (listingId: string) =>
    apiClient
      .get("/listing-faqs", { params: { listingId } })
      .then((res) => res.data),

  getPropertyFaq: (faqId: string) =>
    apiClient.get(`/listing-faqs/${faqId}`).then((res) => res.data),

  createPropertyFaq: (data: UpsertPropertyFaqInput) => {
    const { propertyId, ...rest } = data;
    return apiClient
      .post("/listing-faqs", {
        ...rest,
        listingId: data.listingId ?? propertyId,
      })
      .then((res) => res.data);
  },

  updatePropertyFaq: (
    faqId: string,
    data: Partial<Omit<UpsertPropertyFaqInput, "propertyId" | "listingId">>
  ) => apiClient.patch(`/listing-faqs/${faqId}`, data).then((res) => res.data),

  deletePropertyFaq: (faqId: string) =>
    apiClient.delete(`/listing-faqs/${faqId}`).then((res) => res.data),

  reorderPropertyFaqs: (
    listingId: string,
    faqs: Array<{ id: string; displayOrder: number }>
  ) =>
    apiClient
      .patch("/listing-faqs/reorder", { listingId, faqs })
      .then((res) => res.data),
};
