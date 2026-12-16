import { Suspense } from "react";
import { PageLoader } from "@/components/ui/PageLoader";
import { PropertyPreviewView } from "@/components/properties/PropertyPreviewView";

export default function OrganizationPropertyPreviewPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading listing preview..." />}>
      <PropertyPreviewView />
    </Suspense>
  );
}
