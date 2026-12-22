export interface WorkspaceRole {
  id: string;
  name: string;
}

export type WorkspaceType =
  | "INDIVIDUAL_SELLER"
  | "INDIVIDUAL"
  | "ORGANIZATION"
  | "OPERATIONS"
  | "PLATFORM";

export interface Workspace {
  id: string;
  type: WorkspaceType;
  label: string;
  organizationId: string | null;
  sellerId: string;
  roles: WorkspaceRole[];
  permissions: string[];
  verificationStatus: string;
}

export interface RegisterRequest {
  email?: string;
  phone?: string;
  password?: string;
  accessToken?: string;
  FbTokenId?: string;
  firstName?: string;
  lastName?: string;
  gender?: "MALE" | "FEMALE" | "OTHER";
}

export interface LoginRequest {
  email?: string;
  phone?: string;
  password?: string;
  code?: string;
  accessToken?: string;
  FbTokenId?: string;
}

export interface VerifyOtpRequest {
  code: string;
  purpose:
    | "EMAIL_VERIFICATION"
    | "PHONE_VERIFICATION"
    | "PASSWORD_RESET"
    | "LOGIN_2FA"
    | "LOGIN_PASSWORDLESS"
    | "ACCOUNT_DELETION";
}

export interface RefreshRequest {
  refreshToken: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface UpdateContactRequest {
  email?: string;
  phone?: string;
}

export interface UpdatePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface Person {
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  gender?: "MALE" | "FEMALE" | "OTHER" | null;
  dateOfBirth?: string | null;
  addressLine?: string | null;
  city?: string;
  state?: string | null;
  country?: string | null;
  pincode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  bio?: string;
}

export interface MembershipRole {
  id: string;
  roleName: string;
  isSystemRole: boolean;
}

export interface Membership {
  id: string;
  scope: "ORGANIZATION" | "PLATFORM";
  contextId: string;
  status: string;
  role: MembershipRole;
}

export interface User {
  id: string;
  email: string | null;
  phone: string | null;
  status: "PENDING" | "ACTIVE" | "SUSPENDED" | "DEACTIVATED";
  accountOrigin?: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  createdAt: string;
  updatedAt: string;
  person?: Person;
  memberships?: Membership[];
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthData {
  user: User;
  accessToken: string;
  refreshToken: string;
  workspaces: Workspace[];
  activeWorkspaceId: string | null;
}

export interface AuthSuccessResponse {
  statusCode: number;
  data:AuthData;
  message: string;
  success: true;
}

export interface WorkspacesResponse {
  statusCode: number;
  data: Pick<AuthData, "workspaces" | "activeWorkspaceId">;
  message: string;
  success: true;
}

/**
 * Phone login OTP response.
 * Backend returns verificationToken before OTP verification.
 */

export interface OtpSentResponse {
  statusCode: number;
  data: {
    verificationToken: string | null;
  };
  message: string;
  success: true;
}

export interface RegisterOtpResponse {
  statusCode: number;
  data: {
    message: string;
    requiresOtp: boolean;
    verificationToken: string | null;
    status: string;
    user: {
      phone: string;
      firstName: string;
    };
  };
  message: string;
  success: true;
}

export interface MessageResponse {
  statusCode: number;
  data: null;
  message: string;
  success: true;
}

export interface RefreshResponse {
  statusCode: number;
  data: AuthTokens;
  message: string;
  success: true;
}

export interface ApiError {
  statusCode: number;
  message: string;
  success: false;
  code?: string;
}

export type LoginMode = "email" | "phone";
export type RegisterMode = "email" | "phone";

export interface GoogleAuthProps {
  AuthType: "LOGIN" | "REGISTER";
}

export interface VerifyOtpFormProps {
  identifier: string;
  purpose: string;
  apiUrl: string;
  onSuccess?: () => void;
  onResend?: () => Promise<void> | void;
  resendDelay?: number;
  imgUrl: string;
}
