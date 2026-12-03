export function formatDate(value: string | Date | null, options?: Intl.DateTimeFormatOptions) {
  if (!value) return "No due date";
  return new Intl.DateTimeFormat("en-US", options ?? { month: "short", day: "numeric" }).format(
    new Date(value),
  );
}

export function isOverdue(value: string | null, completed = false) {
  return Boolean(value && !completed && new Date(value).getTime() < Date.now());
}

export function dueLabel(value: string | null, completed = false) {
  if (!value) return "No due date";
  if (completed) return formatDate(value);
  const due = new Date(value);
  const now = new Date();
  if (due.getTime() < now.getTime()) return "Overdue";
  if (due.toDateString() === now.toDateString()) return "Today";
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (due.toDateString() === tomorrow.toDateString()) return "Tomorrow";
  return formatDate(value);
}

export function toDateTimeLocal(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}
