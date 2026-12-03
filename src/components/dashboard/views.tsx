"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { DragDropContext, Draggable, Droppable, type DropResult } from "@hello-pangea/dnd";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock3,
  GraduationCap,
  GripVertical,
  LayoutGrid,
  ListTodo,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  UserRound,
  Zap,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { FocusTimer, type PomodoroController } from "@/components/dashboard/pomodoro";
import { dueLabel, formatDate, greeting, isOverdue } from "@/lib/format";
import { CATEGORIES, PRIORITIES, STATUSES, type Analytics, type Category, type Priority, type SessionUser, type Task, type TaskStatus } from "@/lib/types";

type ViewActions = {
  tasks: Task[];
  analytics: Analytics | null;
  loading: boolean;
  onNew: () => void;
  onEdit: (task: Task) => void;
  onToggle: (task: Task) => void;
  onSubtaskToggle: (task: Task, subtaskId: string) => void;
  onDelete: (task: Task) => void;
  onMove: (id: string, status: TaskStatus) => void;
};

const categoryIcons = { Work: BriefcaseBusiness, Personal: UserRound, Study: GraduationCap, Shopping: ShoppingBag };
const priorityColors = { High: "#f27b7b", Medium: "#f4b866", Low: "#72c9ab" };

function taskSort(a: Task, b: Task) {
  if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
  return (a.dueDate ? new Date(a.dueDate).getTime() : Infinity) - (b.dueDate ? new Date(b.dueDate).getTime() : Infinity);
}

function CategoryBadge({ category }: { category: Category }) {
  const Icon = categoryIcons[category];
  return <span className={`category-badge ${category.toLowerCase()}`}><Icon size={13} />{category}</span>;
}

function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={`priority-badge ${priority.toLowerCase()}`}><i />{priority}</span>;
}

function CompletionCheck({ completed, onClick, small = false }: { completed: boolean; onClick: () => void; small?: boolean }) {
  return <button type="button" onClick={onClick} aria-label={completed ? "Mark task incomplete" : "Complete task"} className={`completion-check ${completed ? "completed" : ""} ${small ? "small" : ""}`}>{completed && <Check size={small ? 12 : 15} strokeWidth={3} />}</button>;
}

function EmptyState({ title, description, onNew }: { title: string; description: string; onNew: () => void }) {
  return <div className="empty-state"><div className="empty-state-icon"><ListTodo size={27} /></div><h3>{title}</h3><p>{description}</p><button type="button" className="button-primary" onClick={onNew}><Plus size={17} /> Add a task</button></div>;
}

function SectionHead({ eyebrow, title, subtitle, onNew }: { eyebrow?: string; title: string; subtitle: string; onNew?: () => void }) {
  return <div className="page-heading"><div><div className="heading-eyebrow"><span />{eyebrow ?? "YOUR WORKSPACE"}</div><h1>{title}</h1><p>{subtitle}</p></div>{onNew && <button type="button" className="button-primary new-task-button" onClick={onNew}><Plus size={19} strokeWidth={2.5} /> New task</button>}</div>;
}

function StatCard({ title, value, note, icon, tone }: { title: string; value: number | string; note: string; icon: ReactNode; tone: string }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div className="stat-card-value">{value}</div><div className="stat-card-title">{title}</div><div className="stat-card-note">{note}</div><span className={`stat-card-accent ${tone}`} /></div>;
}

function WeeklyChart({ analytics, compact = false }: { analytics: Analytics | null; compact?: boolean }) {
  return <div className={compact ? "weekly-chart compact" : "weekly-chart"}><ResponsiveContainer width="100%" height="100%"><BarChart data={analytics?.weekly ?? []} margin={{ top: 12, right: 8, left: compact ? -30 : -20, bottom: 0 }} barCategoryGap="35%"><CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 5" /><XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11, fontWeight: 500 }} dy={12} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} width={36} /><Tooltip cursor={{ fill: "var(--accent-soft)", radius: 5 }} contentStyle={{ background: "var(--surface)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: 12, boxShadow: "0 12px 30px rgba(20,20,50,.08)" }} formatter={(value) => [`${value} completed`, "Tasks"]} /><Bar dataKey="completed" fill="var(--accent)" radius={[6, 6, 2, 2]} maxBarSize={compact ? 31 : 47} /></BarChart></ResponsiveContainer></div>;
}

function ProgressRing({ completed, pending, percent, large = false }: { completed: number; pending: number; percent: number; large?: boolean }) {
  const values = completed + pending ? [{ name: "Completed", value: completed }, { name: "Pending", value: pending }] : [{ name: "No tasks", value: 1 }];
  return <div className={`progress-ring ${large ? "large" : ""}`}><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={values} dataKey="value" cx="50%" cy="50%" innerRadius={large ? 75 : 67} outerRadius={large ? 93 : 84} startAngle={90} endAngle={-270} stroke="none" paddingAngle={completed && pending ? 3 : 0}>{values.map((entry, index) => <Cell key={entry.name} fill={completed + pending === 0 ? "var(--border)" : index === 0 ? "#775eea" : "var(--accent-soft)"} />)}</Pie></PieChart></ResponsiveContainer><div className="progress-ring-center"><strong>{percent}%</strong><span>completed</span></div></div>;
}

function FocusTask({ task, onToggle, onEdit }: { task: Task; onToggle: (task: Task) => void; onEdit: (task: Task) => void }) {
  return <div className="focus-task"><CompletionCheck completed={task.isCompleted} onClick={() => onToggle(task)} /><div className="focus-task-copy"><button type="button" onClick={() => onEdit(task)} className={task.isCompleted ? "task-finished" : ""}>{task.title}</button><span><CategoryBadge category={task.category} /><span className="dot-divider">·</span><span className={isOverdue(task.dueDate, task.isCompleted) ? "overdue-text" : ""}>{dueLabel(task.dueDate, task.isCompleted)}</span></span></div><PriorityBadge priority={task.priority} /></div>;
}

export function OverviewView({ user, tasks, analytics, loading, onNew, onEdit, onToggle }: ViewActions & { user: SessionUser }) {
  const summary = analytics?.summary ?? { total: 0, completed: 0, pending: 0, overdue: 0, completionRate: 0 };
  const focusTasks = [...tasks].filter((task) => !task.isCompleted).sort(taskSort).slice(0, 5);
  const firstName = user.name.split(" ")[0];
  const date = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" }).format(new Date());

  return <>
    <div className="overview-welcome">
      <div className="welcome-copy">
        <div className="heading-eyebrow"><span />{date.toUpperCase()}</div>
        <h1>{greeting()}, {firstName} <span className="welcome-sparkle">✳</span></h1>
        <p>Here&apos;s what&apos;s happening in your workspace today.</p>
        <span className="welcome-mini-note"><Sparkles size={14} /> A little progress today goes a long way.</span>
      </div>
      <div className="welcome-side">
        <div className="welcome-progress-chip">
          <span className="welcome-chip-ring" style={{ background: `conic-gradient(#a9efc7 ${loading ? 0 : summary.completionRate}%, rgba(255,255,255,.18) 0)` }}><span>{loading ? "—" : `${summary.completionRate}%`}</span></span>
          <span className="welcome-chip-copy"><small>YOUR MOMENTUM</small><strong>{loading ? "Getting ready..." : `${summary.completed} of ${summary.total} done`}</strong><small>Keep the good energy going</small></span>
        </div>
        <button type="button" className="button-primary new-task-button" onClick={onNew}><Plus size={19} strokeWidth={2.5} /> New task</button>
      </div>
    </div>
    <div className="stats-grid"><StatCard title="Total tasks" value={loading ? "—" : summary.total} note="Everything on your plate" icon={<ListTodo size={21} />} tone="purple" /><StatCard title="Completed" value={loading ? "—" : summary.completed} note="Keep up the good work!" icon={<CheckCircle2 size={21} />} tone="green" /><StatCard title="Pending" value={loading ? "—" : summary.pending} note="Little steps add up" icon={<Clock3 size={21} />} tone="orange" /><StatCard title="Overdue" value={loading ? "—" : summary.overdue} note={summary.overdue ? "Let's get back on track" : "You're all caught up"} icon={<AlertCircle size={21} />} tone="pink" /></div>

    <div className="overview-main-grid">
      <section className="panel today-panel"><div className="panel-heading"><div><div className="panel-kicker"><span className="small-purple-dot" /> STAY ON TRACK</div><h2>Today&apos;s focus</h2><p>A little progress goes a long way.</p></div><Link href="/dashboard/tasks" className="text-link">View all tasks <ArrowUpRight size={16} /></Link></div><div className="today-task-list">{loading ? <div className="loading-lines"><span /><span /><span /></div> : focusTasks.length ? focusTasks.map((task) => <FocusTask key={task.id} task={task} onToggle={onToggle} onEdit={onEdit} />) : <EmptyState title="A fresh start" description="Add a task and give your day some direction." onNew={onNew} />}</div>{focusTasks.length > 0 && <div className="panel-footer"><span><Sparkles size={15} /> One step at a time. You&apos;ve got this!</span><Link href="/dashboard/board">Open board <ArrowRight size={14} /></Link></div>}</section>
      <section className="panel momentum-panel"><div className="panel-heading"><div><div className="panel-kicker"><span className="small-purple-dot" /> YOUR MOMENTUM</div><h2>Task progress</h2><p>Look how far you&apos;ve come.</p></div><span className="panel-heading-icon"><TrendingUp size={20} /></span></div><ProgressRing completed={summary.completed} pending={summary.pending} percent={summary.completionRate} /><div className="momentum-legend"><div><span className="legend-dot completed" /><span>Completed</span><strong>{summary.completed}</strong></div><div><span className="legend-dot remaining" /><span>To go</span><strong>{summary.pending}</strong></div></div><div className="momentum-message"><Sparkles size={17} /><span>{summary.completed ? "Every completed task is a step forward. Keep going!" : "Your progress story starts with one task."}</span></div></section>
    </div>

    <div className="overview-bottom-grid"><section className="panel weekly-panel"><div className="panel-heading"><div><div className="panel-kicker"><span className="small-purple-dot" /> THE BIGGER PICTURE</div><h2>Weekly activity</h2><p>Tasks you&apos;ve completed over the last 7 days.</p></div><Link href="/dashboard/analytics" className="text-link">See analytics <ArrowUpRight size={16} /></Link></div><WeeklyChart analytics={analytics} compact /></section><section className="next-step-card"><div className="next-step-icon"><Zap size={23} fill="currentColor" /></div><span className="next-step-kicker">A MOMENT FOR YOU</span><h2>Find your flow.</h2><p>Set a timer, quiet the noise, and give your best work the space it deserves.</p><Link href="/dashboard/focus">Start a focus session <ArrowRight size={17} /></Link><span className="next-step-decoration">✳</span></section></div>
  </>;
}

function TaskRow({ task, onToggle, onEdit, onDelete, onSubtaskToggle }: { task: Task; onToggle: (task: Task) => void; onEdit: (task: Task) => void; onDelete: (task: Task) => void; onSubtaskToggle: (task: Task, id: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const subtaskDone = task.subtasks.filter((item) => item.isCompleted).length;
  return <div className={`task-row-wrap ${expanded ? "expanded" : ""}`}><div className="task-list-row"><CompletionCheck completed={task.isCompleted} onClick={() => onToggle(task)} /><div className="task-row-body"><button type="button" className={`task-row-title ${task.isCompleted ? "task-finished" : ""}`} onClick={() => setExpanded(!expanded)}>{task.title}</button><div className="task-row-meta"><CategoryBadge category={task.category} /><span className={`task-mobile-due ${isOverdue(task.dueDate, task.isCompleted) ? "overdue-text" : ""}`}><CalendarDays size={12} />{dueLabel(task.dueDate, task.isCompleted)}</span>{task.subtasks.length > 0 && <span className="subtask-counter"><CheckCircle2 size={13} /> {subtaskDone}/{task.subtasks.length}</span>}{task.description && <span className="row-description">{task.description}</span>}</div></div><PriorityBadge priority={task.priority} /><span className={`task-row-due ${isOverdue(task.dueDate, task.isCompleted) ? "overdue-text" : ""}`}><CalendarDays size={15} />{dueLabel(task.dueDate, task.isCompleted)}</span><span className={`status-pill status-${task.status.toLowerCase().replace(/\s/g, "-")}`}>{task.status}</span><div className="row-actions"><button type="button" onClick={() => onEdit(task)} aria-label={`Edit ${task.title}`} title="Edit task"><Pencil size={16} /></button><button type="button" onClick={() => onDelete(task)} aria-label={`Delete ${task.title}`} title="Delete task"><Trash2 size={16} /></button><button type="button" onClick={() => setExpanded(!expanded)} aria-label={expanded ? "Collapse task" : "Expand task"}>{expanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}</button></div></div>{expanded && <div className="task-expanded">{task.description && <p>{task.description}</p>}{task.subtasks.length ? <div className="expanded-subtasks"><strong>Subtasks <span>{subtaskDone} of {task.subtasks.length} done</span></strong>{task.subtasks.map((item) => <button type="button" key={item.id} className={item.isCompleted ? "subtask-complete" : ""} onClick={() => onSubtaskToggle(task, item.id)}><span className={`tiny-check ${item.isCompleted ? "checked" : ""}`}>{item.isCompleted && <Check size={11} />}</span>{item.title}</button>)}</div> : <span className="no-subtasks">No subtasks yet. Edit this task to add some.</span>}</div>}</div>;
}

export function TaskListView({ tasks, loading, onNew, onEdit, onToggle, onDelete, onSubtaskToggle, search, onSearchChange, initialCategory }: ViewActions & { search: string; onSearchChange: (value: string) => void; initialCategory: Category | "All" }) {
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "All">("All");
  const [categoryFilter, setCategoryFilter] = useState<Category | "All">(initialCategory);
  const [priorityFilter, setPriorityFilter] = useState<Priority | "All">("All");


  const filtered = [...tasks].filter((task) =>
    task.title.toLowerCase().includes(search.toLowerCase()) &&
    (statusFilter === "All" || task.status === statusFilter) &&
    (categoryFilter === "All" || task.category === categoryFilter) &&
    (priorityFilter === "All" || task.priority === priorityFilter),
  ).sort(taskSort);

  return <><SectionHead eyebrow="KEEP THE GOOD THINGS MOVING" title="My tasks" subtitle="Everything you need to do, all in one clear view." onNew={onNew} /><div className="task-toolbar"><div className="task-tabs">{(["All", ...STATUSES] as const).map((status) => <button type="button" key={status} className={statusFilter === status ? "active" : ""} onClick={() => setStatusFilter(status)}>{status === "All" ? "All tasks" : status}<span>{status === "All" ? tasks.length : tasks.filter((task) => task.status === status).length}</span></button>)}</div><div className="task-toolbar-right"><label className="task-search"><Search size={17} /><input value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder="Search tasks..." aria-label="Search task titles" /></label><label className="filter-select"><SlidersHorizontal size={16} /><select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value as Category | "All")} aria-label="Filter by category"><option value="All">All categories</option>{CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></label><label className="filter-select"><select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value as Priority | "All")} aria-label="Filter by priority"><option value="All">Any priority</option>{PRIORITIES.map((item) => <option key={item}>{item}</option>)}</select></label></div></div><div className="task-list-panel panel"><div className="task-list-header"><div><span className="task-list-heading-dot" /><strong>Your tasks</strong><span className="task-list-count">{filtered.length}</span></div><span>{filtered.length} of {tasks.length} tasks</span></div>{loading ? <div className="loading-lines padded"><span /><span /><span /></div> : filtered.length ? <div className="task-rows">{filtered.map((task) => <TaskRow key={task.id} task={task} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} onSubtaskToggle={onSubtaskToggle} />)}</div> : <EmptyState title={tasks.length ? "Nothing matches just yet" : "No tasks yet"} description={tasks.length ? "Try adjusting your filters or search to find what you need." : "Add your first task and get your plans moving."} onNew={onNew} />}</div><div className="task-list-footnote"><Sparkles size={16} /> Small steps make big things happen.</div></>;
}

function BoardCard({ task, onEdit, onToggle }: { task: Task; onEdit: (task: Task) => void; onToggle: (task: Task) => void }) {
  const done = task.subtasks.filter((item) => item.isCompleted).length;
  return <div className="board-card-content"><div className="board-card-top"><CategoryBadge category={task.category} /><GripVertical size={17} /></div><button type="button" className={`board-card-title ${task.isCompleted ? "task-finished" : ""}`} onClick={() => onEdit(task)}>{task.title}</button>{task.description && <p>{task.description}</p>}{task.subtasks.length > 0 && <div className="board-subtasks"><div><CheckCircle2 size={14} /> {done}/{task.subtasks.length} subtasks</div><div className="board-subtask-track"><span style={{ width: `${(done / task.subtasks.length) * 100}%` }} /></div></div>}<div className="board-card-footer"><span className={isOverdue(task.dueDate, task.isCompleted) ? "overdue-text" : ""}><CalendarDays size={14} />{dueLabel(task.dueDate, task.isCompleted)}</span><PriorityBadge priority={task.priority} /></div><button type="button" className={`board-quick-check ${task.isCompleted ? "checked" : ""}`} onClick={() => onToggle(task)} title={task.isCompleted ? "Mark incomplete" : "Mark complete"} aria-label={task.isCompleted ? "Mark task incomplete" : "Complete task"}>{task.isCompleted ? <Check size={15} /> : <Circle size={15} />}</button></div>;
}

export function BoardView({ tasks, loading, onNew, onEdit, onToggle, onMove }: ViewActions) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setMounted(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);
  const columns = [
    { status: "To-Do" as const, className: "todo", description: "Ideas ready to begin" },
    { status: "In Progress" as const, className: "progress", description: "What you're working on" },
    { status: "Done" as const, className: "done", description: "The wins, big and small" },
  ];

  function onDragEnd(result: DropResult) {
    if (!result.destination || result.destination.droppableId === result.source.droppableId) return;
    onMove(result.draggableId, result.destination.droppableId as TaskStatus);
  }

  return <><SectionHead eyebrow="SEE YOUR WORK IN MOTION" title="Kanban board" subtitle="A visual home for everything you're working on." onNew={onNew} /><div className="board-tip"><span><Sparkles size={17} /> Drag tasks between columns to keep your progress moving.</span><span>{tasks.length} tasks in your workspace</span></div>{!mounted || loading ? <div className="board-columns">{columns.map((column) => <div key={column.status} className="board-column"><div className="board-column-heading"><span className={`board-status-dot ${column.className}`} />{column.status}</div><div className="board-loading-card" /></div>)}</div> : <DragDropContext onDragEnd={onDragEnd}><div className="board-columns">{columns.map((column) => {
    const columnTasks = tasks.filter((task) => task.status === column.status).sort(taskSort);
    return <Droppable key={column.status} droppableId={column.status}>{(provided, snapshot) => <div ref={provided.innerRef} {...provided.droppableProps} className={`board-column ${snapshot.isDraggingOver ? "dragging-over" : ""}`}><div className="board-column-heading"><div><span className={`board-status-dot ${column.className}`} /><strong>{column.status}</strong><span className="board-count">{columnTasks.length}</span></div><button type="button" aria-label={`Add task to ${column.status}`} onClick={onNew}><Plus size={18} /></button></div><p className="board-column-description">{column.description}</p><div className="board-card-list">{columnTasks.map((task, index) => <Draggable draggableId={task.id} index={index} key={task.id}>{(dragProvided, dragSnapshot) => <div ref={dragProvided.innerRef} {...dragProvided.draggableProps} {...dragProvided.dragHandleProps} style={dragProvided.draggableProps.style} className={`board-card ${dragSnapshot.isDragging ? "is-dragging" : ""}`}><BoardCard task={task} onEdit={onEdit} onToggle={onToggle} /></div>}</Draggable>)}{provided.placeholder}{columnTasks.length === 0 && !snapshot.isDraggingOver && <div className="board-empty">Drop a task here <span>✳</span></div>}</div><button type="button" className="board-add-task" onClick={onNew}><Plus size={16} /> Add a task</button></div>}</Droppable>;
  })}</div></DragDropContext>}</>;
}

export function AnalyticsView({ analytics, loading, onNew }: ViewActions) {
  const summary = analytics?.summary ?? { total: 0, completed: 0, pending: 0, overdue: 0, completionRate: 0 };
  const priorities = analytics?.priorities ?? PRIORITIES.map((name) => ({ name, value: 0 }));
  const categories = analytics?.categories ?? CATEGORIES.map((name) => ({ name, value: 0 }));

  return <><SectionHead eyebrow="PROGRESS WORTH CELEBRATING" title="Your analytics" subtitle="A closer look at your habits, progress, and momentum." /><div className="stats-grid"><StatCard title="Total tasks" value={loading ? "—" : summary.total} note="Across your workspace" icon={<ListTodo size={21} />} tone="purple" /><StatCard title="Completed" value={loading ? "—" : summary.completed} note="You made it happen" icon={<CheckCircle2 size={21} />} tone="green" /><StatCard title="Pending" value={loading ? "—" : summary.pending} note="Ready when you are" icon={<Clock3 size={21} />} tone="orange" /><StatCard title="Overdue" value={loading ? "—" : summary.overdue} note="Time to catch up" icon={<AlertCircle size={21} />} tone="pink" /></div><div className="analytics-top-grid"><section className="panel analytics-weekly"><div className="panel-heading"><div><div className="panel-kicker"><span className="small-purple-dot" /> LAST 7 DAYS</div><h2>Weekly productivity</h2><p>Every little win adds up over time.</p></div><span className="panel-heading-icon"><BarChart3 size={19} /></span></div><WeeklyChart analytics={analytics} /></section><section className="panel analytics-completion"><div className="panel-heading"><div><div className="panel-kicker"><span className="small-purple-dot" /> THE BIG PICTURE</div><h2>Completion rate</h2><p>Progress you can feel good about.</p></div></div><ProgressRing completed={summary.completed} pending={summary.pending} percent={summary.completionRate} large /><div className="analytics-ring-legend"><span><i className="legend-dot completed" /> Completed <strong>{summary.completed}</strong></span><span><i className="legend-dot remaining" /> Pending <strong>{summary.pending}</strong></span></div></section></div><div className="analytics-bottom-grid"><section className="panel priority-panel"><div className="panel-heading"><div><div className="panel-kicker"><span className="small-purple-dot" /> YOUR PRIORITIES</div><h2>Priority breakdown</h2><p>Where your attention is going.</p></div><span className="panel-heading-icon"><Target size={19} /></span></div><div className="priority-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={priorities} layout="vertical" margin={{ top: 4, right: 26, left: 0, bottom: 4 }} barSize={18}><CartesianGrid horizontal={false} stroke="var(--border)" strokeDasharray="4 5" /><XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} /><YAxis dataKey="name" type="category" tickLine={false} axisLine={false} tick={{ fill: "var(--text)", fontSize: 12, fontWeight: 600 }} width={65} /><Tooltip cursor={{ fill: "var(--accent-soft)" }} contentStyle={{ background: "var(--surface)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: 10 }} /><Bar dataKey="value" radius={[0, 7, 7, 0]}>{priorities.map((item) => <Cell key={item.name} fill={priorityColors[item.name]} />)}</Bar></BarChart></ResponsiveContainer></div><div className="priority-chart-legend">{priorities.map((item) => <span key={item.name}><i style={{ background: priorityColors[item.name] }} /> {item.name} <strong>{item.value}</strong></span>)}</div></section><section className="panel category-panel"><div className="panel-heading"><div><div className="panel-kicker"><span className="small-purple-dot" /> ALL THE THINGS</div><h2>By category</h2><p>A little balance for everything in life.</p></div><span className="panel-heading-icon"><LayoutGrid size={19} /></span></div><div className="category-bars">{categories.map((item) => { const Icon = categoryIcons[item.name]; return <div className="category-bar-row" key={item.name}><div className="category-bar-label"><span className={`category-icon category-${item.name.toLowerCase()}`}><Icon size={16} /></span><span>{item.name}</span><strong>{item.value}</strong></div><div className="category-bar-track"><span className={`bar-${item.name.toLowerCase()}`} style={{ width: `${summary.total ? (item.value / summary.total) * 100 : 0}%` }} /></div></div>; })}</div></section></div>{summary.total === 0 && !loading && <div className="analytics-empty-cta"><Sparkles size={18} /> Your insights will come to life as you add tasks. <button onClick={onNew}>Add your first task <ArrowRight size={15} /></button></div>}</>;
}

export function FocusView({ tasks, onNew, onEdit, onToggle, timer }: ViewActions & { timer: PomodoroController }) {
  const upNext = [...tasks].filter((task) => !task.isCompleted).sort(taskSort).slice(0, 4);
  return <><SectionHead eyebrow="ONE THING AT A TIME" title="Your focus space" subtitle="Clear the noise, settle in, and make meaningful progress." /><div className="focus-view-grid"><FocusTimer timer={timer} /><div className="focus-side"><div className="panel focus-upnext"><div className="panel-heading"><div><div className="panel-kicker"><span className="small-purple-dot" /> READY WHEN YOU ARE</div><h2>Up next</h2><p>Pick one thing to focus on.</p></div><Link href="/dashboard/tasks" className="text-link">View all <ArrowUpRight size={16} /></Link></div><div className="focus-upnext-list">{upNext.length ? upNext.map((task) => <FocusTask key={task.id} task={task} onToggle={onToggle} onEdit={onEdit} />) : <EmptyState title="A clear mind" description="Add a task to give your next session a purpose." onNew={onNew} />}</div></div><div className="focus-note"><div><Zap size={19} /></div><strong>A little reminder</strong><p>Focus isn&apos;t about doing everything. It&apos;s about giving one thing your full attention.</p></div></div></div><div className="focus-steps"><div><span>01</span><strong>Choose a task</strong><p>Decide what deserves your attention.</p></div><div><span>02</span><strong>Settle into focus</strong><p>Work in a distraction-free 25-minute sprint.</p></div><div><span>03</span><strong>Take a breather</strong><p>Recharge for 5 minutes, then go again.</p></div></div></>;
}
