import { createDemoSession } from "@/lib/demo";

export async function POST() {
  try {
    const session = await createDemoSession();
    return Response.json(session, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Demo account creation failed", error);
    return Response.json({ error: "Could not start the demo. Please try again." }, { status: 500 });
  }
}
