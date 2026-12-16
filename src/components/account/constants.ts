import type { AccountTabId, NotificationPreferences } from "./types";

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
