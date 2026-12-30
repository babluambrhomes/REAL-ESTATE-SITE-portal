import type { SellerProfile } from "@/modules/seller/seller.api";
import type { DashboardData, User } from "@/types";

export type AccountTabId =
  | "my-profile"
  | "personal-info"
  | "business-info"
  | "verification"
  | "public-profile"
  | "security";

export interface AccountProfileForm {
  fullName: string;
  mobileNumber: string;
  emailAddress: string;
  altContact: string;
  gender: "MALE" | "FEMALE" | "OTHER" | "";
  dateOfBirth: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  stateName: string;
  pincode: string;
  avatarUrl: string;
  publicSlug?: string;
  logoUrl?: string;
  agencyName: string;
  headline: string;
  professionalType: string;
  yearsExperience: string;
  reraNumber: string;
  primaryLocation: string;
  otherLocations: string[];
  officeAddressLine1: string;
  officeAddressLine2: string;
  officeCity: string;
  officeState: string;
  officePincode: string;
  aboutBusiness: string;
  happyClientsCount: string;
  responseTimeMinutes: string;
  coverPhoto: string;
  aboutPublicBusiness: string;
  specializations: string[];
  languages: string[];
  showContactToBuyers: boolean;
  isAvailable: boolean;
  linkedinUrl: string;
  youtubeUrl: string;
  instagramUrl: string;
  facebookUrl: string;
}

export interface NotificationPreferences {
  leads: boolean;
  listings: boolean;
  productUpdates: boolean;
  marketing: boolean;
  promos: boolean;
}

export const ACCOUNT_STEPPER: Array<{ id: AccountTabId; num: string; label: string }> = [
  { id: "my-profile", num: "1", label: "My Profile" },
  { id: "personal-info", num: "2", label: "Personal Information" },
  { id: "business-info", num: "3", label: "Business Information" },
  { id: "verification", num: "4", label: "Verification" },
  { id: "public-profile", num: "5", label: "Public Profile" },
  { id: "security", num: "6", label: "Account & Security" },
];

export const ACCOUNT_DRAFT_STORAGE_KEY = "roofin_account_profile_draft";
export const ACCOUNT_PREFS_STORAGE_KEY = "roofin_account_preferences";

export const STATE_OPTIONS = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
] as const;

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  leads: true,
  listings: true,
  productUpdates: true,
  marketing: false,
  promos: false,
};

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
  const firstSegment = trimmed.split("/")[0] || "";
  if (firstSegment.includes(".")) {
    return `https://${trimmed}`;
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

function stripDeadBlobUrl(value: unknown): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  return trimmed.startsWith("blob:") ? "" : trimmed;
}

export function loadStoredAccountDraft(): Partial<AccountProfileForm> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(ACCOUNT_DRAFT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<AccountProfileForm>;
    const cleanLogo = stripDeadBlobUrl(parsed.logoUrl);
    const cleanAvatar = stripDeadBlobUrl(parsed.avatarUrl);
    const cleanCover = stripDeadBlobUrl(parsed.coverPhoto);
    return {
      ...parsed,
      logoUrl: cleanLogo,
      avatarUrl: cleanAvatar || DEFAULT_AVATAR_URL,
      coverPhoto: cleanCover || DEFAULT_COVER_URL,
    };
  } catch {
    return {};
  }
}

export function saveStoredAccountDraft(form: AccountProfileForm): void {
  if (typeof window === "undefined") return;
  try {
    const cleanLogo = stripDeadBlobUrl(form.logoUrl);
    const cleanAvatar = stripDeadBlobUrl(form.avatarUrl);
    const cleanCover = stripDeadBlobUrl(form.coverPhoto);
    const sanitized: AccountProfileForm = {
      ...form,
      logoUrl: cleanLogo ? resolveSafeAccountImage(cleanLogo, "") : "",
      avatarUrl: cleanAvatar
        ? resolveSafeAccountImage(cleanAvatar, DEFAULT_AVATAR_URL)
        : DEFAULT_AVATAR_URL,
      coverPhoto: cleanCover
        ? resolveSafeAccountImage(cleanCover, DEFAULT_COVER_URL)
        : DEFAULT_COVER_URL,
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

function normalizeDateInput(value?: string | null): string {
  if (!value || typeof value !== "string") return "";
  const match = value.trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : "";
}

/**
 * Collapses consecutive repeated trailing words created when `firstName` was saved with full name
 * while `lastName` remained populated (e.g. `"Sandhya Pal Pal Pal"` -> `"Sandhya Pal"`).
 */
export function dedupeRepeatedTrailingWords(value?: string | null): string {
  if (!value || typeof value !== "string") return "";
  const words = value.trim().split(/\s+/).filter(Boolean);
  while (
    words.length >= 2 &&
    words[words.length - 1].toLowerCase() === words[words.length - 2].toLowerCase()
  ) {
    words.pop();
  }
  return words.join(" ");
}

/**
 * Single shared resolver for user/seller display names across header, sidebar, and account forms.
 */
export function normalizePersonFullName(
  user: User | null | undefined,
  sellerName?: string | null,
  fallback = ""
): string {
  const fromPerson = [user?.person?.firstName, user?.person?.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();
  const raw = (fromPerson || sellerName || "").trim();
  const cleaned = dedupeRepeatedTrailingWords(raw);
  return cleaned || fallback;
}

export function buildInitialAccountForm(
  user: User | null | undefined,
  seller?: SellerProfile | null
): AccountProfileForm {
  const stored = loadStoredAccountDraft();
  const userName = normalizePersonFullName(user, seller?.name, "");
  const person = user?.person;
  const serverAddress = person?.addressLine || seller?.addressLine || "";
  const serverCity = person?.city || seller?.city || "";
  const serverState = person?.state || seller?.state || "";
  const serverPincode = person?.pincode || seller?.pincode || "";
  const serverAbout = seller?.about || person?.bio || "";

  return {
    fullName: userName || dedupeRepeatedTrailingWords(stored.fullName) || "",
    mobileNumber: seller?.contactPhone || user?.phone || stored.mobileNumber || "",
    emailAddress: seller?.contactEmail || user?.email || stored.emailAddress || "",
    altContact: stored.altContact || "",
    gender: person?.gender || stored.gender || "",
    dateOfBirth: normalizeDateInput(person?.dateOfBirth) || normalizeDateInput(stored.dateOfBirth),
    addressLine1: serverAddress || stored.addressLine1 || "",
    addressLine2: stored.addressLine2 || "",
    city: serverCity || stored.city || "",
    stateName: serverState || stored.stateName || "",
    pincode: serverPincode || stored.pincode || "",
    avatarUrl: resolveSafeAccountImage(
      stripDeadBlobUrl(person?.avatarUrl) || stripDeadBlobUrl(stored.avatarUrl),
      DEFAULT_AVATAR_URL
    ),
    publicSlug: seller?.slug || stored.publicSlug || "",
    logoUrl: stripDeadBlobUrl(seller?.logoUrl)
      ? resolveSafeAccountImage(stripDeadBlobUrl(seller?.logoUrl), "")
      : stripDeadBlobUrl(stored.logoUrl)
        ? resolveSafeAccountImage(stripDeadBlobUrl(stored.logoUrl), "")
        : "",

    agencyName: seller?.organization?.name || stored.agencyName || "",
    headline: seller?.headline || stored.headline || "",
    professionalType: stored.professionalType || "Independent Agent",
    yearsExperience:
      seller?.experienceYears !== undefined && seller?.experienceYears !== null
        ? String(seller.experienceYears)
        : stored.yearsExperience || "",
    reraNumber: seller?.reraNumber || stored.reraNumber || "",
    primaryLocation: seller?.city || person?.city || stored.primaryLocation || "",
    otherLocations: stored.otherLocations ?? [],
    officeAddressLine1: seller?.addressLine || person?.addressLine || stored.officeAddressLine1 || "",
    officeAddressLine2: stored.officeAddressLine2 || "",
    officeCity: seller?.city || person?.city || stored.officeCity || "",
    officeState: seller?.state || person?.state || stored.officeState || "Uttar Pradesh",
    officePincode: seller?.pincode || person?.pincode || stored.officePincode || "",
    aboutBusiness: serverAbout || stored.aboutBusiness || "",
    happyClientsCount:
      seller?.happyClientsCount !== undefined && seller?.happyClientsCount !== null
        ? String(seller.happyClientsCount)
        : stored.happyClientsCount || "",
    responseTimeMinutes:
      seller?.responseTimeMinutes !== undefined && seller?.responseTimeMinutes !== null
        ? String(seller.responseTimeMinutes)
        : stored.responseTimeMinutes || "",

    coverPhoto: resolveSafeAccountImage(
      stripDeadBlobUrl(seller?.coverUrl) || stripDeadBlobUrl(stored.coverPhoto),
      DEFAULT_COVER_URL
    ),
    aboutPublicBusiness: serverAbout || stored.aboutPublicBusiness || "",
    specializations:
      seller?.specializations && seller.specializations.length > 0
        ? seller.specializations
        : stored.specializations ?? [],
    languages:
      seller?.languages && seller.languages.length > 0
        ? seller.languages
        : stored.languages ?? ["English", "Hindi"],
    showContactToBuyers: seller?.showContactToBuyers ?? stored.showContactToBuyers ?? true,
    isAvailable: seller?.isAvailable ?? stored.isAvailable ?? true,
    linkedinUrl: stored.linkedinUrl || "",
    youtubeUrl: stored.youtubeUrl || "",
    instagramUrl: stored.instagramUrl || "",
    facebookUrl: stored.facebookUrl || "",
  };
}

export function getIncompleteAccountTab(
  dashboardSummary?: DashboardData | null,
  user?: User | null
): AccountTabId {
  const missing = dashboardSummary?.profile?.missing ?? [];
  const joined = missing.join(" ").toLowerCase();

  if (
    !user?.person?.firstName?.trim() ||
    !user?.person?.city?.trim() ||
    /\b(first|last)?name\b|gender|birth|dob|avatar|photo|personal|pincode/.test(joined) ||
    (/\b(address|city|state)\b/.test(joined) && !joined.includes("office"))
  ) {
    return "personal-info";
  }

  if (/headline|experience|office|agency|business|rera|response|client/.test(joined)) {
    return "business-info";
  }

  if (/about|bio|specialization|language|slug|logo|cover|public/.test(joined)) {
    return "public-profile";
  }

  if (
    (dashboardSummary?.kyc?.status && dashboardSummary.kyc.status !== "VERIFIED") ||
    (dashboardSummary?.account?.verificationStatus &&
      dashboardSummary.account.verificationStatus !== "VERIFIED") ||
    !user?.emailVerified ||
    !user?.phoneVerified ||
    /kyc|verify|email|phone|document/.test(joined)
  ) {
    return "verification";
  }

  return (dashboardSummary?.profile?.percentage ?? 0) >= 100 ? "my-profile" : "personal-info";
}

export function computeProfileCompletionPercent(form: AccountProfileForm): number {
  const checkpoints = [
    form.fullName.trim(),
    form.mobileNumber.trim(),
    form.emailAddress.trim(),
    form.city.trim(),
    form.pincode.trim(),
    form.headline.trim() || form.agencyName.trim(),
    form.yearsExperience.trim(),
    (form.aboutPublicBusiness || form.aboutBusiness).trim(),
    form.specializations.length > 0 ? "1" : "",
    form.publicSlug?.trim() || "",
  ];
  const filled = checkpoints.filter(Boolean).length;
  return Math.round((filled / checkpoints.length) * 100);
}
