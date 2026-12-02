export function getPortalRoutePrefix(pathname: string | null): string {
  if (!pathname) return "";
  if (pathname === "/organization" || pathname.startsWith("/organization/")) {
    return "/organization";
  }
  if (pathname === "/seller" || pathname.startsWith("/seller/")) {
    return "/seller";
  }
  return "";
}
