"use client";

import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BellRing,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  Mail,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { ReminderStatus } from "@/lib/types";

export function RemindersView({
  status,
  loading,
  busy,
  onTest,
  onCheck,
  onCreateAccount,
}: {
  status: ReminderStatus | null;
  loading: boolean;
  busy: "test" | "check" | null;
  onTest: () => void;
  onCheck: () => void;
  onCreateAccount: () => void;
}) {
  const canSend = Boolean(status?.configured && !status?.isDemo);
  const nextCheck = status?.nextCheck
    ? new Date(status.nextCheck).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    : "—";

  return (
    <div>
      <div className="page-heading">
        <div>
          <div className="heading-eyebrow"><span /> STAY A STEP AHEAD</div>
          <h1>Email reminders</h1>
          <p>Friendly nudges for the things you don&apos;t want to forget.</p>
        </div>
        <Link href="/dashboard/tasks" className="button-primary new-task-button"><CalendarDays size={17} /> View tasks</Link>
      </div>

      {loading && !status ? (
        <div className="panel p-8 text-sm text-[var(--muted)]"><Loader2 size={20} className="mr-2 inline animate-spin" /> Checking reminder setup...</div>
      ) : (
        <>
          {status?.isDemo && (
            <div className="mb-4 flex flex-col gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-900 sm:flex-row sm:items-center sm:justify-between dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200">
              <div className="flex items-start gap-3"><AlertCircle size={21} className="mt-0.5 shrink-0" /><div><strong className="text-sm">Demo accounts cannot receive real email</strong><p className="mt-1 text-xs leading-5 opacity-80">Your demo uses a non-deliverable address. Create an account with your real email to receive reminders.</p></div></div>
              <button type="button" onClick={onCreateAccount} className="shrink-0 rounded-lg bg-amber-900 px-4 py-2 text-xs font-bold text-white hover:bg-amber-800 dark:bg-amber-200 dark:text-amber-950">Create account</button>
            </div>
          )}

          {!status?.configured ? (
            <section className="panel mb-5 overflow-hidden border-amber-200 dark:border-amber-900/50">
              <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-start">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"><Mail size={22} /></span>
                <div><span className="text-[10px] font-extrabold tracking-[.14em] text-amber-600">DELIVERY NEEDS SETUP</span><h2 className="mt-1 text-lg font-bold text-[var(--text)]">No email sender is connected yet</h2><p className="mt-2 max-w-2xl text-xs leading-6 text-[var(--muted)]">Tasks and reminder times are saved, but this server has no Gmail credentials. Real emails cannot be sent until a sender is configured. Reminders will remain unsent so they can be retried later.</p></div>
              </div>
              <div className="border-t border-[var(--border)] bg-[var(--surface-soft)] px-6 py-5 sm:pl-[92px]">
                <p className="mb-3 text-xs font-bold text-[var(--text)]">To enable Gmail reminders</p>
                <ol className="space-y-2 text-xs leading-5 text-[var(--muted)]"><li>1. Turn on 2-Step Verification in your Google Account and create a Mail App Password.</li><li>2. Set <code className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[var(--accent)]">GMAIL_USER</code> and <code className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[var(--accent)]">GMAIL_APP_PASSWORD</code> in the server environment.</li><li>3. Restart the server, then return here and send a test email.</li></ol>
                <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[var(--accent)] hover:underline">Google App Passwords <ArrowUpRight size={14} /></a>
              </div>
            </section>
          ) : (
            <section className="panel mb-5 flex items-start gap-4 p-6"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-600"><CheckCircle2 size={23} /></span><div><span className="text-[10px] font-extrabold tracking-[.14em] text-emerald-600">SENDER CONNECTED</span><h2 className="mt-1 text-lg font-bold">{status.provider} credentials are configured</h2><p className="mt-2 text-xs leading-5 text-[var(--muted)]">Sending from <strong className="text-[var(--text)]">{status.sender}</strong>. Send a test email below to confirm delivery and check your spam folder too.</p></div></section>
          )}

          <div className="mb-5 grid gap-4 sm:grid-cols-3">
            <div className="panel p-5"><div className="mb-4 grid h-9 w-9 place-items-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]"><BellRing size={19} /></div><strong className="block text-2xl font-bold">{status?.ready ?? 0}</strong><span className="mt-1 block text-xs font-bold">Ready to remind</span><p className="mt-2 text-[11px] text-[var(--muted)]">Trigger time has passed</p></div>
            <div className="panel p-5"><div className="mb-4 grid h-9 w-9 place-items-center rounded-lg bg-orange-100 text-orange-500"><Clock3 size={19} /></div><strong className="block text-2xl font-bold">{status?.pending ?? 0}</strong><span className="mt-1 block text-xs font-bold">Awaiting reminder</span><p className="mt-2 text-[11px] text-[var(--muted)]">Incomplete tasks with due dates</p></div>
            <div className="panel p-5"><div className="mb-4 grid h-9 w-9 place-items-center rounded-lg bg-emerald-100 text-emerald-600"><CheckCircle2 size={19} /></div><strong className="block text-2xl font-bold">{status?.sent ?? 0}</strong><span className="mt-1 block text-xs font-bold">Emails sent</span><p className="mt-2 text-[11px] text-[var(--muted)]">Marked after successful delivery</p></div>
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.15fr_.85fr]">
            <section className="panel p-6"><div className="mb-5 flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]"><Sparkles size={17} /></span><h2 className="text-base font-bold">How reminders work</h2></div><div className="space-y-5"><div className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--accent-soft)] text-[11px] font-bold text-[var(--accent)]">1</span><div><strong className="text-xs">Choose a due date</strong><p className="mt-1 text-[11px] leading-5 text-[var(--muted)]">In any task, pick a due date and 1, 24 or 48 hours before it for your reminder.</p></div></div><div className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--accent-soft)] text-[11px] font-bold text-[var(--accent)]">2</span><div><strong className="text-xs">We check every 15 minutes</strong><p className="mt-1 text-[11px] leading-5 text-[var(--muted)]">{status?.schedulerEnabled ? `Next scheduled check around ${nextCheck}.` : "The internal scheduler is disabled; use an external cron service."} A persistent server or external cron is needed for automatic delivery.</p></div></div><div className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--accent-soft)] text-[11px] font-bold text-[var(--accent)]">3</span><div><strong className="text-xs">Only once, to your email</strong><p className="mt-1 text-[11px] leading-5 text-[var(--muted)]">Incomplete tasks are sent to your registered address. Failed deliveries stay eligible for retry.</p></div></div></div></section>
            <section className="panel p-6"><div className="mb-5 flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]"><ShieldCheck size={17} /></span><h2 className="text-base font-bold">Delivery controls</h2></div><p className="text-[11px] text-[var(--muted)]">Reminders go to</p><div className="mt-2 flex items-center gap-2 break-all rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-3 text-xs font-semibold"><Mail size={16} className="shrink-0 text-[var(--accent)]" />{status?.isDemo ? "Demo workspace (no real inbox)" : status?.recipient ?? "—"}</div><button type="button" onClick={onTest} disabled={!canSend || busy !== null} className="button-primary mt-5 w-full"><span className="flex items-center gap-2">{busy === "test" ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Send a test email</span><ArrowRight size={16} /></button><button type="button" onClick={onCheck} disabled={!canSend || busy !== null} className="button-neutral mt-2 flex w-full items-center justify-center gap-2">{busy === "check" ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} Check due reminders now</button>{!canSend && <p className="mt-3 text-[11px] leading-5 text-amber-600">{status?.isDemo ? "Use a real account email to test delivery." : "Configure a sender to enable these controls."}</p>}</section>
          </div>
        </>
      )}
    </div>
  );
}
