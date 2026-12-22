"use client";

import { Suspense, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { PageLoader } from "@/components/ui/PageLoader";
import {
  Building,
  CalendarCheck,
  Compass,
  Home,
  LineChart,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { PreviewAsSellerModal } from "@/modules/property/PreviewAsSellerModal";
import { getScopedPortalPath } from "@/helpers/accessControl";
import { usePermissions } from "@/helpers/usePermissions";
import { MyPropertiesTab } from "./MyPropertiesTab";
import {
  BuyersSearchTab,
  LocationInsightsTab,
  MarketOutlookTab,
  PriceTrendsTab,
  PropertiesLeadsTab,
  PropertiesSiteVisitsTab,
} from "./PropertiesInsightsTabs";
import { PropertiesProjectsTab } from "./PropertiesProjectsTab";
import type { PortalPropertiesProps, PropertyListItem } from "./property.helpers";

const NAV_TABS = [
  { id: "my-properties", label: "My properties", icon: Home },
  { id: "my-projects", label: "My Projects", icon: Building },
  { id: "leads", label: "Leads", icon: Users },
  { id: "buyers-search", label: "Buyers Search", icon: Compass },
  { id: "price-trends", label: "Price Trends", icon: TrendingUp },
  { id: "location-insights", label: "Location Insights", icon: LineChart },
  { id: "market-outlook", label: "Market Outlook", icon: Sparkles },
  { id: "site-visits", label: "Site Visits", icon: CalendarCheck },
] as const;

export const PortalProperties = ({
  onPostProperty,
  onViewHealthScore,
  onViewDiagnosis,
  initialNavTab,
  onSelectLead,
}: PortalPropertiesProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const { can, userScope } = usePermissions();
  const propertiesBaseHref = getScopedPortalPath(pathname, userScope, "/property");
  const crmBaseHref = getScopedPortalPath(pathname, userScope, "/crm");

  const resolvedPostProperty =
    onPostProperty ??
    ((editId?: string) =>
      router.push(
        editId
          ? `${propertiesBaseHref}/add-new?edit=${encodeURIComponent(editId)}`
          : `${propertiesBaseHref}/add-new`
      ));
  const resolvedViewHealthScore =
    onViewHealthScore ??
    ((name?: string) =>
      router.push(`${propertiesBaseHref}/health-score/${encodeURIComponent(name || "property")}`));
  const resolvedViewDiagnosis =
    onViewDiagnosis ??
    ((name?: string) =>
      router.push(
        `${propertiesBaseHref}/performance-diagnosis/${encodeURIComponent(name || "property")}`
      ));
  const resolvedSelectLead =
    onSelectLead ?? ((leadId: string) => router.push(`${crmBaseHref}/${leadId}`));

  const [selectedNavTab, setSelectedNavTab] = useState<string | null>(null);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewProperty, setPreviewProperty] = useState<PropertyListItem | null>(null);

  const isTabAllowed = (tabId: string) => {
    if (tabId === "leads") return can("lead.read");
    if (tabId === "site-visits") return can("siteVisit.read");
    return true;
  };

  const candidateTab = selectedNavTab ?? initialNavTab ?? "my-properties";
  const activeNavTab = isTabAllowed(candidateTab) ? candidateTab : "my-properties";

  const handleOpenPreview = (prop: PropertyListItem) => {
    setPreviewProperty(prop);
    setPreviewModalOpen(true);
  };

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white shadow-2xs font-jakarta overflow-hidden">
      {/* Horizontal Navigation Tabs Strip */}
      <div className="border-b border-slate-200 px-6 pt-3 flex items-center gap-7 overflow-x-auto no-scrollbar">
        {NAV_TABS.map((tab) => {
          if (!isTabAllowed(tab.id)) return null;

          const isActive = activeNavTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedNavTab(tab.id)}
              className={`flex items-center gap-2 py-3.5 text-[14px] font-medium transition-all relative whitespace-nowrap cursor-pointer ${
                isActive ? "text-[#1865F2] font-bold" : "text-slate-600 hover:text-[#1865F2]"
              }`}
            >
              {tab.id === "my-properties" && (
                <Image
                  src="/icon/hero/property-deal-house.svg"
                  alt="My properties"
                  width={18}
                  height={15}
                  className="object-contain shrink-0"
                />
              )}
              <span>{tab.label}</span>
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#1865F2] rounded-full" />
              )}
            </button>
          );
        })}
      </div>

      {activeNavTab === "my-properties" && (
        <MyPropertiesTab
          onPostProperty={resolvedPostProperty}
          onOpenPreview={handleOpenPreview}
          onViewHealthScore={resolvedViewHealthScore}
          onViewDiagnosis={resolvedViewDiagnosis}
        />
      )}

      {activeNavTab === "my-projects" && <PropertiesProjectsTab />}

      {activeNavTab === "leads" && <PropertiesLeadsTab onSelectLead={resolvedSelectLead} />}

      {activeNavTab === "buyers-search" && <BuyersSearchTab />}

      {activeNavTab === "price-trends" && <PriceTrendsTab />}

      {activeNavTab === "location-insights" && <LocationInsightsTab />}

      {activeNavTab === "market-outlook" && <MarketOutlookTab />}

      {activeNavTab === "site-visits" && <PropertiesSiteVisitsTab />}

      <PreviewAsSellerModal
        isOpen={previewModalOpen}
        onClose={() => setPreviewModalOpen(false)}
        onOpenPreview={(mode) => {
          if (!previewProperty?.id) return;
          setPreviewModalOpen(false);
          const routeKey = previewProperty.slug || previewProperty.id;
          const modeQuery = mode === "mobile" ? "?mode=mobile" : "";
          router.push(`${propertiesBaseHref}/preview/${encodeURIComponent(routeKey)}${modeQuery}`);
        }}
        property={
          previewProperty
            ? {
                title: previewProperty.title,
                specs: previewProperty.subtitle,
                price: previewProperty.price,
                views: `${previewProperty.views} Views`,
                leads: Number(previewProperty.leads) || 0,
                visits: 0,
                image: previewProperty.image,
                status: previewProperty.status,
              }
            : undefined
        }
      />
    </div>
  );
};

export function PortalPropertiesPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading properties..." />}>
      <PortalProperties />
    </Suspense>
  );
}

export function PortalProjectsPage() {
  return <PortalProperties initialNavTab="my-projects" />;
}