export * from "./auth";
export * from "./enums";
export * from "./property";

import type { User } from "./auth";

/* ─── Common & UI Types ─────────────────────────────────────────────────── */
export interface OptionType {
  value: string;
  label: string;
}

export type PrimaryButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  pending?: boolean;
  pendingLabel?: string;
};

/* ─── Redux Store Types ─────────────────────────────────────────────────── */
export interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  requiresOtp: boolean;
  otpIdentifier: string | null;
  otpPurpose: string | null;
  verificationToken: string | null;
}

/* ─── Dashboard Types ───────────────────────────────────────────────────── */
export type DashboardWorkspaceType = "INDIVIDUAL" | "ORGANIZATION";
export type DashboardAccountStatus = "PENDING" | "ACTIVE" | "SUSPENDED" | "DEACTIVATED";
export type DashboardVerificationStatus = "PENDING" | "VERIFIED" | "REJECTED";
export type DashboardKycStatus = "NOT_SUBMITTED" | "PENDING" | "VERIFIED" | "REJECTED";
export type DashboardKycDocType =
  | "PAN_CARD"
  | "AADHAAR_CARD"
  | "GST_CERTIFICATE"
  | "COMPANY_REGISTRATION"
  | "RERA_CERTIFICATE"
  | "OFFICE_ADDRESS_PROOF"
  | "OTHER";

export interface DashboardWorkspace {
  id: string;
  sellerId: string;
  organizationId: string | null;
  type: DashboardWorkspaceType;
  name: string;
  slug: string;
  roleName: string | null;
}

export interface DashboardAccount {
  status: DashboardAccountStatus;
  emailVerified: boolean;
  phoneVerified: boolean;
  verificationStatus: DashboardVerificationStatus;
}

export interface DashboardProfile {
  percentage: number;
  status: "INCOMPLETE" | "COMPLETE";
  completed: string[];
  missing: string[];
}

export interface DashboardKycRequirement {
  docType: DashboardKycDocType;
  label: string;
  isRequired: boolean;
  submitted: boolean;
  status: DashboardVerificationStatus | null;
  rejectionReason: string | null;
}

export interface DashboardKyc {
  status: DashboardKycStatus;
  complete: boolean;
  submitted: boolean;
  requiredSubmitted: number;
  requirements: DashboardKycRequirement[];
}

export interface DashboardCounts {
  total: number;
  active: number;
}

export interface DashboardData {
  workspace?: DashboardWorkspace;
  account?: DashboardAccount;
  profile?: DashboardProfile;
  kyc?: DashboardKyc;
  properties?: DashboardCounts;
  listings?: DashboardCounts;
  followers?: { total: number };
  leads?: { total: number; newCount: number };
}

export interface DashboardResponse {
  statusCode: number;
  data: DashboardData;
  message: string;
  success: boolean;
}

/* ─── KYC Document Types ────────────────────────────────────────────────── */
export type KycDocType =
  | "COMPANY_REGISTRATION"
  | "GST_CERTIFICATE"
  | "PAN_CARD"
  | "OFFICE_ADDRESS_PROOF"
  | "RERA_CERTIFICATE"
  | "AADHAAR_CARD"
  | "OTHER";

export type KycVerificationStatus = "PENDING" | "VERIFIED" | "REJECTED";

export interface KycSubmissionStatus {
  docType: KycDocType;
  displayLabel: string;
  isRequired: boolean;
  maxFiles: number;
  displayOrder: number;
  submitted: boolean;
  status: KycVerificationStatus | null;
  rejectionReason: string | null;
}

export interface KycDocument {
  id: string;
  docType: KycDocType;
  title: string;
  status?: KycVerificationStatus | null;
  rejectionReason?: string | null;
  fileName?: string;
  originalName?: string;
  fileUrl?: string;
  url?: string;
  mimeType?: string;
  size?: number;
  fileSize?: number;
  createdAt?: string;
  uploadedAt?: string;
}

export interface KycDocumentsData {
  sellerType: "ORGANIZATION" | "INDIVIDUAL" | string;
  documents: KycDocument[];
  submissionStatus: KycSubmissionStatus[];
}

export interface KycDocumentsResponse {
  statusCode: number;
  data: KycDocumentsData;
  message: string;
  success: boolean;
}

export interface UploadKycDocumentInput {
  document: File;
  docType: KycDocType;
  title: string;
}
