"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, Check, Clock3, Loader2, Plus, Trash2, X } from "lucide-react";
import { CATEGORIES, PRIORITIES, STATUSES, type Category, type Priority, type Subtask, type Task, type TaskInput, type TaskStatus } from "@/lib/types";
import { toDateTimeLocal } from "@/lib/format";

export function TaskModal({
  task,
  recipientEmail,
  onClose,
  onSave,
  onDelete,
}: {
  task: Task | null;
  recipientEmail: string;
  onClose: () => void;
  onSave: (input: TaskInput) => Promise<void>;
  onDelete?: () => Promise<void>;
}) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [category, setCategory] = useState<Category>(task?.category ?? "Work");
  const [priority, setPriority] = useState<Priority>(task?.priority ?? "Medium");
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? "To-Do");
  const [dueDate, setDueDate] = useState(toDateTimeLocal(task?.dueDate ?? null));
  const [offset, setOffset] = useState(task?.reminderOffsetHours ?? 24);
  const [subtasks, setSubtasks] = useState<Subtask[]>(task?.subtasks ?? []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    function keyDown(event: KeyboardEvent) { if (event.key === "Escape") onClose(); }
    document.addEventListener("keydown", keyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", keyDown); document.body.style.overflow = originalOverflow; };
  }, [onClose]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        status,
        subtasks: subtasks.filter((item) => item.title.trim()).map((item) => ({ ...item, title: item.title.trim() })),
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
        reminderOffsetHours: offset,
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save task");
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="task-modal" role="dialog" aria-modal="true" aria-label={task ? "Edit task" : "Create new task"}>
        <div className="modal-header"><div><span className="modal-eyebrow">YOUR WORKSPACE / TASKS</span><h2>{task ? "Edit task" : "Create a new task"}</h2><p>{task ? "Make changes and keep things moving." : "Get it out of your head and into your plan."}</p></div><button type="button" className="modal-close" onClick={onClose} aria-label="Close dialog"><X size={21} /></button></div>
        <form onSubmit={submit}>
          <div className="modal-fields">
            <label className="field-label">Task name <span>*</span><input autoFocus type="text" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What needs to get done?" required maxLength={160} /></label>
            <label className="field-label">Description <span className="optional">OPTIONAL</span><textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Add a little more detail..." rows={3} maxLength={3000} /></label>
            <div className="modal-field-grid"><label className="field-label">Category<select value={category} onChange={(event) => setCategory(event.target.value as Category)}>{CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></label><label className="field-label">Status<select value={status} onChange={(event) => setStatus(event.target.value as TaskStatus)}>{STATUSES.map((item) => <option key={item}>{item}</option>)}</select></label></div>
            <div className="field-label">Priority<div className="priority-selector">{PRIORITIES.map((item) => <button key={item} type="button" onClick={() => setPriority(item)} className={`priority-option ${item.toLowerCase()} ${priority === item ? "selected" : ""}`}><span />{item}{priority === item && <Check size={14} />}</button>)}</div></div>
            <div className="modal-field-grid"><label className="field-label">Due date <span className="optional">OPTIONAL</span><div className="field-with-icon"><CalendarDays size={17} /><input type="datetime-local" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></div></label><label className="field-label">Remind me<div className="field-with-icon"><Clock3 size={17} /><select value={offset} onChange={(event) => setOffset(Number(event.target.value))}><option value={1}>1 hour before</option><option value={24}>24 hours before</option><option value={48}>48 hours before</option></select></div></label></div>
            <div className="flex flex-wrap items-start gap-2 rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-[10px] leading-5 text-[var(--accent)]"><Clock3 size={14} className="mt-0.5 shrink-0" /><span className="min-w-[160px] flex-1">{recipientEmail.endsWith(".invalid") ? "Demo workspaces cannot receive real email. Use an account with your own email address." : `Reminders go to ${recipientEmail} when email delivery is configured.`}</span><Link href="/dashboard/reminders" onClick={onClose} className="font-bold underline">Email settings</Link></div>
            <div className="subtask-editor"><div className="subtask-editor-title"><span>Subtasks <small>Break it into smaller steps</small></span><button type="button" onClick={() => setSubtasks((items) => [...items, { id: crypto.randomUUID(), title: "", isCompleted: false }])}><Plus size={16} /> Add subtask</button></div>{subtasks.map((item, index) => <div className="subtask-input-row" key={item.id}><button type="button" aria-label={item.isCompleted ? "Mark subtask incomplete" : "Complete subtask"} className={`subtask-input-check ${item.isCompleted ? "checked" : ""}`} onClick={() => setSubtasks((items) => items.map((subtask, i) => i === index ? { ...subtask, isCompleted: !subtask.isCompleted } : subtask))}>{item.isCompleted && <Check size={12} />}</button><input value={item.title} onChange={(event) => setSubtasks((items) => items.map((subtask, i) => i === index ? { ...subtask, title: event.target.value } : subtask))} placeholder="Add a small step..." maxLength={120} /><button type="button" aria-label="Remove subtask" onClick={() => setSubtasks((items) => items.filter((_, i) => i !== index))}><X size={16} /></button></div>)}</div>
            {error && <div className="auth-error" role="alert">{error}</div>}
          </div>
          <div className="modal-footer">{task && onDelete ? <button type="button" onClick={onDelete} className="modal-delete"><Trash2 size={16} /> Delete</button> : <span />}<div><button type="button" className="button-neutral" onClick={onClose}>Cancel</button><button type="submit" className="button-primary" disabled={saving}>{saving && <Loader2 size={16} className="animate-spin" />}{task ? "Save changes" : "Create task"}<Plus size={17} /></button></div></div>
        </form>
      </div>
    </div>
  );
}
