/**
 * Run reminders every 15 minutes on a persistent Node.js server. On serverless
 * deployments also schedule the protected /api/cron/reminders endpoint.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.ENABLE_CRON === "false") return;

  const globalCron = globalThis as typeof globalThis & { __dayflowCronStarted?: boolean };
  if (globalCron.__dayflowCronStarted) return;
  globalCron.__dayflowCronStarted = true;

  const cron = (await import("node-cron")).default;
  const { runReminderJob } = await import("@/lib/reminders");
  const run = async () => {
    try {
      await runReminderJob();
    } catch (error) {
      console.error("Scheduled reminder job failed", error);
    }
  };

  cron.schedule("*/15 * * * *", run, {
    name: "dayflow-email-reminders",
    timezone: "UTC",
    noOverlap: true,
  });

  // Catch up on reminders that became due while this server was offline.
  const initialRun = setTimeout(() => { void run(); }, 5_000);
  initialRun.unref?.();
}
