"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { DashboardApp } from "@/components/dashboard/dashboard-app";
import { DashboardGateway } from "@/components/auth/dashboard-gateway";
import { CATEGORIES, type Category, type DashboardView, type SessionUser } from "@/lib/types";

const views: DashboardView[] = ["tasks", "board", "analytics", "focus", "reminders"];

/** Lives in the shared dashboard layout, so navigation never remounts auth. */
export function DashboardRouteShell({ initialUser }: { initialUser: SessionUser | null }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const segment = pathname.split("/")[2];
  const view = views.includes(segment as DashboardView) ? (segment as DashboardView) : "overview";
  const category = searchParams.get("category");
  const initialCategory = CATEGORIES.includes(category as Category) ? (category as Category) : "All";
  const destination = view === "overview" ? "/dashboard" : `/dashboard/${view}`;

  return initialUser
    ? <DashboardApp user={initialUser} view={view} initialCategory={initialCategory} />
    : <DashboardGateway destination={destination} view={view} initialCategory={initialCategory} />;
}
