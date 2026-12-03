import { getSession } from "@/lib/auth";
import { getReminderStatus, ReminderDeliveryError, runReminderJob, sendTestReminder } from "@/lib/reminders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };

export async function GET() {
  const user = await getSession();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json({ status: await getReminderStatus(user) }, { headers: noStore });
}

export async function POST(request: Request) {
  const user = await getSession();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null);

  try {
    if (body?.action === "test") {
      return Response.json(await sendTestReminder(user), { headers: noStore });
    }
    if (body?.action === "check") {
      return Response.json(await runReminderJob({ userId: user.id }), { headers: noStore });
    }
    return Response.json({ error: "Unknown reminder action" }, { status: 400 });
  } catch (error) {
    if (error instanceof ReminderDeliveryError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("Reminder request failed", error);
    return Response.json({ error: "Could not complete the reminder request." }, { status: 500 });
  }
}
