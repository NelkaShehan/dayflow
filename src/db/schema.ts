import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export type SubtaskRecord = {
  id: string;
  title: string;
  isCompleted: boolean;
};

// A randomly generated fallback signing key is stored once in PostgreSQL.
// Explicit JWT_SECRET from the environment always takes precedence.
export const appSecrets = pgTable("app_secrets", {
  name: varchar("name", { length: 80 }).primaryKey(),
  value: text("value").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    userEmail: varchar("user_email", { length: 255 }).notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    description: text("description").notNull().default(""),
    category: varchar("category", { length: 20 })
      .$type<"Work" | "Personal" | "Study" | "Shopping">()
      .notNull()
      .default("Work"),
    priority: varchar("priority", { length: 10 })
      .$type<"High" | "Medium" | "Low">()
      .notNull()
      .default("Medium"),
    status: varchar("status", { length: 20 })
      .$type<"To-Do" | "In Progress" | "Done">()
      .notNull()
      .default("To-Do"),
    subtasks: jsonb("subtasks").$type<SubtaskRecord[]>().notNull().default([]),
    dueDate: timestamp("due_date", { withTimezone: true }),
    reminderOffsetHours: integer("reminder_offset_hours").notNull().default(24),
    reminderSent: boolean("reminder_sent").notNull().default(false),
    isCompleted: boolean("is_completed").notNull().default(false),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("tasks_user_id_idx").on(table.userId),
    index("tasks_user_status_idx").on(table.userId, table.status),
    index("tasks_reminder_idx").on(table.reminderSent, table.dueDate),
  ],
);
