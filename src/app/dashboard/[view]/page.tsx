import { notFound } from "next/navigation";

const validViews = ["tasks", "board", "analytics", "focus", "reminders"];

// The shared layout owns the workspace UI. This page only validates the URL.
export default async function DashboardViewPage({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;
  if (!validViews.includes(view)) notFound();
  return null;
}
