import { apiClient } from "@/lib/axios";

export interface SellerOrganization {
  id?: string;
  name?: string;
}

export interface SellerProfile {
  id?: string;
  name?: string;
  reraNumber?: string;
  contactPhone?: string;
  contactEmail?: string;
  coverUrl?: string;
  logoUrl?: string;
  organization?: SellerOrganization;
}

export const sellerApi = {
  getMyProfile: () =>
    apiClient.get("/sellers/me").then((res) => res.data),

  updateMyProfile: (data: Partial<SellerProfile>) =>
    apiClient.put("/sellers/me", data).then((res) => res.data),

  
  updateSlug: (slug: string) =>
    apiClient.patch("/sellers/me/slug", { slug }).then((res) => res.data),

  uploadLogo: (formData: FormData) =>
    apiClient.put("/sellers/me/logo", formData).then((res) => res.data),

  uploadCover: (formData: FormData) =>
    apiClient.put("/sellers/me/cover", formData).then((res) => res.data),
};
