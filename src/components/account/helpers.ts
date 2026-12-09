import type { SellerProfile } from "@/lib/features/seller/sellerApi";
import type { User } from "@/types";
import {
  ACCOUNT_DRAFT_STORAGE_KEY,
  ACCOUNT_PREFS_STORAGE_KEY,
  DEFAULT_NOTIFICATION_PREFS,
} from "./constants";
import type { AccountProfileForm, AccountTabId, NotificationPreferences } from "./types";

const VALID_TABS: AccountTabId[] = [
  "my-profile",
  "personal-info",
  "business-info",
  "verification",
  "public-profile",
  "security",
];

export const DEFAULT_AVATAR_URL = "/broker/jitender_singh_figma.jpg";
export const DEFAULT_COVER_URL = "/broker/bg_image.png";

/**
 * Validates and normalizes an account image URL so Next.js `<Image />` never crashes on malformed strings.
 */
export function resolveSafeAccountImage(
  value: unknown,
  fallback: string = DEFAULT_AVATAR_URL
): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!trimmed || trimmed === "null" || trimmed === "undefined") {
    return fallback;
  }
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("data:")
  ) {
    try {
      new URL(trimmed);
      return trimmed;
    } catch {
      return fallback;
    }
  }
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
  if (apiUrl) {
    try {
      const origin = new URL(apiUrl).origin;
      const candidate = `${origin}/${trimmed.replace(/^\/+/, "")}`;
      new URL(candidate);
      return candidate;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

export function isUnoptimizedAccountImage(src: string): boolean {
  return (
    src.startsWith("blob:") ||
    src.startsWith("data:") ||
    src.startsWith("http://") ||
    src.startsWith("https://")
  );
}

export function isAccountTabId(value?: string | null): value is AccountTabId {
  return Boolean(value && VALID_TABS.includes(value as AccountTabId));
}

export function loadStoredAccountDraft(): Partial<AccountProfileForm> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(ACCOUNT_DRAFT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<AccountProfileForm>) : {};
  } catch {
    return {};
  }
}

export function saveStoredAccountDraft(form: AccountProfileForm): void {
  if (typeof window === "undefined") return;
  try {
    const sanitized: AccountProfileForm = {
      ...form,
      avatarUrl: form.avatarUrl.startsWith("blob:")
        ? DEFAULT_AVATAR_URL
        : resolveSafeAccountImage(form.avatarUrl, DEFAULT_AVATAR_URL),
      coverPhoto: form.coverPhoto.startsWith("blob:")
        ? DEFAULT_COVER_URL
        : resolveSafeAccountImage(form.coverPhoto, DEFAULT_COVER_URL),
    };
    window.localStorage.setItem(ACCOUNT_DRAFT_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    return;
  }
}

export function loadAccountPreferences(): {
  twoFactorEnabled: boolean;
  notifications: NotificationPreferences;
} {
  if (typeof window === "undefined") {
    return { twoFactorEnabled: false, notifications: { ...DEFAULT_NOTIFICATION_PREFS } };
  }
  try {
    const raw = window.localStorage.getItem(ACCOUNT_PREFS_STORAGE_KEY);
    if (!raw) {
      return { twoFactorEnabled: false, notifications: { ...DEFAULT_NOTIFICATION_PREFS } };
    }
    const parsed = JSON.parse(raw) as {
      twoFactorEnabled?: boolean;
      notifications?: Partial<NotificationPreferences>;
    };
    return {
      twoFactorEnabled: Boolean(parsed.twoFactorEnabled),
      notifications: {
        ...DEFAULT_NOTIFICATION_PREFS,
        ...(parsed.notifications ?? {}),
      },
    };
  } catch {
    return { twoFactorEnabled: false, notifications: { ...DEFAULT_NOTIFICATION_PREFS } };
  }
}

export function saveAccountPreferences(
  twoFactorEnabled: boolean,
  notifications: NotificationPreferences
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      ACCOUNT_PREFS_STORAGE_KEY,
      JSON.stringify({ twoFactorEnabled, notifications })
    );
  } catch {
    return;
  }
}

export function buildInitialAccountForm(
  user: User | null | undefined,
  seller?: SellerProfile | null
): AccountProfileForm {
  const stored = loadStoredAccountDraft();
  const userName = [user?.person?.firstName, user?.person?.lastName].filter(Boolean).join(" ");

  return {
    fullName: stored.fullName || seller?.name || userName || "",
    mobileNumber: stored.mobileNumber || seller?.contactPhone || user?.phone || "",
    emailAddress: stored.emailAddress || seller?.contactEmail || user?.email || "",
    altContact: stored.altContact || "",
    addressLine1: stored.addressLine1 || "",
    addressLine2: stored.addressLine2 || "",
    city: stored.city || user?.person?.city || "",
    stateName: stored.stateName || "",
    pincode: stored.pincode || "",
    avatarUrl: resolveSafeAccountImage(
      user?.person?.avatarUrl || stored.avatarUrl,
      DEFAULT_AVATAR_URL
    ),

    agencyName: stored.agencyName || seller?.organization?.name || "",
    professionalType: stored.professionalType || "Independent Agent",
    yearsExperience: stored.yearsExperience || "",
    reraNumber: stored.reraNumber || seller?.reraNumber || "",
    primaryLocation: stored.primaryLocation || user?.person?.city || "",
    otherLocations: stored.otherLocations ?? [],
    officeAddressLine1: stored.officeAddressLine1 || "",
    officeAddressLine2: stored.officeAddressLine2 || "",
    officeCity: stored.officeCity || user?.person?.city || "",
    officeState: stored.officeState || "Uttar Pradesh",
    officePincode: stored.officePincode || "",
    aboutBusiness: stored.aboutBusiness || user?.person?.bio || "",

    coverPhoto: resolveSafeAccountImage(
      seller?.coverUrl || stored.coverPhoto,
      DEFAULT_COVER_URL
    ),
    aboutPublicBusiness: stored.aboutPublicBusiness || user?.person?.bio || "",
    specializations: stored.specializations ?? ["Residential Sales", "Ready to Move"],
    languages: stored.languages ?? ["English", "Hindi"],
    linkedinUrl: stored.linkedinUrl || "",
    youtubeUrl: stored.youtubeUrl || "",
    instagramUrl: stored.instagramUrl || "",
    facebookUrl: stored.facebookUrl || "",
  };
}

export function computeProfileCompletionPercent(form: AccountProfileForm): number {
  const checkpoints = [
    form.fullName.trim(),
    form.mobileNumber.trim(),
    form.emailAddress.trim(),
    form.city.trim(),
    form.pincode.trim(),
    form.agencyName.trim(),
    form.primaryLocation.trim(),
    form.aboutBusiness.trim(),
  ];
  const filled = checkpoints.filter(Boolean).length;
  return Math.round((filled / checkpoints.length) * 100);
}

export function extractAccountApiError(error: unknown, fallback: string): string {
  const apiErr = error as {
    response?: { data?: { message?: string | string[] } };
    message?: string;
  };
  const msg = apiErr?.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(", ");
  return msg || apiErr?.message || fallback;
}
