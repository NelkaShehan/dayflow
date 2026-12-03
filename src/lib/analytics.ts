import { and, eq, gte, isNotNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { tasks } from "@/db/schema";
import { CATEGORIES, PRIORITIES, type Analytics } from "@/lib/types";

/** Per-user SQL aggregates shared by both cookie and embedded-preview APIs. */
export async function analyticsForUser(userId: string): Promise<Analytics> {
  const [summary] = await db
    .select({
      total: sql<number>`count(*)::int`,
      completed: sql<number>`count(*) filter (where ${tasks.isCompleted} = true)::int`,
      overdue: sql<number>`count(*) filter (where ${tasks.isCompleted} = false and ${tasks.dueDate} < now())::int`,
    })
    .from(tasks)
    .where(eq(tasks.userId, userId));

  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - 6);
  const dayExpression = sql<string>`to_char(${tasks.completedAt} at time zone 'UTC', 'YYYY-MM-DD')`;
  const weeklyRows = await db
    .select({ date: dayExpression, completed: sql<number>`count(*)::int` })
    .from(tasks)
    .where(and(eq(tasks.userId, userId), isNotNull(tasks.completedAt), gte(tasks.completedAt, start)))
    .groupBy(dayExpression);

  const priorityRows = await db
    .select({ name: tasks.priority, value: sql<number>`count(*)::int` })
    .from(tasks)
    .where(eq(tasks.userId, userId))
    .groupBy(tasks.priority);
  const categoryRows = await db
    .select({ name: tasks.category, value: sql<number>`count(*)::int` })
    .from(tasks)
    .where(eq(tasks.userId, userId))
    .groupBy(tasks.category);

  const countByDay = new Map(weeklyRows.map((row) => [row.date, Number(row.completed)]));
  const weekly = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    const key = date.toISOString().slice(0, 10);
    return {
      date: key,
      label: new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" }).format(date),
      completed: countByDay.get(key) ?? 0,
    };
  });

  const total = Number(summary?.total ?? 0);
  const completed = Number(summary?.completed ?? 0);
  return {
    summary: {
      total,
      completed,
      pending: total - completed,
      overdue: Number(summary?.overdue ?? 0),
      completionRate: total ? Math.round((completed / total) * 100) : 0,
    },
    weekly,
    priorities: PRIORITIES.map((name) => ({
      name,
      value: Number(priorityRows.find((row) => row.name === name)?.value ?? 0),
    })),
    categories: CATEGORIES.map((name) => ({
      name,
      value: Number(categoryRows.find((row) => row.name === name)?.value ?? 0),
    })),
  };
}
