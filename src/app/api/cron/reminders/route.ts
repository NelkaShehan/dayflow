import { timingSafeEqual } from "node:crypto";
import { runReminderJob } from "@/lib/reminders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "Cron secret not configured" }, { status: 503 });
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const provided = Buffer.from(supplied);
  const expected = Buffer.from(secret);
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    return Response.json(await runReminderJob());
  } catch (error) {
    console.error("Reminder cron failed", error);
    return Response.json({ error: "Reminder job failed" }, { status: 500 });
  }
}
