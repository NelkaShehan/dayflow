import { and, desc, eq, ilike, SQL } from "drizzle-orm";
import { db } from "@/db";
import { tasks } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { CATEGORIES, PRIORITIES, STATUSES } from "@/lib/types";
import { errorMessage, taskSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const user = await getSession();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const params = new URL(request.url).searchParams;
  const filters: SQL[] = [eq(tasks.userId, user.id)];
  const q = params.get("q")?.trim();
  const category = params.get("category");
  const priority = params.get("priority");
  const status = params.get("status");
  if (q) filters.push(ilike(tasks.title, `%${q.slice(0, 160)}%`));
  if (category && CATEGORIES.includes(category as (typeof CATEGORIES)[number])) {
    filters.push(eq(tasks.category, category as (typeof CATEGORIES)[number]));
  }
  if (priority && PRIORITIES.includes(priority as (typeof PRIORITIES)[number])) {
    filters.push(eq(tasks.priority, priority as (typeof PRIORITIES)[number]));
  }
  if (status && STATUSES.includes(status as (typeof STATUSES)[number])) {
    filters.push(eq(tasks.status, status as (typeof STATUSES)[number]));
  }

  const result = await db.select().from(tasks).where(and(...filters)).orderBy(desc(tasks.createdAt));
  return Response.json({ tasks: result });
}

export async function POST(request: Request) {
  const user = await getSession();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = taskSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: errorMessage(parsed.error) }, { status: 400 });
  }

  const data = parsed.data;
  const completed = data.status === "Done";
  const [task] = await db
    .insert(tasks)
    .values({
      userId: user.id,
      userEmail: user.email,
      title: data.title,
      description: data.description,
      category: data.category,
      priority: data.priority,
      status: data.status,
      subtasks: data.subtasks,
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      reminderOffsetHours: data.reminderOffsetHours,
      isCompleted: completed,
      completedAt: completed ? new Date() : null,
    })
    .returning();

  return Response.json({ task }, { status: 201 });
}
