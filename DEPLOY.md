# Dayflow: GitHub → public HTTPS link → phone install

The sandbox preview is private and returns 403 outside its hosting platform. A phone browser cannot add the required E2B traffic-token header. **Do not share that token.** Deploy this repository to a public HTTPS host instead. The included `render.yaml` provisions a Render web service and PostgreSQL database; review the paid resources before confirming deployment.

## Step 1 — Get the project on your computer

Export/download the entire Dayflow project from your coding platform and extract it to a folder such as `dayflow`. The folder must contain `src/`, `public/`, `package.json`, `package-lock.json`, `render.yaml`, and `.gitignore`. Do not copy your local `.env` into a public repository.

Install Git on your computer if you do not already have it. Open a terminal **inside the `dayflow` folder**.

## Step 2 — Create an empty GitHub repository

1. Sign in at [github.com](https://github.com).
2. Open [github.com/new](https://github.com/new).
3. Name the repository `dayflow`. Private is fine; Render can connect to a private repository after you authorize it.
4. **Do not** check “Add a README”, “Add .gitignore”, or “Choose a license” because the project already has files.
5. Click **Create repository**. Keep the repository page open and note your GitHub username.

## Step 3 — Push Dayflow to GitHub

Run these commands from the extracted project folder, replacing `YOUR_USERNAME` in the remote URL with your GitHub username:

```bash
git init
git add .
git status --short
git commit -m "Initial Dayflow app"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/dayflow.git
git push -u origin main
```

**Before committing**, confirm `git status --short` does **not** list `.env`, `node_modules/`, or `.next/`. `.gitignore` excludes them. If `.env` was committed in an older repository, remove it from Git tracking and rotate any exposed secrets. GitHub may open a browser sign-in window; account passwords are not accepted as Git CLI passwords.

Prefer a visual tool? In **GitHub Desktop**, choose **File → Add local repository** (or **Create a repository here**), then **Publish repository**. Confirm the same ignored files before publishing.

Refresh your GitHub repository page. You should now see the source files and `render.yaml`.

## Step 4 — Deploy the public app on Render

1. Sign in at [dashboard.render.com](https://dashboard.render.com) and connect your GitHub account.
2. Select **New → Blueprint**, choose the `dayflow` repository, and use its `render.yaml`.
3. Review the web-service and database pricing, then confirm deployment. The Blueprint creates PostgreSQL, injects `DATABASE_URL`, generates `JWT_SECRET`, applies the Drizzle schema before starting, and runs the 15-minute reminder scheduler on an always-on web service.
4. Wait until the `dayflow-web` service says **Live**. In its Render dashboard, copy the exact public URL shown there (for example, `https://dayflow-web-xxxx.onrender.com`; your URL will differ).
5. Open `YOUR_RENDER_URL/api/health` in a browser. It should respond with `{"ok":true}`. If it does not, check the Render service logs before continuing.

Real reminder emails additionally require `GMAIL_USER` and `GMAIL_APP_PASSWORD` in the **Render service environment**, not in GitHub. Demo accounts use fake email addresses and cannot receive mail. Your sandbox's existing tasks are not automatically copied into the new Render database.

## Step 5 — Open and install on your phone

1. Send the **Render public URL** (not the private `e2b.app` preview URL) to your phone.
2. Open `YOUR_RENDER_URL/install` directly in **Chrome on Android** or **Safari on iPhone**. Avoid WhatsApp/Instagram in-app browsers and embedded preview frames.
3. **Android:** Tap **Install Dayflow**, or use Chrome **⋮ → Install app → Install**.
4. **iPhone:** Tap **Share → Add to Home Screen**, keep **Open as Web App** enabled, then tap **Add**.
5. Tap the Dayflow home-screen icon. Register with a real email or sign in to an existing account on this new deployment.

If installation is unavailable, verify that the URL starts with `https://`, opens as a top-level browser tab, and that `YOUR_RENDER_URL/manifest.webmanifest` and the app icons load. A stable public HTTPS URL is required for a lasting install; temporary sandbox preview URLs change or remain access-restricted.
