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
  addressLine1: string;
  addressLine2: string;
  city: string;
  stateName: string;
  pincode: string;
  avatarUrl: string;

  // Business
  agencyName: string;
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

  // Public Profile
  coverPhoto: string;
  aboutPublicBusiness: string;
  specializations: string[];
  languages: string[];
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
