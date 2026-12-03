export const CATEGORIES = ["Work", "Personal", "Study", "Shopping"] as const;
export const PRIORITIES = ["High", "Medium", "Low"] as const;
export const STATUSES = ["To-Do", "In Progress", "Done"] as const;

export type Category = (typeof CATEGORIES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type TaskStatus = (typeof STATUSES)[number];
export type DashboardView = "overview" | "tasks" | "board" | "analytics" | "focus" | "reminders";

export type ReminderStatus = {
  configured: boolean;
  provider: "Gmail" | "SMTP" | null;
  sender: string | null;
  recipient: string;
  isDemo: boolean;
  schedulerEnabled: boolean;
  pending: number;
  ready: number;
  sent: number;
  nextCheck: string;
};

export type ReminderJobResult = {
  sent: number;
  failed: number;
  checked?: number;
  skipped?: string;
};

export type Subtask = {
  id: string;
  title: string;
  isCompleted: boolean;
};

export type Task = {
  id: string;
  userId: string;
  userEmail: string;
  title: string;
  description: string;
  category: Category;
  priority: Priority;
  status: TaskStatus;
  subtasks: Subtask[];
  dueDate: string | null;
  reminderOffsetHours: number;
  reminderSent: boolean;
  isCompleted: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type TaskInput = {
  title: string;
  description: string;
  category: Category;
  priority: Priority;
  status: TaskStatus;
  subtasks: Subtask[];
  dueDate: string | null;
  reminderOffsetHours: number;
};

export type Analytics = {
  summary: {
    total: number;
    completed: number;
    pending: number;
    overdue: number;
    completionRate: number;
  };
  weekly: { date: string; label: string; completed: number }[];
  priorities: { name: Priority; value: number }[];
  categories: { name: Category; value: number }[];
};

export type SessionUser = { id: string; name: string; email: string };
