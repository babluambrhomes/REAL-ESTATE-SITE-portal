import { z } from "zod";

const roleNameField = z
  .string()
  .trim()
  .min(2, "Role name must be at least 2 characters.")
  .max(100, "Role name must be at most 100 characters.")
  .refine(
    (name) => name.toLowerCase() !== "owner",
    "Owner is a reserved role name."
  );

export const updateOrganizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Organization name must be at least 2 characters.")
    .max(200, "Organization name must be at most 200 characters."),
  description: z.string().trim().max(5000).optional(),
  website: z
    .string()
    .trim()
    .refine(
      (val) => !val || /^https?:\/\/.+/i.test(val),
      "Website must start with http:// or https://"
    )
    .optional(),
  gstNumber: z.string().trim().max(30).optional(),
  registrationNumber: z.string().trim().max(50).optional(),
});

export const createOrgRoleSchema = z.object({
  roleName: roleNameField,
  description: z.string().trim().max(500).optional(),
  permissions: z
    .array(z.string().min(1))
    .min(1, "A role must grant at least one permission."),
});

export const updateOrgRoleSchema = z.object({
  roleName: roleNameField,
  description: z.string().trim().max(500).optional(),
});

export const inviteOrgMemberSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address."),
  roleId: z.string().trim().min(1, "Please select a role for this invitation."),
});

export type UpdateOrganizationSchemaInput = z.infer<typeof updateOrganizationSchema>;
export type CreateOrgRoleSchemaInput = z.infer<typeof createOrgRoleSchema>;
export type UpdateOrgRoleSchemaInput = z.infer<typeof updateOrgRoleSchema>;
export type InviteOrgMemberSchemaInput = z.infer<typeof inviteOrgMemberSchema>;
