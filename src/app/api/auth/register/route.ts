import { hash } from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession } from "@/lib/auth";
import { errorMessage, registerSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const parsed = registerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: errorMessage(parsed.error) }, { status: 400 });
  }

  const email = parsed.data.email.trim().toLowerCase();
  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing.length) {
    return Response.json({ error: "An account with this email already exists" }, { status: 409 });
  }

  try {
    const [user] = await db
      .insert(users)
      .values({ name: parsed.data.name, email, passwordHash: await hash(parsed.data.password, 12) })
      .returning({ id: users.id, name: users.name, email: users.email });
    const token = await createSession(user);
    return Response.json({ user, token }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      return Response.json({ error: "An account with this email already exists" }, { status: 409 });
    }
    console.error("Registration failed", error);
    return Response.json({ error: "Could not create your account. Please try again." }, { status: 500 });
  }
}
