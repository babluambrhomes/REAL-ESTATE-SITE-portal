"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import OperationsDashboardPage from "../page";
import { OperationsUsersView } from "@/modules/operations/OperationsUsersViews";
import { OperationsPropertiesView } from "@/modules/operations/OperationsPropertiesViews";
import { OperationsRevenueView } from "@/modules/operations/OperationsRevenueViews";
import { OperationsAdminView } from "@/modules/operations/OperationsAdminViews";

export default function OperationsSubroutePage() {
  const params = useParams<{ slug?: string[] }>();
  const path = Array.isArray(params?.slug) ? params.slug.join("/") : "";

  if (path === "users/buyers") return <OperationsUsersView key={path} mode="buyers" />;
  if (path === "users/sellers") return <OperationsUsersView key={path} mode="sellers" />;
  if (path === "users/organisations") return <OperationsUsersView key={path} mode="organisations" />;

  if (path === "properties" || path === "properties/approvals") {
    return (
      <Suspense fallback={null}>
        <OperationsPropertiesView
          key={path}
          mode={path === "properties/approvals" ? "approvals" : "all"}
        />
      </Suspense>
    );
  }

  if (path === "revenue") return <OperationsRevenueView key={path} mode="overview" />;
  if (path === "revenue/plans") return <OperationsRevenueView key={path} mode="plans" />;
  if (path === "revenue/transactions") return <OperationsRevenueView key={path} mode="transactions" />;

  if (path === "content/blogs") return <OperationsAdminView key={path} section="blogs" />;
  if (path === "content/posts-videos") return <OperationsAdminView key={path} section="posts-videos" />;
  if (path === "content/banners-ads") return <OperationsAdminView key={path} section="banners-ads" />;

  if (path === "team/admins") return <OperationsAdminView key={path} section="admins" />;
  if (path === "team/roles") return <OperationsAdminView key={path} section="roles" />;

  if (path === "help-support") return <OperationsAdminView key={path} section="support" />;
  if (path === "settings") return <OperationsAdminView key={path} section="settings" />;

  return <OperationsDashboardPage />;
}
