export interface ParsedApiError {
  status?: number;
  message: string;
}

export function getApiErrorStatus(error: unknown): number | undefined {
  return (error as { response?: { status?: number } })?.response?.status;
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  const apiErr = error as {
    response?: { data?: { message?: string | string[]; error?: string } };
    message?: string;
  };
  const rawMessage = apiErr?.response?.data?.message;

  if (Array.isArray(rawMessage)) {
    const joined = rawMessage.filter(Boolean).join(", ");
    if (joined) return joined;
  } else if (typeof rawMessage === "string" && rawMessage.trim()) {
    return rawMessage;
  }

  return apiErr?.response?.data?.error || apiErr?.message || fallback;
}

export function parseApiError(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): ParsedApiError {
  return {
    status: getApiErrorStatus(error),
    message: getApiErrorMessage(error, fallback),
  };
}
