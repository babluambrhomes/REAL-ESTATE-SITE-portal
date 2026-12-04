export interface PortalPropertiesProps {
  onPostProperty: (editId?: string) => void;
  onViewHealthScore?: (name?: string) => void;
  onViewDiagnosis?: (name?: string) => void;
  variant?: "dashboard" | "full";
  initialNavTab?: string;
  onSelectLead?: (leadId: string) => void;
}

export type PropertyDisplayStatus =
  | "Live"
  | "On Going"
  | "Under Review"
  | "Sold"
  | "Rented";

export interface PropertyListItem {
  id: string;
  title: string;
  subtitle: string;
  price: string;
  status: PropertyDisplayStatus;
  rawStatus?: string;
  transactionType?: "SALE" | "RENT";
  propertyType?: string;
  views: string;
  leads: string;
  location: string;
  city: string;
  image: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  developer: string;
  location: string;
  priceRange: string;
  totalUnits: number;
  soldUnits: number;
  launchDate: string;
  possession: string;
  status: string;
  image: string;
}

export interface PropertyLeadItem {
  id: string;
  name: string;
  phone: string;
  email: string;
  property: string;
  budget: string;
  status: string;
  date: string;
}

export interface SiteVisitItem {
  id: string;
  buyer: string;
  phone: string;
  property: string;
  dateTime: string;
  status: string;
}
