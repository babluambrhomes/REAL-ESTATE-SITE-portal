import { z } from "zod";
import { parsePositiveAmount } from "@/helpers/validation";

export const ALLOWED_PROPERTY_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const MAX_PROPERTY_VIDEO_BYTES = 20 * 1024 * 1024;
export const MAX_PROPERTY_PRICE = 99_999_999_999;

export const postPropertyStep1Schema = z.object({
  societyName: z
    .string()
    .trim()
    .min(1, "Please enter the Project or Society name.")
    .max(200, "Project or Society name must be at most 200 characters."),
  selectedSubtype: z.string().trim().min(1, "Please select a Property Type."),
});

export const postPropertyStep2Schema = z.object({
  selectedCity: z
    .string()
    .trim()
    .min(1, "Please select or enter a City.")
    .max(100, "City name is too long."),
  selectedState: z
    .string()
    .trim()
    .min(1, "Please enter the State.")
    .max(100, "State name is too long."),
  selectedLocality: z
    .string()
    .trim()
    .min(1, "Please enter the Locality.")
    .max(200, "Locality name is too long."),
  pinCode: z
    .string()
    .transform((value) => value.replace(/\D/g, ""))
    .refine(
      (digits) => digits.length === 6,
      "Please enter a valid 6-digit Pincode."
    ),
});

export const postPropertyStep3Schema = z.object({
  builtUpArea: z
    .string()
    .refine(
      (value) => parsePositiveAmount(value) > 0,
      "Please enter a valid Built-up Area (sq.ft)."
    ),
  aboutDescription: z
    .string()
    .trim()
    .min(15, "Please write at least 15 characters describing the property.")
    .max(5000, "Description must be under 5000 characters."),
});

export const postPropertyStep4Schema = z
  .object({
    transactionType: z.string().optional(),
    propertyCategory: z.string().optional(),
    totalPrice: z.string().optional(),
    monthlyRent: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    const rawTx = (data.transactionType || data.propertyCategory || "SALE")
      .trim()
      .toUpperCase();
    const tx = rawTx === "SELL" ? "SALE" : rawTx;
    const isSale = tx === "SALE";
    const activePrice = isSale ? data.totalPrice : data.monthlyRent;
    const numericPrice = parsePositiveAmount(activePrice);

    if (numericPrice <= 0) {
      ctx.addIssue({
        code: "custom",
        path: [isSale ? "totalPrice" : "monthlyRent"],
        message: isSale
          ? "Please enter the Total / Expected Price."
          : tx === "LEASE"
            ? "Please enter the Lease Amount."
            : "Please enter the Monthly Rent.",
      });
      return;
    }

    if (numericPrice > MAX_PROPERTY_PRICE) {
      ctx.addIssue({
        code: "custom",
        path: [isSale ? "totalPrice" : "monthlyRent"],
        message: "Please enter a valid price under ₹ 9,999 Cr (max 11 digits).",
      });
    }
  });

export const postPropertyStep5Schema = z.object({
  selectedAmenityIds: z
    .array(z.string())
    .min(1, "Please select at least 1 amenity."),
});

export const postPropertyStep6Schema = z
  .object({
    isEditMode: z.boolean(),
    uploadedPhotosCount: z.number().int().min(0),
  })
  .refine((data) => data.isEditMode || data.uploadedPhotosCount > 0, {
    message: "Please upload at least 1 property photo.",
    path: ["uploadedPhotosCount"],
  });

export const propertyImageFileSchema = z.custom<File>(
  (val) =>
    typeof File !== "undefined" &&
    val instanceof File &&
    ALLOWED_PROPERTY_IMAGE_TYPES.has(val.type),
  "Only JPG, PNG, or WEBP images are supported."
);

export const propertyVideoFileSchema = z.custom<File>(
  (val) =>
    typeof File !== "undefined" &&
    val instanceof File &&
    val.size <= MAX_PROPERTY_VIDEO_BYTES,
  "Video size must be 20 MB or less."
);

export type PostPropertyStep1Input = z.infer<typeof postPropertyStep1Schema>;
export type PostPropertyStep2Input = z.infer<typeof postPropertyStep2Schema>;
export type PostPropertyStep3Input = z.infer<typeof postPropertyStep3Schema>;
export type PostPropertyStep4Input = z.infer<typeof postPropertyStep4Schema>;
export type PostPropertyStep5Input = z.infer<typeof postPropertyStep5Schema>;
export type PostPropertyStep6Input = z.infer<typeof postPropertyStep6Schema>;
