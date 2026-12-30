import { z } from "zod";

export const ALLOWED_BLOG_COVER_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export const MAX_BLOG_COVER_BYTES = 5 * 1024 * 1024;

export const sellerFaqSchema = z.object({
  question: z
    .string()
    .trim()
    .min(1, "Question is required.")
    .max(500, "Question must be under 500 characters."),
  answer: z
    .string()
    .trim()
    .min(1, "Answer is required.")
    .max(5000, "Answer must be under 5000 characters."),
  displayOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

export const propertyFaqSchema = z.object({
  listingId: z.string().trim().min(1, "Please select a property first."),
  question: z
    .string()
    .trim()
    .min(1, "Please enter a question.")
    .max(500, "Question must be under 500 characters."),
  answer: z
    .string()
    .trim()
    .min(1, "Please enter an answer.")
    .max(5000, "Answer must be under 5000 characters."),
  isActive: z.boolean().optional(),
});

export const answerBuyerQuestionSchema = z.object({
  answer: z
    .string()
    .trim()
    .min(1, "Please enter an answer.")
    .max(5000, "Answer must be under 5000 characters."),
});

export const sellerBlogPostSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Blog Title must be at least 5 characters.")
    .max(200, "Blog Title must be at most 200 characters."),
  content: z
    .string()
    .trim()
    .min(20, "Blog Content must be at least 20 characters.")
    .max(200_000, "Blog Content is too long."),
  excerpt: z
    .string()
    .trim()
    .max(500, "Excerpt must be at most 500 characters.")
    .optional(),
  tags: z
    .array(z.string().trim().min(1).max(40))
    .max(15, "Maximum 15 tags allowed.")
    .optional(),
  metaTitle: z
    .string()
    .trim()
    .max(70, "Meta Title must be at most 70 characters.")
    .optional(),
  metaDescription: z
    .string()
    .trim()
    .max(200, "Meta Description must be at most 200 characters.")
    .optional(),
  metaKeywords: z
    .string()
    .trim()
    .max(300, "Meta Keywords must be at most 300 characters.")
    .optional(),
});

export const blogCoverImageSchema = z
  .custom<File>(
    (val) => typeof File !== "undefined" && val instanceof File,
    "Please choose a cover image."
  )
  .refine(
    (file) => !file.type || ALLOWED_BLOG_COVER_TYPES.has(file.type.toLowerCase()),
    "Only JPG, PNG, or WEBP cover images are allowed."
  )
  .refine(
    (file) => file.size <= MAX_BLOG_COVER_BYTES,
    "Cover image must be 5 MB or less."
  );

export type SellerFaqInput = z.infer<typeof sellerFaqSchema>;
export type PropertyFaqInput = z.infer<typeof propertyFaqSchema>;
export type AnswerBuyerQuestionInput = z.infer<typeof answerBuyerQuestionSchema>;
export type SellerBlogPostInput = z.infer<typeof sellerBlogPostSchema>;
