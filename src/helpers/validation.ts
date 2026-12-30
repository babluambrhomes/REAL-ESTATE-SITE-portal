import toast from "react-hot-toast";
import type { z } from "zod";

export interface SchemaValidationResult<T> {
  success: boolean;
  data?: T;
  message?: string;
  fieldErrors: Record<string, string>;
}

/** Validates arbitrary data against a Zod schema and collects first-error-per-field metadata. */
export function validateWithSchema<T>(
  schema: z.ZodType<T>,
  data: unknown
): SchemaValidationResult<T> {
  const result = schema.safeParse(data);
  if (result.success) {
    return {
      success: true,
      data: result.data,
      fieldErrors: {},
    };
  }

  const fieldErrors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_root";
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }

  const firstMessage =
    result.error.issues[0]?.message || "Please check the highlighted fields.";

  return {
    success: false,
    message: firstMessage,
    fieldErrors,
  };
}

/** Runs schema validation and triggers a single clean toast on the first validation error. */
export function validateWithToast<T>(
  schema: z.ZodType<T>,
  data: unknown
): T | null {
  const result = validateWithSchema(schema, data);
  if (!result.success || result.data === undefined) {
    toast.error(result.message || "Please check the required fields.");
    return null;
  }
  return result.data;
}

/** Extracts digits from formatted numeric inputs while keeping empty values explicit. */
export function parsePositiveAmount(raw: string | number | undefined | null): number {
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? raw : 0;
  }
  const cleaned = String(raw ?? "").replace(/[^\d.]/g, "");
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}
