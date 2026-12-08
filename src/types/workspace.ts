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
