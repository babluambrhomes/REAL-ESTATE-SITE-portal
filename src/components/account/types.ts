export type AccountTabId =
  | "my-profile"
  | "personal-info"
  | "business-info"
  | "verification"
  | "public-profile"
  | "security";

export interface AccountProfileForm {
  // Personal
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

  // Business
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

  // Public Profile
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
