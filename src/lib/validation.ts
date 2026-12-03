import { z } from "zod";
import { CATEGORIES, PRIORITIES, STATUSES } from "@/lib/types";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
  email: z.email("Enter a valid email address").max(255),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
});

export const loginSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

const taskFields = {
  title: z.string().trim().min(1, "Task title is required").max(160),
  description: z.string().trim().max(3000),
  category: z.enum(CATEGORIES),
  priority: z.enum(PRIORITIES),
  status: z.enum(STATUSES),
  subtasks: z.array(z.object({
    id: z.uuid(),
    title: z.string().trim().min(1).max(120),
    isCompleted: z.boolean(),
  })).max(30),
  dueDate: z.iso.datetime({ offset: true }).nullable(),
  reminderOffsetHours: z.union([z.literal(1), z.literal(24), z.literal(48)]),
};

// Defaults belong only on creation. A PATCH must never silently overwrite
// unrelated fields (for example, moving a Kanban card must keep its category).
export const taskSchema = z.object({
  title: taskFields.title,
  description: taskFields.description.default(""),
  category: taskFields.category.default("Work"),
  priority: taskFields.priority.default("Medium"),
  status: taskFields.status.default("To-Do"),
  subtasks: taskFields.subtasks.default([]),
  dueDate: taskFields.dueDate.default(null),
  reminderOffsetHours: taskFields.reminderOffsetHours.default(24),
});

export const taskPatchSchema = z.object({
  title: taskFields.title.optional(),
  description: taskFields.description.optional(),
  category: taskFields.category.optional(),
  priority: taskFields.priority.optional(),
  status: taskFields.status.optional(),
  subtasks: taskFields.subtasks.optional(),
  dueDate: taskFields.dueDate.optional(),
  reminderOffsetHours: taskFields.reminderOffsetHours.optional(),
  isCompleted: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0, "Provide at least one field to update");

export function errorMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Please check your input";
}
