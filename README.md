# dayflow

A full-stack productivity workspace with secure sign-in, tasks and subtasks, a drag-and-drop Kanban board, analytics, email reminders, a Pomodoro timer, and persistent light/dark mode.

> This project uses the provided **Next.js App Router + PostgreSQL/Drizzle** scaffold. The React UI and Node.js route handlers provide the product features without separate Vite/Express/MongoDB processes.

## 1. Install and configure

```bash
npm install
cp .env.example .env
```

Set `DATABASE_URL` to your PostgreSQL connection string. For production, also set `JWT_SECRET` to a random string of at least 32 characters (for example, `openssl rand -hex 48`). If `JWT_SECRET` is omitted, the app creates a cryptographically random signing key once in the `app_secrets` PostgreSQL table so preview sessions still survive server restarts. Never commit real secrets.

Apply the schema and start the app:

```bash
npx drizzle-kit push
npm run dev
```

Open `http://localhost:3000`. Click **Dashboard** to immediately enter your own isolated demo workspace. Visiting `/dashboard` directly while signed out also creates a private demo session automatically; this is not a shared account. Use **Get started** to register a permanent account or **Log in** to continue one. The navbar's Dashboard button uses a regular form POST; it also works without JavaScript when cookies are available.

## 2. Features and routes

- `/dashboard` — overview, today's focus, KPIs, completion chart, weekly activity.
- `/dashboard/tasks` — title search, status/category/priority filters, full task CRUD, and nested subtasks.
- `/dashboard/board` — To-Do / In Progress / Done columns with drag-and-drop status updates.
- `/dashboard/analytics` — server-side SQL aggregate analytics for totals, 7-day completions, priorities, and categories.
- `/dashboard/focus` — 25-minute focus / 5-minute break timer. The sidebar timer and theme preference persist in browser storage.
- `GET/POST /api/tasks`, `GET/PATCH/DELETE /api/tasks/:id` — authenticated and scoped to the session owner.
- `GET /api/analytics` — authenticated per-user aggregates.
- `POST /api/workspace` — signed-token dashboard snapshot and task CRUD for embedded previews; the token travels in the JSON request body, never in a URL or proxy-stripped auth header.
- `POST /api/auth/register`, `/login`, `/logout`, `/demo`, `/demo/enter` — bcrypt password hashing and signed JWT. Normal browsers use an HTTP-only, SameSite cookie; embedded previews keep a tab-scoped token in `sessionStorage`.

The dashboard uses a shared App Router layout, so switching between sidebar views keeps the workspace, session, and timer mounted instead of flashing the sign-in gateway again. Task due dates are stored as timezone-aware timestamps. The creation form lets you choose a 1-hour, 24-hour, or 48-hour reminder offset. Status and completion timestamps stay in sync when tasks are completed or moved on the board.

## 3. Email reminders

**Real email requires a configured sender.** Set `GMAIL_USER` and `GMAIL_APP_PASSWORD` in the server environment. The latter is a 16-character Gmail **App Password** created after enabling 2-Step Verification, not your normal account password. Restart the server after adding the values. Alternatively configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM` (and `SMTP_USER`/`SMTP_PASSWORD` when your SMTP server requires authentication). Never put these credentials in client code.

Open **Dashboard → Email Reminders** to see whether delivery is configured, which address receives mail, how many tasks are ready, and the next check time. With a real account and configured sender, use **Send a test email** to verify SMTP delivery and **Check due reminders now** to run a manual check. Also check your spam folder. Demo accounts use intentionally undeliverable `.invalid` addresses, so register with a real email for actual delivery.

On a persistent Node.js server, `node-cron` runs every 15 minutes by default and checks missed reminders shortly after startup; set `ENABLE_CRON=false` only to disable it. The worker sends incomplete, unsent tasks when `dueDate - reminderOffsetHours <= now()`, claims each task atomically, and resets failed deliveries for retry. For serverless deployments, schedule `GET /api/cron/reminders` every 15 minutes with `Authorization: Bearer <CRON_SECRET>` and set a separate random `CRON_SECRET`.

If no mail credentials are configured, the UI shows the missing setup and the worker leaves reminders unsent. No external email can be delivered until a real SMTP/Gmail sender is provided.

## 4. Use it like a phone app

On phones the dashboard has a thumb-friendly bottom bar (Home, Tasks, Board, Focus, More), a floating add-task button, touch-sized task rows, mobile search, and swipeable Kanban columns. **More** contains analytics, reminders, categories, appearance, and account controls. Safe-area spacing supports modern phones with a home indicator.

Dayflow is an installable **Progressive Web App** (PWA), not a native App Store binary. Open `/install` over HTTPS from the landing page or the mobile **More → Install app** menu. If it is inside an embedded preview, use **Open in browser** first: install prompts cannot open inside an iframe. On Android, tap **Install Dayflow** or Chrome's **⋮ → Install app**. On iPhone, open it in Safari and use **Share → Add to Home Screen → Open as Web App → Add**. From a desktop browser, scan the QR code on `/install` with your phone. Installed mode opens without the browser's address bar. Use a stable HTTPS domain for a permanent install; preview URLs can change. The service worker caches only public assets and an offline fallback page; private tasks and API responses are never cached, so editing tasks still needs a connection.

## 5. Make Dayflow publicly accessible on a phone

The platform's E2B preview URL can be **private**: requests from a normal phone browser return `403` because the E2B proxy requires an `e2b-traffic-access-token` request header. This happens *before* the request reaches Next.js, so changing application routes, cookies, or CORS settings cannot make that URL public. Do not place the traffic token in a public URL or in client code.

For a permanent installable phone app, deploy to a public HTTPS host. Follow the [click-by-click GitHub → Render → phone guide](DEPLOY.md). This repository includes `render.yaml` for an always-on Render web service plus managed PostgreSQL (review the paid resource pricing in Render before deploying):

1. Push this project to a Git repository. `.gitignore` excludes `.env` and build artifacts; verify that secrets were never committed previously.
2. In Render, choose **New → Blueprint** and connect the repository. Review the web/database resources and deploy. The Blueprint creates `DATABASE_URL`, generates `JWT_SECRET`, applies the Drizzle schema before deploy, and starts the 15-minute reminder worker.
3. Render will provide a public `https://...onrender.com` address. Check its `/api/health` endpoint, then open **that public address** on your phone and visit `/install` to add Dayflow to your home screen.
4. Add `GMAIL_USER` and `GMAIL_APP_PASSWORD` in Render's server environment if real email reminders are needed. Register with a real email address; demo data in this private sandbox is not automatically copied to the new database.

If you own the E2B project and only need a temporary public preview, E2B Console → Project General → Sandboxes → **Allow public traffic by default** affects **newly created** sandboxes only. Public sandbox traffic can expose other sandbox ports too, so a dedicated public host is preferable for an app you share.

## 6. Verify

```bash
npx next typegen
npm exec tsc -- --noEmit --pretty false
npm run build
```

Quick manual checks: click **Dashboard** while signed out (it should create a private demo and enter the overview), visit `/dashboard` directly in a fresh browser (it should do the same), use the sidebar to visit every dashboard view, create and edit a task, toggle a subtask, drag a card between columns, confirm analytics update, and try the light/dark toggle and focus timer. Tasks cannot be read or changed by another account.
