import { Suspense, type ReactNode } from "react";
import { DashboardRouteShell } from "@/components/dashboard/dashboard-route-shell";
import { getSession } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await getSession();
  return (
    <>
      <Suspense fallback={<div className="grid min-h-screen place-items-center bg-[var(--page)] text-sm text-[var(--muted)]">Opening your workspace...</div>}>
        <DashboardRouteShell initialUser={user} />
      </Suspense>
      {children}
    </>
  );
}
