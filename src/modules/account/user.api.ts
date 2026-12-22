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
