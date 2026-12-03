import { randomUUID } from "node:crypto";
import { hash } from "bcryptjs";
import { db } from "@/db";
import { tasks, users } from "@/db/schema";
import { createSession } from "@/lib/auth";

type Sample = {
  title: string;
  description: string;
  category: "Work" | "Personal" | "Study" | "Shopping";
  priority: "High" | "Medium" | "Low";
  status: "To-Do" | "In Progress" | "Done";
  dueInDays: number;
  completedDaysAgo?: number;
  subtasks?: { title: string; isCompleted: boolean }[];
};

const samples: Sample[] = [
  { title: "Finalize the quarterly presentation", description: "Polish the slides, add the latest numbers, and send the deck to the team.", category: "Work", priority: "High", status: "In Progress", dueInDays: 0.35, subtasks: [{ title: "Update the charts", isCompleted: true }, { title: "Write speaker notes", isCompleted: false }, { title: "Share with the team", isCompleted: false }] },
  { title: "Review product design feedback", description: "Go through the latest comments and gather next steps for the design review.", category: "Work", priority: "Medium", status: "In Progress", dueInDays: 1.4, subtasks: [{ title: "Review comments", isCompleted: true }, { title: "Summarize changes", isCompleted: false }] },
  { title: "Read 20 pages of Atomic Habits", description: "A little reading time just for you.", category: "Personal", priority: "Low", status: "To-Do", dueInDays: 0.6 },
  { title: "Complete React course module", description: "Finish the hooks module and take notes on the exercises.", category: "Study", priority: "Medium", status: "To-Do", dueInDays: 2.3, subtasks: [{ title: "Watch lessons", isCompleted: false }, { title: "Build practice project", isCompleted: false }] },
  { title: "Pick up groceries for dinner", description: "Fresh produce, pasta, and a little something for dessert.", category: "Shopping", priority: "Low", status: "To-Do", dueInDays: 1.1 },
  { title: "Pay the electricity bill", description: "Take care of this before the weekend.", category: "Personal", priority: "High", status: "To-Do", dueInDays: -1.2 },
  { title: "Prepare notes for Monday standup", description: "Collect project updates and blockers.", category: "Work", priority: "Medium", status: "To-Do", dueInDays: 3.5 },
  { title: "Send the project proposal", description: "Proposal sent to the full team for review.", category: "Work", priority: "High", status: "Done", dueInDays: -1, completedDaysAgo: 0 },
  { title: "Morning workout and stretch", description: "A great way to start the day.", category: "Personal", priority: "Medium", status: "Done", dueInDays: 0, completedDaysAgo: 1 },
  { title: "Plan this week's priorities", description: "Identify the three most important outcomes this week.", category: "Work", priority: "High", status: "Done", dueInDays: -2, completedDaysAgo: 2 },
  { title: "Organize study resources", description: "Clean up notes and bookmark useful references.", category: "Study", priority: "Low", status: "Done", dueInDays: -3, completedDaysAgo: 4 },
  { title: "Book a weekend coffee catch-up", description: "Make time for the people who matter.", category: "Personal", priority: "Low", status: "Done", dueInDays: -4, completedDaysAgo: 6 },
];

/** Each visitor gets their own isolated demo account and sample tasks. */
export async function createDemoSession() {
  const email = `demo-${randomUUID()}@example.invalid`;
  const now = Date.now();
  const user = await db.transaction(async (transaction) => {
    const [account] = await transaction
      .insert(users)
      .values({ name: "Alex Morgan", email, passwordHash: await hash(randomUUID(), 10) })
      .returning({ id: users.id, name: users.name, email: users.email });

    await transaction.insert(tasks).values(samples.map((sample) => ({
      userId: account.id,
      userEmail: email,
      title: sample.title,
      description: sample.description,
      category: sample.category,
      priority: sample.priority,
      status: sample.status,
      subtasks: (sample.subtasks ?? []).map((subtask) => ({ id: randomUUID(), ...subtask })),
      dueDate: new Date(now + sample.dueInDays * 86_400_000),
      reminderOffsetHours: 24,
      isCompleted: sample.status === "Done",
      completedAt: sample.completedDaysAgo === undefined ? null : new Date(now - sample.completedDaysAgo * 86_400_000),
    })));
    return account;
  });

  const token = await createSession(user);
  return { user, token };
}
