import { getSession } from "@/lib/auth";
import { analyticsForUser } from "@/lib/analytics";

export async function GET() {
  const user = await getSession();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json({ analytics: await analyticsForUser(user.id) });
}
