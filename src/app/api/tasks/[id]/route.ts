import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { tasks } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { errorMessage, taskPatchSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

async function ownedTask(id: string, userId: string) {
  const [task] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
    .limit(1);
  return task;
}

export async function GET(_request: Request, { params }: Context) {
  const user = await getSession();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return Response.json({ error: "Invalid task ID" }, { status: 400 });
  const task = await ownedTask(id, user.id);
  if (!task) return Response.json({ error: "Task not found" }, { status: 404 });
  return Response.json({ task });
}

export async function PATCH(request: Request, { params }: Context) {
  const user = await getSession();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return Response.json({ error: "Invalid task ID" }, { status: 400 });

  const parsed = taskPatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: errorMessage(parsed.error) }, { status: 400 });
  const existing = await ownedTask(id, user.id);
  if (!existing) return Response.json({ error: "Task not found" }, { status: 404 });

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

  const [task] = await db
    .update(tasks)
    .set({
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
    })
    .where(and(eq(tasks.id, id), eq(tasks.userId, user.id)))
    .returning();

  return Response.json({ task });
}

export async function DELETE(_request: Request, { params }: Context) {
  const user = await getSession();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return Response.json({ error: "Invalid task ID" }, { status: 400 });
  const [deleted] = await db
    .delete(tasks)
    .where(and(eq(tasks.id, id), eq(tasks.userId, user.id)))
    .returning({ id: tasks.id });
  if (!deleted) return Response.json({ error: "Task not found" }, { status: 404 });
  return Response.json({ ok: true });
}
