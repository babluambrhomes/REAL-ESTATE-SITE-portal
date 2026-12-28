import { apiClient } from "@/config/axios";
import type { BlogStatus } from "@/types";

export interface SellerOrganization {
  id?: string;
  name?: string;
}

export interface SellerProfile {
  id?: string;
  name?: string;
  slug?: string;
  headline?: string;
  about?: string;
  experienceYears?: number;
  specializations?: string[];
  languages?: string[];
  addressLine?: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  reraNumber?: string;
  contactPhone?: string;
  contactEmail?: string;
  coverUrl?: string;
  logoUrl?: string;
  showContactToBuyers?: boolean;
  isAvailable?: boolean;
  happyClientsCount?: number;
  responseTimeMinutes?: number;
  organization?: SellerOrganization;
}

export interface SellerFaq {
  id: string;
  question: string;
  answer: string;
  displayOrder: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateSellerFaqInput {
  question: string;
  answer: string;
  displayOrder?: number;
  isActive?: boolean;
}

export type UpdateSellerFaqInput = Partial<CreateSellerFaqInput>;

export interface SellerBlogPost {
  id: string;
  title: string;
  slug?: string;
  content: string;
  excerpt?: string | null;
  coverImage?: string | null;
  coverUrl?: string | null;
  images?: string[];
  tags?: string[];
  status: `${BlogStatus}` | string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  metaKeywords?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateSellerBlogPostInput {
  title: string;
  content: string;
  excerpt?: string;
  images?: string[];
  tags?: string[];
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
}

export type UpdateSellerBlogPostInput = Partial<CreateSellerBlogPostInput>;

export const sellerApi = {
  getMyProfile: () =>
    apiClient.get("/sellers/me").then((res) => res.data),

  getOnboardingMeta: (sellerType: "INDIVIDUAL" | "ORGANIZATION" = "INDIVIDUAL") =>
    apiClient
      .get("/sellers/onboarding-fields", { params: { sellerType } })
      .then((res) => res.data),

  listCategories: () =>
    apiClient.get("/sellers/categories").then((res) => res.data),

  updateMyProfile: (data: Partial<SellerProfile>) =>
    apiClient.put("/sellers/me", data).then((res) => res.data),

  updateSlug: (slug: string) =>
    apiClient.patch("/sellers/me/slug", { slug }).then((res) => res.data),

  uploadLogo: (formData: FormData) =>
    apiClient.put("/sellers/me/logo", formData).then((res) => res.data),

  uploadCover: (formData: FormData) =>
    apiClient.put("/sellers/me/cover", formData).then((res) => res.data),

  listMyFaqs: () =>
    apiClient
      .get<{ statusCode: number; success: boolean; data: SellerFaq[] | { data?: SellerFaq[] } }>(
        "/sellers/me/faqs"
      )
      .then((res) => res.data),

  getMyFaq: (faqId: string) =>
    apiClient
      .get<{ statusCode: number; success: boolean; data: SellerFaq }>(
        `/sellers/me/faqs/${encodeURIComponent(faqId)}`
      )
      .then((res) => res.data),

  createMyFaq: (data: CreateSellerFaqInput) =>
    apiClient
      .post<{ statusCode: number; success: boolean; data: SellerFaq }>(
        "/sellers/me/faqs",
        data
      )
      .then((res) => res.data),

  updateMyFaq: (faqId: string, data: UpdateSellerFaqInput) =>
    apiClient
      .patch<{ statusCode: number; success: boolean; data: SellerFaq }>(
        `/sellers/me/faqs/${encodeURIComponent(faqId)}`,
        data
      )
      .then((res) => res.data),

  deleteMyFaq: (faqId: string) =>
    apiClient
      .delete<{ statusCode: number; success: boolean; data: unknown }>(
        `/sellers/me/faqs/${encodeURIComponent(faqId)}`
      )
      .then((res) => res.data),

  listMyBlogPosts: (params?: { status?: string; search?: string; page?: number; limit?: number }) =>
    apiClient
      .get<{
        statusCode: number;
        success: boolean;
        data: SellerBlogPost[] | { data?: SellerBlogPost[] };
      }>("/sellers/me/blog-posts", { params })
      .then((res) => res.data),

  getMyBlogPost: (blogPostId: string) =>
    apiClient
      .get<{ statusCode: number; success: boolean; data: SellerBlogPost }>(
        `/sellers/me/blog-posts/${encodeURIComponent(blogPostId)}`
      )
      .then((res) => res.data),

  createMyBlogPost: (data: CreateSellerBlogPostInput) =>
    apiClient
      .post<{ statusCode: number; success: boolean; data: SellerBlogPost }>(
        "/sellers/me/blog-posts",
        data
      )
      .then((res) => res.data),

  updateMyBlogPost: (blogPostId: string, data: UpdateSellerBlogPostInput) =>
    apiClient
      .patch<{ statusCode: number; success: boolean; data: SellerBlogPost }>(
        `/sellers/me/blog-posts/${encodeURIComponent(blogPostId)}`,
        data
      )
      .then((res) => res.data),

  changeBlogPostStatus: (blogPostId: string, status: `${BlogStatus}`) =>
    apiClient
      .patch<{ statusCode: number; success: boolean; data: SellerBlogPost }>(
        `/sellers/me/blog-posts/${encodeURIComponent(blogPostId)}/status`,
        { status }
      )
      .then((res) => res.data),

  archiveMyBlogPost: (blogPostId: string) =>
    apiClient
      .delete<{ statusCode: number; success: boolean; data: unknown }>(
        `/sellers/me/blog-posts/${encodeURIComponent(blogPostId)}`
      )
      .then((res) => res.data),

  uploadBlogPostCover: (blogPostId: string, formData: FormData) =>
    apiClient
      .put<{ statusCode: number; success: boolean; data: SellerBlogPost }>(
        `/sellers/me/blog-posts/${encodeURIComponent(blogPostId)}/cover`,
        formData
      )
      .then((res) => res.data),

  deleteBlogPostCover: (blogPostId: string) =>
    apiClient
      .delete<{ statusCode: number; success: boolean; data: SellerBlogPost }>(
        `/sellers/me/blog-posts/${encodeURIComponent(blogPostId)}/cover`
      )
      .then((res) => res.data),
};
