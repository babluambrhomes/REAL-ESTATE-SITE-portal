import { notFound } from "next/navigation";

export default async function ScopeLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ scope: string }>;
}) {
  const { scope } = await params;
  if (scope !== "seller" && scope !== "organization") {
    notFound();
  }
  return children;
}
