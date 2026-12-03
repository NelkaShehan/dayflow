import { and, eq, isNotNull, notIlike, sql } from "drizzle-orm";
import nodemailer from "nodemailer";
import { db } from "@/db";
import { tasks } from "@/db/schema";
import type { ReminderJobResult, ReminderStatus, SessionUser } from "@/lib/types";

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const lastTestEmail = new Map<string, number>();

export class ReminderDeliveryError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = "ReminderDeliveryError";
  }
}

function mailConfig() {
  const gmailUser = process.env.GMAIL_USER?.trim();
  // App Passwords are often copied from Google with spaces between groups.
  const gmailPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
  if (gmailUser && gmailPassword) {
    return {
      provider: "Gmail" as const,
      sender: gmailUser,
      transport: nodemailer.createTransport({
        service: "gmail",
        auth: { user: gmailUser, pass: gmailPassword },
        connectionTimeout: 12_000,
        greetingTimeout: 12_000,
        socketTimeout: 20_000,
      }),
    };
  }

  const host = process.env.SMTP_HOST?.trim();
  const sender = process.env.SMTP_FROM?.trim() || process.env.SMTP_USER?.trim();
  const port = Number(process.env.SMTP_PORT || 587);
  if (host && sender && Number.isInteger(port) && port > 0 && port <= 65535) {
    const user = process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_PASSWORD;
    return {
      provider: "SMTP" as const,
      sender,
      transport: nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        ...(user && pass ? { auth: { user, pass } } : {}),
        connectionTimeout: 12_000,
        greetingTimeout: 12_000,
        socketTimeout: 20_000,
      }),
    };
  }
  return null;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    };
    return entities[character];
  });
}

function reminderEmail(title: string, description: string, dueDate: Date, priority: string) {
  const safeTitle = escapeHtml(title);
  const safeDescription = escapeHtml(description);
  const due = new Intl.DateTimeFormat("en-US", {
    weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit",
    timeZone: "UTC", timeZoneName: "short",
  }).format(dueDate);

  return `<!doctype html><html lang="en"><head><meta charset="UTF-8"></head>
  <body style="margin:0;padding:40px 16px;background:#f6f5fb;font-family:Arial,Helvetica,sans-serif;color:#20213a">
    <table role="presentation" style="width:100%;max-width:540px;margin:auto;border-collapse:collapse;background:#fff;border-radius:20px;overflow:hidden">
      <tr><td style="padding:30px 36px;background:#7058e8;color:white;font-size:22px;font-weight:700;letter-spacing:-.5px">✦ dayflow<span style="opacity:.8">.</span></td></tr>
      <tr><td style="padding:36px">
        <p style="margin:0 0 12px;color:#7058e8;font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase">A friendly reminder</p>
        <h1 style="margin:0 0 16px;font-size:28px;line-height:1.25;color:#20213a">You have something coming up.</h1>
        <p style="color:#77798f;line-height:1.65;margin:0 0 28px">A little nudge to help you stay on top of your day.</p>
        <div style="border:1px solid #e9e7f3;border-radius:14px;padding:22px;background:#faf9ff">
          <p style="margin:0 0 9px;font-size:19px;font-weight:700">${safeTitle}</p>
          ${safeDescription ? `<p style="margin:0 0 18px;color:#77798f;line-height:1.5;font-size:14px">${safeDescription}</p>` : ""}
          <p style="margin:0;color:#7058e8;font-size:14px;font-weight:600">Due ${escapeHtml(due)} &nbsp;·&nbsp; ${escapeHtml(priority)} priority</p>
        </div>
        <p style="margin:28px 0 0;color:#a2a1b1;font-size:13px;line-height:1.5">One thing at a time. You've got this.</p>
      </td></tr>
    </table>
    <p style="text-align:center;color:#a2a1b1;font-size:12px;margin:22px 0">Sent by dayflow · Your space to get things done</p>
  </body></html>`;
}

/** Never expose SMTP credentials; report only configuration and task counts. */
export async function getReminderStatus(user: SessionUser): Promise<ReminderStatus> {
  const [counts] = await db.select({
    pending: sql<number>`count(*) filter (where ${tasks.isCompleted} = false and ${tasks.reminderSent} = false and ${tasks.dueDate} is not null)::int`,
    ready: sql<number>`count(*) filter (where ${tasks.isCompleted} = false and ${tasks.reminderSent} = false and ${tasks.dueDate} is not null and ${tasks.dueDate} - (${tasks.reminderOffsetHours} * interval '1 hour') <= now())::int`,
    sent: sql<number>`count(*) filter (where ${tasks.reminderSent} = true)::int`,
  }).from(tasks).where(eq(tasks.userId, user.id));
  const config = mailConfig();
  return {
    configured: Boolean(config),
    provider: config?.provider ?? null,
    sender: config?.sender ?? null,
    recipient: user.email,
    isDemo: user.email.endsWith(".invalid"),
    schedulerEnabled: process.env.ENABLE_CRON !== "false",
    pending: Number(counts?.pending ?? 0),
    ready: Number(counts?.ready ?? 0),
    sent: Number(counts?.sent ?? 0),
    nextCheck: new Date((Math.floor(Date.now() / FIFTEEN_MINUTES) + 1) * FIFTEEN_MINUTES).toISOString(),
  };
}

/** Send a real test email to the authenticated user's registered address. */
export async function sendTestReminder(user: SessionUser) {
  if (user.email.endsWith(".invalid")) {
    throw new ReminderDeliveryError("Demo workspaces use a fake email address. Register with your real email to receive reminders.", 400);
  }
  const config = mailConfig();
  if (!config) {
    throw new ReminderDeliveryError("Email delivery is not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD on the server.", 503);
  }
  const previous = lastTestEmail.get(user.id) ?? 0;
  if (Date.now() - previous < 60_000) {
    throw new ReminderDeliveryError("Please wait a minute before sending another test email.", 429);
  }
  try {
    await config.transport.sendMail({
      from: `"dayflow reminders" <${config.sender}>`,
      to: user.email,
      subject: "Your dayflow test reminder is ready",
      text: "This is a test from dayflow. Email reminders are ready for your tasks.",
      html: reminderEmail("Your email reminders are working", "This is a test from your dayflow workspace.", new Date(Date.now() + 86_400_000), "Medium"),
    });
    lastTestEmail.set(user.id, Date.now());
    return { ok: true, recipient: user.email };
  } catch (error) {
    console.error("Test reminder email failed", error);
    throw new ReminderDeliveryError("Email delivery failed. Check your App Password and outgoing SMTP access in the server logs.", 502);
  }
}

/** Claim each task before sending so overlapping cron/manual runs cannot duplicate it. */
export async function runReminderJob({ userId }: { userId?: string } = {}): Promise<ReminderJobResult> {
  const config = mailConfig();
  if (!config) {
    return { sent: 0, failed: 0, skipped: "Email delivery is not configured. Add GMAIL_USER and GMAIL_APP_PASSWORD (or SMTP settings)." };
  }

  const candidates = await db.select().from(tasks).where(and(
    eq(tasks.isCompleted, false),
    eq(tasks.reminderSent, false),
    isNotNull(tasks.dueDate),
    notIlike(tasks.userEmail, "%@example.invalid"),
    sql`${tasks.dueDate} - (${tasks.reminderOffsetHours} * interval '1 hour') <= now()`,
    userId ? eq(tasks.userId, userId) : undefined,
  )).orderBy(tasks.dueDate).limit(100);

  let sent = 0;
  let failed = 0;
  for (const task of candidates) {
    if (!task.dueDate || task.userEmail.endsWith(".invalid")) continue;
    const [claimed] = await db.update(tasks).set({ reminderSent: true })
      .where(and(eq(tasks.id, task.id), eq(tasks.reminderSent, false), eq(tasks.isCompleted, false)))
      .returning({ id: tasks.id });
    if (!claimed) continue;

    try {
      await config.transport.sendMail({
        from: `"dayflow reminders" <${config.sender}>`,
        to: task.userEmail,
        subject: `A reminder for you: ${task.title}`,
        text: `Your task "${task.title}" is due ${task.dueDate.toUTCString()}. Open dayflow to see your tasks.`,
        html: reminderEmail(task.title, task.description, task.dueDate, task.priority),
      });
      sent++;
    } catch (error) {
      failed++;
      console.error(`Reminder delivery failed for task ${task.id}`, error);
      await db.update(tasks).set({ reminderSent: false }).where(eq(tasks.id, task.id));
    }
  }
  return { sent, failed, checked: candidates.length };
}
