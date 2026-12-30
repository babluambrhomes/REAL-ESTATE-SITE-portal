import { z } from "zod";

export const KYC_DOC_TYPES = [
  "COMPANY_REGISTRATION",
  "GST_CERTIFICATE",
  "PAN_CARD",
  "OFFICE_ADDRESS_PROOF",
  "RERA_CERTIFICATE",
  "AADHAAR_CARD",
  "OTHER",
] as const;

export const ALLOWED_KYC_FILE_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
]);

export const MAX_KYC_FILE_BYTES = 10 * 1024 * 1024;

export const accountProfileSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(1, "Please enter your Full Name.")
      .max(200, "Full Name must be at most 200 characters."),
    mobileNumber: z.string().trim().optional(),
    emailAddress: z.string().trim().optional(),
    pincode: z.string().optional(),
    officePincode: z.string().optional(),
    yearsExperience: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.emailAddress) {
      const emailCheck = z
        .string()
        .email("Please enter a valid Contact Email address.")
        .safeParse(data.emailAddress);
      if (!emailCheck.success) {
        ctx.addIssue({
          code: "custom",
          path: ["emailAddress"],
          message: emailCheck.error.issues[0]?.message || "Invalid email address.",
        });
      }
    }

    if (data.mobileNumber) {
      const digits = data.mobileNumber.replace(/\D/g, "");
      if (digits.length < 7 || digits.length > 15) {
        ctx.addIssue({
          code: "custom",
          path: ["mobileNumber"],
          message: "Please enter a valid 7 to 15 digit Mobile Number.",
        });
      }
    }

    if (data.pincode && data.pincode.trim()) {
      const digits = data.pincode.replace(/\D/g, "");
      if (digits.length !== 6) {
        ctx.addIssue({
          code: "custom",
          path: ["pincode"],
          message: "Personal Pincode must be 6 digits.",
        });
      }
    }

    if (data.officePincode && data.officePincode.trim()) {
      const digits = data.officePincode.replace(/\D/g, "");
      if (digits.length !== 6) {
        ctx.addIssue({
          code: "custom",
          path: ["officePincode"],
          message: "Office Pincode must be 6 digits.",
        });
      }
    }

    if (data.yearsExperience && data.yearsExperience.trim()) {
      const parsed = parseInt(data.yearsExperience.replace(/\D/g, ""), 10);
      if (Number.isNaN(parsed) || parsed < 0 || parsed > 100) {
        ctx.addIssue({
          code: "custom",
          path: ["yearsExperience"],
          message: "Years of experience must be between 0 and 100.",
        });
      }
    }
  });

export const updatePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Please enter your current password."),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters.")
      .regex(/[A-Z]/, "New password must include at least one uppercase letter (A-Z).")
      .regex(/[a-z]/, "New password must include at least one lowercase letter (a-z).")
      .regex(/\d/, "New password must include at least one number (0-9).")
      .regex(
        /[^A-Za-z0-9]/,
        "New password must include at least one special character (!@#$%)."
      ),
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New password and confirmation do not match.",
    path: ["confirmPassword"],
  });

export const kycFileSchema = z
  .custom<File>(
    (val) => typeof File !== "undefined" && val instanceof File,
    "Please choose a file."
  )
  .refine(
    (file) => ALLOWED_KYC_FILE_TYPES.has(file.type),
    "Only PDF, PNG and JPG files are allowed."
  )
  .refine(
    (file) => file.size <= MAX_KYC_FILE_BYTES,
    "File size must be 10 MB or less."
  );

export const kycDocumentUploadSchema = z.object({
  docType: z.enum(KYC_DOC_TYPES),
  title: z
    .string()
    .trim()
    .max(200, "Document title must be under 200 characters.")
    .optional(),
  file: kycFileSchema,
});

export const supportTicketSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(3, "Subject must be at least 3 characters.")
    .max(200, "Subject must be at most 200 characters."),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters.")
    .max(5000, "Message must be under 5000 characters."),
  category: z.string().trim().max(100).optional(),
});

export type AccountProfileValidationInput = z.infer<typeof accountProfileSchema>;
export type UpdatePasswordValidationInput = z.infer<typeof updatePasswordSchema>;
export type KycDocumentUploadInput = z.infer<typeof kycDocumentUploadSchema>;
export type SupportTicketInput = z.infer<typeof supportTicketSchema>;
