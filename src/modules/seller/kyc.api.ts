"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/config/axios";
import { useAppSelector } from "@/store/hooks";
import type {
  KycDocumentsData,
  KycDocumentsResponse,
  UploadKycDocumentInput,
} from "@/types";
import { dashboardSummaryKey } from "@/modules/dashboard/dashboard.hooks";

export const kycDocumentApi = {
  getDocuments: () =>
    apiClient
      .get<KycDocumentsResponse>("/sellers/kyc/documents")
      .then((response) => response.data),

  getDocumentFile: async (docId: string): Promise<{ url?: string; blob?: Blob }> => {
    const response = await apiClient.get<Blob>(
      `/sellers/kyc/documents/${encodeURIComponent(docId)}/file`,
      { responseType: "blob" }
    );
    const blob = response.data;
    if (blob.type.includes("application/json")) {
      const text = await blob.text();
      const parsed = JSON.parse(text) as { data?: { url?: string } };
      if (parsed?.data?.url) {
        return { url: parsed.data.url };
      }
    }
    return { blob };
  },

  uploadDocument: ({ document, docType, title }: UploadKycDocumentInput) => {
    const formData = new FormData();
    formData.append("document", document);
    formData.append("docType", docType);
    formData.append("title", title);

    return apiClient
      .post<KycDocumentsResponse>("/sellers/kyc/documents", formData)
      .then((response) => response.data);
  },

  deleteDocument: (docId: string) =>
    apiClient
      .delete<KycDocumentsResponse>(`/sellers/kyc/documents/${encodeURIComponent(docId)}`)
      .then((response) => response.data),
};

export const kycDocumentsKey = (workspaceId?: string | null) =>
  ["kyc", "documents", workspaceId ?? "individual"] as const;

export function useKycDocuments() {
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const workspaceId = useAppSelector((state) => state.workspace.selectedWorkspaceId);
  const queryClient = useQueryClient();

  const query = useQuery<KycDocumentsData, Error>({
    queryKey: kycDocumentsKey(workspaceId),
    enabled: isAuthenticated,
    queryFn: async () => {
      const response = await kycDocumentApi.getDocuments();
      if (!response?.success || !response.data) {
        throw new Error(response?.message || "Failed to load KYC documents.");
      }
      return response.data;
    },
  });

  const upload = useMutation({
    mutationFn: kycDocumentApi.uploadDocument,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: kycDocumentsKey(workspaceId) });
      await queryClient.invalidateQueries({ queryKey: dashboardSummaryKey(workspaceId) });
    },
  });

  return { ...query, upload };
}
