import type { User, Workspace } from "@/types";

export type UserScope = "INDIVIDUAL_SELLER" | "ORGANIZATION" | "OPERATIONS";

export function hasActivePlatformMembership(
  user: User | null | undefined
): boolean {
  return (
    user?.memberships?.some(
      (membership) =>
        membership.scope === "PLATFORM" &&
        membership.status?.toUpperCase() === "ACTIVE"
    ) ?? false
  );
}

export function resolveUserScope(
  workspace: Workspace | null | undefined,
  user?: User | null
): UserScope | null {
  const workspaceType = workspace?.type?.toUpperCase();
  if (workspaceType === "ORGANIZATION") return "ORGANIZATION";
  if (workspaceType === "INDIVIDUAL_SELLER" || workspaceType === "INDIVIDUAL") {
    return "INDIVIDUAL_SELLER";
  }
  if (workspaceType === "OPERATIONS" || workspaceType === "PLATFORM") {
    return "OPERATIONS";
  }
  if (hasActivePlatformMembership(user)) return "OPERATIONS";
  return null;
}

export function getScopeHomePath(scope: UserScope | null): string {
  switch (scope) {
    case "INDIVIDUAL_SELLER":
      return "/seller";
    case "ORGANIZATION":
      return "/organization";
    case "OPERATIONS":
      return "/operations";
    default:
      return "/unauthorized";
  }
}

export function getSectionHomeFromPath(pathname: string): string | null {
  if (matchPrefix(pathname, "/organization") || matchPrefix(pathname, "/orgination")) {
    return "/organization";
  }
  if (matchPrefix(pathname, "/seller")) {
    return "/seller";
  }
  if (matchPrefix(pathname, "/operations") || matchPrefix(pathname, "/operation")) {
    return "/operations";
  }
  return null;
}

const LAST_ALLOWED_PATH_KEY = "portal_last_allowed_path";
const LAST_HOME_PATH_KEY = "portal_last_home_path";

export function saveLastAllowedPortalPath(fullPath: string, homePath: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(LAST_ALLOWED_PATH_KEY, fullPath);
    if (homePath && homePath !== "/unauthorized") {
      window.sessionStorage.setItem(LAST_HOME_PATH_KEY, homePath);
    }
  } catch {
    return;
  }
}

export function getLastAllowedPortalPath(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(LAST_ALLOWED_PATH_KEY);
  } catch {
    return null;
  }
}

export function getLastPortalHomePath(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(LAST_HOME_PATH_KEY);
  } catch {
    return null;
  }
}

export function clearPortalNavigationHistory(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(LAST_ALLOWED_PATH_KEY);
    window.sessionStorage.removeItem(LAST_HOME_PATH_KEY);
  } catch {
    return;
  }
}

export function getScopedPortalPath(
  pathname: string,
  scope: UserScope | null,
  subPath: string
): string {
  const normalizedSubPath = subPath.startsWith("/") ? subPath : `/${subPath}`;
  const prefix = pathname.startsWith("/organization")
    ? "/organization"
    : pathname.startsWith("/seller")
      ? "/seller"
      : pathname.startsWith("/operations")
        ? "/operations"
        : scope === "ORGANIZATION" || scope === "INDIVIDUAL_SELLER" || scope === "OPERATIONS"
          ? getScopeHomePath(scope)
          : "";
  return `${prefix}${normalizedSubPath}`;
}

const SECTION_SCOPE_PREFIXES: Array<{ prefix: string; scope: UserScope }> = [
  { prefix: "/seller", scope: "INDIVIDUAL_SELLER" },
  { prefix: "/organization", scope: "ORGANIZATION" },
  { prefix: "/orgination", scope: "ORGANIZATION" },
  { prefix: "/operations", scope: "OPERATIONS" },
  { prefix: "/operation", scope: "OPERATIONS" },
];

function matchPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function stripSectionPrefix(pathname: string): {
  requiredScope: UserScope | null;
  subPath: string;
} {
  const matched = SECTION_SCOPE_PREFIXES.find(({ prefix }) =>
    matchPrefix(pathname, prefix)
  );
  if (!matched) {
    return { requiredScope: null, subPath: pathname };
  }
  const remainder = pathname.slice(matched.prefix.length);
  return {
    requiredScope: matched.scope,
    subPath: remainder.startsWith("/") ? remainder : `/${remainder}`,
  };
}

export function isApiEndpointAllowedForScope(
  pathname: string,
  scope: UserScope | null
): boolean {
  if (matchPrefix(pathname, "/auth") || matchPrefix(pathname, "/users")) {
    return true;
  }

  if (matchPrefix(pathname, "/seller")) {
    return scope === "INDIVIDUAL_SELLER";
  }

  if (matchPrefix(pathname, "/sellers")) {
    return scope === "INDIVIDUAL_SELLER" || scope === "ORGANIZATION";
  }

  if (
    matchPrefix(pathname, "/orgs") ||
    matchPrefix(pathname, "/organization") ||
    matchPrefix(pathname, "/organizations") ||
    matchPrefix(pathname, "/orgination")
  ) {
    return scope === "ORGANIZATION";
  }

  if (
    matchPrefix(pathname, "/operations") ||
    matchPrefix(pathname, "/operation") ||
    matchPrefix(pathname, "/admin")
  ) {
    return scope === "OPERATIONS";
  }

  return true;
}

export const ACTION_RULES = {
  "dashboard.read": "dashboard:read",
  "dashboard.analytics": "dashboard:analytics",
  "sellerProfile.read": "sellerProfile:read",
  "sellerProfile.update": "sellerProfile:update",
  "sellerProfile.publish": "sellerProfile:publish",
  "property.create": "property:create",
  "property.read": "property:read",
  "property.update": "property:update",
  "property.delete": "property:delete",
  "property.publish": "property:publish",
  "property.unpublish": "property:unpublish",
  "property.restore": "property:restore",
  "property.feature": "property:feature",
  "property.export": "property:export",
  "lead.read": "lead:read",
  "lead.create": "lead:create",
  "lead.update": "lead:update",
  "lead.delete": "lead:delete",
  "lead.export": "lead:export",
  "siteVisit.read": "siteVisit:read",
  "siteVisit.create": "siteVisit:create",
  "siteVisit.update": "siteVisit:update",
  "siteVisit.delete": "siteVisit:delete",
  "siteVisit.export": "siteVisit:export",
  "buyerQuestion.read": "buyerQuestion:read",
  "buyerQuestion.answer": "buyerQuestion:answer",
  "buyerQuestion.delete": "buyerQuestion:delete",
  "kyc.read": "kyc:read",
  "kyc.submit": "kyc:submit",
  "kyc.update": "kyc:update",
  "report.read": "report:read",
  "report.export": "report:export",
  "video.upload": "video:upload",
  "video.read": "video:read",
  "video.delete": "video:delete",
  "media.upload": "media:upload",
  "media.read": "media:read",
  "media.delete": "media:delete",
  "review.read": "review:read",
  "review.reply": "review:reply",
  "notification.read": "notification:read",
  "notification.update": "notification:update",
  "settings.read": "settings:read",
  "settings.update": "settings:update",
  "enquirySettings.read": "enquirySettings:read",
  "enquirySettings.update": "enquirySettings:update",
  "account.read": "account:read",
  "account.update": "account:update",
  "account.delete": "account:delete",
  "billing.read": "billing:read",
  "billing.manage": "billing:manage",
  "subscription.read": "subscription:read",
  "subscription.manage": "subscription:manage",
  "member.invite": "member:invite",
  "member.update": "member:update",
  "role.manage": "role:manage",
} as const;

export type ActionKey = keyof typeof ACTION_RULES;

export const NAV_PERMISSIONS: Record<string, string[]> = {
  dashboard: [],
  properties: [ACTION_RULES["property.read"]],
  propertyCreate: [ACTION_RULES["property.create"]],
  drafts: [ACTION_RULES["property.read"]],
  boost: [ACTION_RULES["property.publish"]],
  crm: [ACTION_RULES["lead.read"]],
  siteVisits: [ACTION_RULES["siteVisit.read"]],
  buyerQuestions: [ACTION_RULES["buyerQuestion.read"]],
  kycDocuments: [ACTION_RULES["kyc.read"]],
  audience: [],
  content: [],
  analytics: [ACTION_RULES["dashboard.analytics"], ACTION_RULES["report.read"]],
  insights: [],
  account: [ACTION_RULES["sellerProfile.read"]],
  team: [
    ACTION_RULES["member.invite"],
    ACTION_RULES["member.update"],
    ACTION_RULES["role.manage"],
  ],
};

type RouteRule = { prefix: string; anyOf: string[] };

const ROUTE_RULES: RouteRule[] = [
  { prefix: "/unauthorized", anyOf: [] },
  { prefix: "/", anyOf: [] },
  { prefix: "/account", anyOf: [ACTION_RULES["sellerProfile.read"]] },
  { prefix: "/kyc-documents", anyOf: [ACTION_RULES["kyc.read"]] },
  { prefix: "/property/add-new", anyOf: [ACTION_RULES["property.create"]] },
  { prefix: "/property/drafts", anyOf: [ACTION_RULES["property.read"]] },
  { prefix: "/property/health-score", anyOf: [ACTION_RULES["property.read"]] },
  { prefix: "/property/performance-diagnosis", anyOf: [ACTION_RULES["property.read"]] },
  { prefix: "/property", anyOf: [ACTION_RULES["property.read"]] },
  { prefix: "/projects", anyOf: [ACTION_RULES["property.read"]] },
  { prefix: "/crm", anyOf: [ACTION_RULES["lead.read"]] },
  { prefix: "/upgrade-plane", anyOf: [ACTION_RULES["property.publish"]] },
  {
    prefix: "/team",
    anyOf: [
      ACTION_RULES["member.invite"],
      ACTION_RULES["member.update"],
      ACTION_RULES["role.manage"],
    ],
  },
  { prefix: "/audience", anyOf: [] },
  { prefix: "/content", anyOf: [] },
  {
    prefix: "/analytics",
    anyOf: [ACTION_RULES["dashboard.analytics"], ACTION_RULES["report.read"]],
  },
  { prefix: "/insights", anyOf: [] },
];

export function resolvePermission(action: ActionKey | string): string {
  return ACTION_RULES[action as ActionKey] ?? action;
}

export function hasPermission(
  workspace: Workspace | null | undefined,
  action: ActionKey | string
): boolean {
  const key = resolvePermission(action);
  return workspace?.permissions?.includes(key) ?? false;
}

export function hasAnyPermission(
  workspace: Workspace | null | undefined,
  actions: Array<ActionKey | string>
): boolean {
  return actions.some((action) => hasPermission(workspace, action));
}

export function canNavigate(
  workspace: Workspace | null | undefined,
  navId: string
): boolean {
  const required = NAV_PERMISSIONS[navId];
  if (!required?.length) return true;
  return hasAnyPermission(workspace, required);
}

export function requiredPermissionsForPath(pathname: string): string[] {
  const rule = ROUTE_RULES.find((candidate) =>
    candidate.prefix === "/"
      ? pathname === "/"
      : pathname === candidate.prefix || pathname.startsWith(`${candidate.prefix}/`)
  );
  return rule?.anyOf ?? [];
}

export function canAccessPath(
  workspace: Workspace | null | undefined,
  pathname: string,
  user?: User | null
): boolean {
  if (matchPrefix(pathname, "/unauthorized") || pathname === "/") {
    return true;
  }

  const { requiredScope, subPath } = stripSectionPrefix(pathname);
  const activeScope = resolveUserScope(workspace, user);

  if (requiredScope && activeScope !== requiredScope) {
    return false;
  }

  if (requiredScope === "OPERATIONS") {
    return true;
  }

  const required = requiredPermissionsForPath(subPath);
  if (!required.length) return true;
  return hasAnyPermission(workspace, required);
}
