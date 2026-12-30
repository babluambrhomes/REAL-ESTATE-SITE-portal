
import { apiClient } from "@/config/axios";

export interface OrganizationDetail {
  id: string;
  name: string;
  slug?: string;
  description?: string | null;
  website?: string | null;
  registrationNumber?: string | null;
  gstNumber?: string | null;
  yearEstablished?: number | null;
  employeeCount?: number | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
}

export interface UpdateOrganizationInput {
  name?: string;
  description?: string;
  website?: string;
  registrationNumber?: string;
  gstNumber?: string;
  panNumber?: string;
  yearEstablished?: number;
  employeeCount?: number;
  reraNumber?: string;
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
  contactPhone?: string;
  contactEmail?: string;
  showContactToBuyers?: boolean;
  isAvailable?: boolean;
  responseTimeMinutes?: number;
}

export interface CreateOrgRoleInput {
  roleName: string;
  description?: string;
  permissions: string[];
}

export const organizationApi = {
  getOrganization: (organizationId: string) =>
    apiClient.get(`/organizations/${organizationId}`).then((res) => res.data),

  updateOrganization: (organizationId: string, data: UpdateOrganizationInput) =>
    apiClient.patch(`/organizations/${organizationId}`, data).then((res) => res.data),

  listMembers: (organizationId: string) =>
    apiClient.get(`/organizations/${organizationId}/members`).then((res) => res.data),

  updateMember: (
    organizationId: string,
    memberId: string,
    data: { roleId?: string; status?: string }
  ) =>
    apiClient
      .patch(`/organizations/${organizationId}/members/${memberId}`, data)
      .then((res) => res.data),

  removeMember: (organizationId: string, memberId: string) =>
    apiClient
      .delete(`/organizations/${organizationId}/members/${memberId}`)
      .then((res) => res.data),

  listRoles: (organizationId: string) =>
    apiClient.get(`/organizations/${organizationId}/roles`).then((res) => res.data),

  createRole: (organizationId: string, data: CreateOrgRoleInput) =>
    apiClient.post(`/organizations/${organizationId}/roles`, data).then((res) => res.data),

  updateRole: (
    organizationId: string,
    roleId: string,
    data: Partial<CreateOrgRoleInput>
  ) =>
    apiClient
      .patch(`/organizations/${organizationId}/roles/${roleId}`, data)
      .then((res) => res.data),

  deleteRole: (organizationId: string, roleId: string) =>
    apiClient
      .delete(`/organizations/${organizationId}/roles/${roleId}`)
      .then((res) => res.data),

  listInvitations: (organizationId: string) =>
    apiClient.get(`/organizations/${organizationId}/invitations`).then((res) => res.data),

  inviteMember: (organizationId: string, data: { email: string; roleId: string }) =>
    apiClient
      .post(`/organizations/${organizationId}/invitations`, data)
      .then((res) => res.data),

  cancelInvitation: (organizationId: string, invitationId: string) =>
    apiClient
      .delete(`/organizations/${organizationId}/invitations/${invitationId}`)
      .then((res) => res.data),
};
