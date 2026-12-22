"use client";

import { Suspense, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PageLoader } from "@/components/ui/PageLoader";
import { useAudienceAnalytics } from "@/modules/audience/audience.helpers";
import { AudienceOverviewTab } from "@/modules/audience/AudienceOverviewTab";
import { AudienceFollowersTab } from "@/modules/audience/AudienceFollowersTab";
import { AudienceVisitorsTab } from "@/modules/audience/AudienceVisitorsTab";
import { AudienceActivityTab } from "@/modules/audience/AudienceActivityTab";
import { PropertyRatingsView } from "@/modules/property/PropertyRatingsView";
import { SellerFaqsManager } from "@/modules/content/SellerFaqsManager";

type AudienceTabKey =
  | "overview"
  | "followers"
  | "visitors"
  | "activity"
  | "ratings"
  | "faqs";

function resolveAudienceTab(raw: string | null): AudienceTabKey {
  if (
    raw === "followers" ||
    raw === "visitors" ||
    raw === "activity" ||
    raw === "ratings" ||
    raw === "faqs"
  ) {
    return raw;
  }
  return "overview";
}

function AudienceWorkspace() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [rangeDays, setRangeDays] = useState(30);

  const activeTab = resolveAudienceTab(searchParams.get("tab"));
  const dataset = useAudienceAnalytics(rangeDays);

  const handleSwitchTab = (tab: "overview" | "followers" | "visitors" | "activity") => {
    router.replace(`${pathname}?tab=${tab}`, { scroll: false });
  };

  if (activeTab === "followers") {
    return (
      <AudienceFollowersTab
        dataset={dataset}
        rangeDays={rangeDays}
        onRangeChange={setRangeDays}
      />
    );
  }

  if (activeTab === "visitors") {
    return (
      <AudienceVisitorsTab
        dataset={dataset}
        rangeDays={rangeDays}
        onRangeChange={setRangeDays}
        onSwitchTab={handleSwitchTab}
      />
    );
  }

  if (activeTab === "activity") {
    return (
      <AudienceActivityTab
        dataset={dataset}
        rangeDays={rangeDays}
        onRangeChange={setRangeDays}
        onSwitchTab={handleSwitchTab}
      />
    );
  }

  if (activeTab === "ratings") {
    return <PropertyRatingsView mode="seller" />;
  }

  if (activeTab === "faqs") {
    return <SellerFaqsManager showStandaloneHeader />;
  }

  return (
    <AudienceOverviewTab
      dataset={dataset}
      rangeDays={rangeDays}
      onRangeChange={setRangeDays}
      onSwitchTab={handleSwitchTab}
    />
  );
}

export default function PortalAudience() {
  return (
    <Suspense fallback={<PageLoader label="Loading audience insights..." />}>
      <AudienceWorkspace />
    </Suspense>
  );
}
