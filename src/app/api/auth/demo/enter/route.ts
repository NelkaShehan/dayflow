import { getSession } from "@/lib/auth";
import { createDemoSession } from "@/lib/demo";

export const dynamic = "force-dynamic";

/** A real form POST opens an isolated workspace even when JavaScript is disabled. */
export async function POST(request: Request) {
  const requested = new URL(request.url).searchParams.get("next") ?? "";
  const destination = /^\/dashboard(?:\/(?:tasks|board|analytics|focus))?$/.test(requested)
    ? requested
    : "/dashboard";

  try {
    if (!(await getSession())) await createDemoSession();
    // The preview proxy may report request.url as http://0.0.0.0:3000.
    // A relative Location keeps navigation on the visitor's actual domain.
    return new Response(null, {
      status: 303,
      headers: { Location: destination, "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Dashboard entry failed", error);
    return Response.json({ error: "Could not open the dashboard. Please try signing in." }, { status: 500 });
  }
}
