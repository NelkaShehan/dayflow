"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Mail,
  Menu,
  Moon,
  Plus,
  Search,
  Settings2,
  Sun,
  X,
  ListTodo,
  BriefcaseBusiness,
  UserRound,
  GraduationCap,
  ShoppingBag,
} from "lucide-react";
import { TaskModal } from "@/components/dashboard/task-modal";
import { CompactTimer, usePomodoro } from "@/components/dashboard/pomodoro";
import { AnalyticsView, BoardView, FocusView, OverviewView, TaskListView } from "@/components/dashboard/views";
import { RemindersView } from "@/components/dashboard/reminders-view";
import { MobileAppNavigation } from "@/components/dashboard/mobile-app-navigation";
import type { Analytics, Category, DashboardView, ReminderJobResult, ReminderStatus, SessionUser, Task, TaskInput, TaskStatus } from "@/lib/types";
import { authHeaders, clearFallbackSession, readFallbackToken, workspaceRequest, WorkspaceRequestError } from "@/lib/client-auth";

const navigation = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, view: "overview" },
  { label: "My Tasks", href: "/dashboard/tasks", icon: ListTodo, view: "tasks" },
  { label: "Kanban Board", href: "/dashboard/board", icon: LayoutGrid, view: "board" },
  { label: "Analytics", href: "/dashboard/analytics", icon: BarChart3, view: "analytics" },
  { label: "Email Reminders", href: "/dashboard/reminders", icon: Mail, view: "reminders" },
  { label: "Focus Timer", href: "/dashboard/focus", icon: Clock3, view: "focus" },
] as const;

const categories = [
  { name: "Work", icon: BriefcaseBusiness, color: "category-work" },
  { name: "Personal", icon: UserRound, color: "category-personal" },
  { name: "Study", icon: GraduationCap, color: "category-study" },
  { name: "Shopping", icon: ShoppingBag, color: "category-shopping" },
] as const;

export function DashboardApp({
  user,
  view,
  initialCategory,
}: {
  user: SessionUser;
  view: DashboardView;
  initialCategory: Category | "All";
}) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [toast, setToast] = useState("");
  const [reminderStatus, setReminderStatus] = useState<ReminderStatus | null>(null);
  const [reminderLoading, setReminderLoading] = useState(false);
  const [reminderBusy, setReminderBusy] = useState<"test" | "check" | null>(null);
  const [darkMode, setDarkMode] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const router = useRouter();
  const timer = usePomodoro();

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setDarkMode(document.documentElement.classList.contains("dark"));
      setSearch(new URLSearchParams(window.location.search).get("q") ?? "");
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(timeout);
  }, [toast]);

  const refresh = useCallback(async () => {
    if (readFallbackToken()) {
      try {
        const snapshot = await workspaceRequest<{ tasks: Task[]; analytics: Analytics }>("snapshot");
        setTasks(snapshot.tasks);
        setAnalytics(snapshot.analytics);
        setLoadError("");
        return;
      } catch (error) {
        if (error instanceof WorkspaceRequestError && error.status === 401) {
          clearFallbackSession();
          throw new Error("Your session expired. Refresh the page to start a new workspace.");
        }
        throw error;
      }
    }

    const [taskResponse, analyticsResponse] = await Promise.all([
      fetch("/api/tasks", { cache: "no-store", headers: authHeaders() }),
      fetch("/api/analytics", { cache: "no-store", headers: authHeaders() }),
    ]);
    if (taskResponse.status === 401 || analyticsResponse.status === 401) {
      throw new Error("Could not load your session. Refresh the page to reconnect.");
    }
    if (!taskResponse.ok || !analyticsResponse.ok) throw new Error("Could not load your workspace. Please try again.");
    const taskData = await taskResponse.json();
    const analyticsData = await analyticsResponse.json();
    setTasks(taskData.tasks);
    setAnalytics(analyticsData.analytics);
    setLoadError("");
  }, []);

  useEffect(() => {
    let active = true;
    const frame = window.requestAnimationFrame(() => {
      void refresh()
        .catch((error) => { if (active) setLoadError(error instanceof Error ? error.message : "Could not load workspace"); })
        .finally(() => { if (active) setLoading(false); });
    });
    return () => { active = false; window.cancelAnimationFrame(frame); };
  }, [refresh]);

  const loadReminderStatus = useCallback(async () => {
    if (readFallbackToken()) {
      const result = await workspaceRequest<{ status: ReminderStatus }>("reminderStatus");
      setReminderStatus(result.status);
      return;
    }
    const response = await fetch("/api/reminders", { cache: "no-store" });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Could not load reminder status");
    setReminderStatus(result.status);
  }, []);

  useEffect(() => {
    if (view !== "reminders") return;
    let active = true;
    const frame = window.requestAnimationFrame(() => {
      setReminderLoading(true);
      void loadReminderStatus()
        .catch((error) => { if (active) setToast(error instanceof Error ? error.message : "Could not load reminders"); })
        .finally(() => { if (active) setReminderLoading(false); });
    });
    return () => { active = false; window.cancelAnimationFrame(frame); };
  }, [view, loadReminderStatus]);

  async function saveTask(input: TaskInput) {
    const editing = editingTask;
    if (readFallbackToken()) {
      await workspaceRequest(editing ? "update" : "create", { id: editing?.id, input });
    } else {
      const response = await fetch(editing ? `/api/tasks/${editing.id}` : "/api/tasks", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify(input),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save this task");
    }
    await refresh();
    setModalOpen(false);
    setEditingTask(null);
    setToast(editing ? "Task updated successfully" : "New task added to your day");
  }

  async function patchTask(id: string, update: Partial<TaskInput> & { isCompleted?: boolean }) {
    const previous = tasks;
    setTasks((current) => current.map((task) => {
      if (task.id !== id) return task;
      const status = update.isCompleted !== undefined
        ? update.isCompleted ? "Done" : task.status === "Done" ? "To-Do" : task.status
        : update.status ?? task.status;
      return {
        ...task,
        ...update,
        status,
        isCompleted: update.isCompleted ?? (update.status !== undefined ? update.status === "Done" : task.isCompleted),
        completedAt: status === "Done" ? task.completedAt ?? new Date().toISOString() : null,
      };
    }));
    try {
      if (readFallbackToken()) {
        await workspaceRequest("update", { id, input: update });
      } else {
        const response = await fetch(`/api/tasks/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify(update),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not update this task");
      }
      await refresh();
    } catch (error) {
      setTasks(previous);
      setToast(error instanceof Error ? error.message : "Could not update task");
    }
  }

  async function deleteTask(task: Task) {
    if (!window.confirm(`Delete "${task.title}"? This cannot be undone.`)) return;
    try {
      if (readFallbackToken()) {
        await workspaceRequest("delete", { id: task.id });
      } else {
        const response = await fetch(`/api/tasks/${task.id}`, { method: "DELETE", headers: authHeaders() });
        if (!response.ok) throw new Error("Could not delete this task");
      }
      setModalOpen(false);
      setEditingTask(null);
      await refresh();
      setToast("Task deleted");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not delete this task");
    }
  }

  function openCreate() {
    setEditingTask(null);
    setModalOpen(true);
  }

  function openEdit(task: Task) {
    setEditingTask(task);
    setModalOpen(true);
  }

  function toggleTheme() {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("dayflow-theme", next ? "dark" : "light");
  }

  async function reminderAction(action: "test" | "check") {
    setReminderBusy(action);
    try {
      let result: Partial<ReminderJobResult> & { ok?: boolean; recipient?: string };
      if (readFallbackToken()) {
        result = await workspaceRequest(action === "test" ? "testReminder" : "checkReminders");
      } else {
        const response = await fetch("/api/reminders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "Reminder request failed");
        result = data;
      }
      if (result.skipped) setToast(result.skipped);
      else if (action === "test") setToast(`Test email sent to ${user.email}. Check your inbox and spam folder.`);
      else if (result.failed) setToast(`${result.sent ?? 0} sent, ${result.failed} failed. Check server mail settings.`);
      else setToast(result.sent ? `${result.sent} reminder email${result.sent === 1 ? "" : "s"} sent.` : "No due reminders to send right now.");
      await loadReminderStatus();
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not send reminder email");
    } finally {
      setReminderBusy(null);
    }
  }

  async function logout(destination: "/login" | "/register" = "/login") {
    await fetch("/api/auth/logout", { method: "POST", headers: authHeaders() });
    clearFallbackSession();
    // Clear all client-side workspace state on sign-out.
    window.location.assign(destination);
  }

  function searchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" && view !== "tasks") {
      router.push(`/dashboard/tasks?q=${encodeURIComponent(search)}`);
    }
  }

  const actions = {
    tasks,
    analytics,
    loading,
    onNew: openCreate,
    onEdit: openEdit,
    onToggle: (task: Task) => patchTask(task.id, { isCompleted: !task.isCompleted }),
    onSubtaskToggle: (task: Task, subtaskId: string) => patchTask(task.id, {
      subtasks: task.subtasks.map((subtask) => subtask.id === subtaskId ? { ...subtask, isCompleted: !subtask.isCompleted } : subtask),
    }),
    onDelete: deleteTask,
    onMove: (id: string, status: TaskStatus) => patchTask(id, { status }),
  };

  return (
    <div className="workspace">
      {mobileNavOpen && <button type="button" className="sidebar-backdrop" aria-label="Close menu" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`workspace-sidebar ${mobileNavOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand-row">
          <div className="sidebar-brand-copy">
            <Link href="/dashboard" className="brand-lockup dashboard-brand" onClick={() => setMobileNavOpen(false)}><span className="brand-mark"><Check size={19} strokeWidth={3.1} /></span><span>dayflow<span className="brand-dot">.</span></span></Link>
            <span className="sidebar-brand-caption">YOUR DAY, IN FLOW</span>
          </div>
          <button className="mobile-close icon-button" type="button" aria-label="Close menu" onClick={() => setMobileNavOpen(false)}><X size={20} /></button>
        </div>
        <div className="workspace-switcher"><span className="workspace-switcher-icon">{user.name.charAt(0).toUpperCase()}</span><span><strong>My Workspace</strong><small>Personal space</small></span><ChevronDown size={16} /></div>
        <nav className="sidebar-navigation" aria-label="Dashboard navigation">
          <div className="sidebar-label">WORKSPACE</div>
          {navigation.map(({ label, href, icon: Icon, view: itemView }) => <Link key={href} href={href} aria-current={view === itemView ? "page" : undefined} onClick={() => setMobileNavOpen(false)} className={`sidebar-link ${view === itemView ? "active" : ""}`}><span className="sidebar-nav-icon"><Icon size={17} strokeWidth={view === itemView ? 2.3 : 1.9} /></span><span>{label}</span>{view === itemView && <span className="sidebar-active-dot" />}</Link>)}
          <div className="sidebar-label sidebar-label-categories">CATEGORIES <Link href="/dashboard/tasks" aria-label="All categories"><Plus size={16} /></Link></div>
          {categories.map(({ name, icon: Icon, color }) => <Link key={name} href={`/dashboard/tasks?category=${name}`} onClick={() => setMobileNavOpen(false)} className={`sidebar-link category-link ${view === "tasks" && initialCategory === name ? "category-selected" : ""}`}><span className={`category-icon ${color}`}><Icon size={15} /></span><span>{name}</span></Link>)}
        </nav>
        <div className="sidebar-spacer" />
        <CompactTimer timer={timer} />
        <div className="sidebar-user">
          <div className="user-avatar">{user.name.split(" ").map((part) => part.charAt(0)).slice(0, 2).join("").toUpperCase()}</div>
          <div className="sidebar-user-copy"><strong>{user.name}</strong><small>{user.email.endsWith(".invalid") ? "Demo workspace" : user.email}</small></div>
          <button type="button" onClick={() => { void logout(); }} title="Log out" aria-label="Log out" className="sidebar-logout"><LogOut size={17} /></button>
        </div>
      </aside>

      <div className="workspace-main">
        <header className="workspace-topbar">
          <div className="topbar-left"><button type="button" className="mobile-menu icon-button" aria-label="Open menu" onClick={() => { setMobileSearchOpen(false); setMobileNavOpen(true); }}><Menu size={21} /></button><span className="topbar-breadcrumb">My Workspace</span><ChevronRight size={15} className="breadcrumb-chevron" /><strong>{navigation.find((item) => item.view === view)?.label}</strong></div>
          <div className="topbar-right"><button type="button" className="topbar-icon-button mobile-search-button" aria-label="Search tasks" onClick={() => { setMobileSearchOpen(true); router.push("/dashboard/tasks"); }}><Search size={19} /></button><span className="topbar-day-chip"><CalendarDays size={14} /> Today</span><div className="topbar-search"><Search size={17} /><input aria-label="Search tasks" placeholder="Search tasks..." value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={searchKeyDown} /><kbd>↵</kbd></div><button type="button" onClick={toggleTheme} className="topbar-icon-button" aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"} title={darkMode ? "Light mode" : "Dark mode"}>{darkMode ? <Sun size={19} /> : <Moon size={19} />}</button><Link href="/dashboard/tasks" className="topbar-icon-button topbar-notification" aria-label="View tasks"><Bell size={19} /><i /></Link><div className="topbar-avatar">{user.name.charAt(0).toUpperCase()}</div></div>
        </header>
        {mobileSearchOpen && <div className="mobile-search-panel" role="search"><Search size={19} /><input autoFocus aria-label="Search your tasks" placeholder="Search your tasks..." value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape" || event.key === "Enter") setMobileSearchOpen(false); }} /><button type="button" aria-label="Close search" onClick={() => setMobileSearchOpen(false)}><X size={19} /></button></div>}
        <main className="workspace-content">
          {loadError && <div className="workspace-error"><CircleHelp size={18} /> {loadError} <button onClick={() => { setLoading(true); refresh().catch(() => setLoadError("Could not load workspace")).finally(() => setLoading(false)); }}>Try again</button></div>}
          {view === "overview" && <OverviewView {...actions} user={user} />}
          {view === "tasks" && <TaskListView key={initialCategory} {...actions} search={search} onSearchChange={setSearch} initialCategory={initialCategory} />}
          {view === "board" && <BoardView {...actions} />}
          {view === "analytics" && <AnalyticsView {...actions} />}
          {view === "focus" && <FocusView {...actions} timer={timer} />}
          {view === "reminders" && <RemindersView status={reminderStatus} loading={reminderLoading} busy={reminderBusy} onTest={() => { void reminderAction("test"); }} onCheck={() => { void reminderAction("check"); }} onCreateAccount={() => { void logout("/register"); }} />}
        </main>
      </div>

      <MobileAppNavigation view={view} user={user} darkMode={darkMode} onNew={openCreate} onTheme={toggleTheme} onLogout={() => { void logout(); }} onNavigate={() => setMobileSearchOpen(false)} />
      {modalOpen && <TaskModal task={editingTask} recipientEmail={user.email} onClose={() => { setModalOpen(false); setEditingTask(null); }} onSave={saveTask} onDelete={editingTask ? () => deleteTask(editingTask) : undefined} />}
      {toast && <div className="toast-message" role="status"><Check size={17} />{toast}<button type="button" onClick={() => setToast("")} aria-label="Dismiss notification"><X size={15} /></button></div>}
    </div>
  );
}
