import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { tasks } from "@/db/schema";
import { analyticsForUser } from "@/lib/analytics";
import { verifySessionToken } from "@/lib/auth";
import { getReminderStatus, ReminderDeliveryError, runReminderJob, sendTestReminder } from "@/lib/reminders";
import { errorMessage, taskPatchSchema, taskSchema } from "@/lib/validation";

export const runtime = "nodejs";

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * Embedded previews can strip cookies and custom authentication headers.
 * A signed JWT in a JSON POST body keeps this transport independent of both.
 * The token is never placed in a URL, and every operation is scoped to its user.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return json({ error: "Invalid request" }, 400);
  if (typeof body.token !== "string" || body.token.length > 4096) return json({ error: "Unauthorized" }, 401);

  const user = await verifySessionToken(body.token);
  if (!user) return json({ error: "Unauthorized" }, 401);

  try {
    if (body.action === "snapshot") {
      const [userTasks, analytics] = await Promise.all([
        db.select().from(tasks).where(eq(tasks.userId, user.id)).orderBy(desc(tasks.createdAt)),
        analyticsForUser(user.id),
      ]);
      return json({ user, tasks: userTasks, analytics });
    }

    if (body.action === "reminderStatus") {
      return json({ status: await getReminderStatus(user) });
    }
    if (body.action === "testReminder") {
      return json(await sendTestReminder(user));
    }
    if (body.action === "checkReminders") {
      return json(await runReminderJob({ userId: user.id }));
    }

    if (body.action === "create") {
      const parsed = taskSchema.safeParse(body.input);
      if (!parsed.success) return json({ error: errorMessage(parsed.error) }, 400);
      const data = parsed.data;
      const completed = data.status === "Done";
      const [task] = await db.insert(tasks).values({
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
      }).returning();
      return json({ task }, 201);
    }

    if (body.action === "update") {
      const id = z.uuid().safeParse(body.id);
      if (!id.success) return json({ error: "Invalid task ID" }, 400);
      const parsed = taskPatchSchema.safeParse(body.input);
      if (!parsed.success) return json({ error: errorMessage(parsed.error) }, 400);

      const [existing] = await db.select().from(tasks)
        .where(and(eq(tasks.id, id.data), eq(tasks.userId, user.id))).limit(1);
      if (!existing) return json({ error: "Task not found" }, 404);

      const data = parsed.data;
      let status = data.status ?? existing.status;
      let isCompleted = existing.isCompleted;
      if (data.status !== undefined) isCompleted = data.status === "Done";
      if (data.isCompleted !== undefined) {
        isCompleted = data.isCompleted;
        status = isCompleted ? "Done" : status === "Done" ? "To-Do" : status;
      }
      const nextDueDate = data.dueDate === undefined
        ? existing.dueDate
        : data.dueDate ? new Date(data.dueDate) : null;
      const reminderScheduleChanged =
        (data.dueDate !== undefined && (nextDueDate?.getTime() ?? null) !== (existing.dueDate?.getTime() ?? null)) ||
        (data.reminderOffsetHours !== undefined && data.reminderOffsetHours !== existing.reminderOffsetHours);

      const [task] = await db.update(tasks).set({
        ...(data.title !== undefined && { title: data.title }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.category !== undefined && { category: data.category }),
        ...(data.priority !== undefined && { priority: data.priority }),
        ...(data.subtasks !== undefined && { subtasks: data.subtasks }),
        ...(data.dueDate !== undefined && { dueDate: nextDueDate }),
        ...(data.reminderOffsetHours !== undefined && { reminderOffsetHours: data.reminderOffsetHours }),
        ...(reminderScheduleChanged && { reminderSent: false }),
        status,
        isCompleted,
        completedAt: isCompleted ? existing.completedAt ?? new Date() : null,
        updatedAt: new Date(),
      }).where(and(eq(tasks.id, id.data), eq(tasks.userId, user.id))).returning();
      return json({ task });
    }

    if (body.action === "delete") {
      const id = z.uuid().safeParse(body.id);
      if (!id.success) return json({ error: "Invalid task ID" }, 400);
      const [deleted] = await db.delete(tasks)
        .where(and(eq(tasks.id, id.data), eq(tasks.userId, user.id)))
        .returning({ id: tasks.id });
      if (!deleted) return json({ error: "Task not found" }, 404);
      return json({ ok: true });
    }

    return json({ error: "Unknown workspace action" }, 400);
  } catch (error) {
    if (error instanceof ReminderDeliveryError) {
      return json({ error: error.message }, error.status);
    }
    console.error("Workspace request failed", error);
    return json({ error: "Could not update your workspace. Please try again." }, 500);
  }
}
