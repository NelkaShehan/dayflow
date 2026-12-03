import { compare } from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession } from "@/lib/auth";
import { errorMessage, loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: errorMessage(parsed.error) }, { status: 400 });
  }

  const [account] = await db
    .select()
    .from(users)
    .where(eq(users.email, parsed.data.email.trim().toLowerCase()))
    .limit(1);

  // Keep the response identical whether the email or password is wrong.
  if (!account || !(await compare(parsed.data.password, account.passwordHash))) {
    return Response.json({ error: "Invalid email or password" }, { status: 401 });
  }

  const user = { id: account.id, name: account.name, email: account.email };
  const token = await createSession(user);
  return Response.json({ user, token }, { headers: { "Cache-Control": "no-store" } });
}
