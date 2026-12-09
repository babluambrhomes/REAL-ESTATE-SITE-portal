import { apiClient } from "@/lib/axios";
import type {
  KycDocumentsResponse,
  UploadKycDocumentInput,
} from "@/types";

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
