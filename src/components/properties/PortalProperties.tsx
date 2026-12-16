"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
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
import { PreviewAsSellerModal } from "@/components/shared/PortalModals";
import { getScopedPortalPath } from "@/lib/auth/access-control";
import { usePermissions } from "@/lib/auth/usePermissions";
import { MyPropertiesTab } from "./tabs/MyPropertiesTab";
import {
  BuyersSearchTab,
  LocationInsightsTab,
  MarketOutlookTab,
  PriceTrendsTab,
} from "./tabs/PropertiesInsightsTabs";
import { PropertiesLeadsTab } from "./tabs/PropertiesLeadsTab";
import { PropertiesProjectsTab } from "./tabs/PropertiesProjectsTab";
import { PropertiesSiteVisitsTab } from "./tabs/PropertiesSiteVisitsTab";
import type { PortalPropertiesProps, PropertyListItem } from "./types";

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
          onPostProperty={onPostProperty}
          onOpenPreview={handleOpenPreview}
          onViewHealthScore={onViewHealthScore}
          onViewDiagnosis={onViewDiagnosis}
        />
      )}

      {activeNavTab === "my-projects" && <PropertiesProjectsTab />}

      {activeNavTab === "leads" && <PropertiesLeadsTab onSelectLead={onSelectLead} />}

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
          router.push(
            `${propertiesBaseHref}/${encodeURIComponent(previewProperty.id)}/preview?mode=${mode}`
          );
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