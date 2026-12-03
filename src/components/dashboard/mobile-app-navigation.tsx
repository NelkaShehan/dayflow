"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  BriefcaseBusiness,
  Check,
  Clock3,
  Download,
  GraduationCap,
  LayoutDashboard,
  LayoutGrid,
  ListTodo,
  LogOut,
  Mail,
  Moon,
  MoreHorizontal,
  Plus,
  ShoppingBag,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import type { DashboardView, SessionUser } from "@/lib/types";

const tabs = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard, view: "overview" },
  { href: "/dashboard/tasks", label: "Tasks", icon: ListTodo, view: "tasks" },
  { href: "/dashboard/board", label: "Board", icon: LayoutGrid, view: "board" },
  { href: "/dashboard/focus", label: "Focus", icon: Clock3, view: "focus" },
] as const;

const categories = [
  { label: "Work", icon: BriefcaseBusiness, color: "work" },
  { label: "Personal", icon: UserRound, color: "personal" },
  { label: "Study", icon: GraduationCap, color: "study" },
  { label: "Shopping", icon: ShoppingBag, color: "shopping" },
] as const;

export function MobileAppNavigation({
  view,
  user,
  darkMode,
  onNew,
  onTheme,
  onLogout,
  onNavigate,
}: {
  view: DashboardView;
  user: SessionUser;
  darkMode: boolean;
  onNew: () => void;
  onTheme: () => void;
  onLogout: () => void;
  onNavigate: () => void;
}) {
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (!moreOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onEscape(event: KeyboardEvent) { if (event.key === "Escape") setMoreOpen(false); }
    document.addEventListener("keydown", onEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onEscape);
    };
  }, [moreOpen]);

  const initials = user.name.split(" ").map((part) => part.charAt(0)).slice(0, 2).join("").toUpperCase();

  return (
    <>
      <button type="button" className="mobile-fab" aria-label="Create a new task" onClick={onNew}><Plus size={25} strokeWidth={2.6} /></button>
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation" onClickCapture={onNavigate}>
        {tabs.map(({ href, label, icon: Icon, view: tabView }) => (
          <Link key={href} href={href} aria-current={view === tabView ? "page" : undefined} className={`mobile-tab ${view === tabView ? "active" : ""}`} onClick={() => setMoreOpen(false)}>
            <span className="mobile-tab-icon"><Icon size={21} strokeWidth={view === tabView ? 2.25 : 1.9} /></span><span>{label}</span>
          </Link>
        ))}
        <button type="button" aria-label="More tools" aria-expanded={moreOpen} className={`mobile-tab ${moreOpen || view === "analytics" || view === "reminders" ? "active" : ""}`} onClick={() => setMoreOpen(true)}><span className="mobile-tab-icon"><MoreHorizontal size={22} /></span><span>More</span></button>
      </nav>

      {moreOpen && (
        <div className="mobile-sheet-backdrop" onClick={() => setMoreOpen(false)}>
          <section className="mobile-more-sheet" role="dialog" aria-modal="true" aria-label="More tools" onClick={(event) => event.stopPropagation()}>
            <div className="mobile-sheet-handle" />
            <div className="mobile-sheet-title"><div><span>DAYFLOW WORKSPACE</span><h2>More for your day</h2></div><button type="button" aria-label="Close more menu" onClick={() => setMoreOpen(false)}><X size={20} /></button></div>
            <div className="mobile-sheet-account"><span className="mobile-sheet-avatar">{initials || <Check size={17} />}</span><div><strong>{user.name}</strong><small>{user.email.endsWith(".invalid") ? "Demo workspace" : user.email}</small></div></div>
            <div className="mobile-sheet-label">EXPLORE</div>
            <Link href="/dashboard/analytics" onClick={() => setMoreOpen(false)} className="mobile-sheet-link"><span className="mobile-sheet-link-icon purple"><BarChart3 size={19} /></span><span><strong>Analytics</strong><small>See your progress</small></span></Link>
            <Link href="/dashboard/reminders" onClick={() => setMoreOpen(false)} className="mobile-sheet-link"><span className="mobile-sheet-link-icon coral"><Mail size={19} /></span><span><strong>Email reminders</strong><small>Stay a step ahead</small></span></Link>
            <Link href="/install" onClick={() => setMoreOpen(false)} className="mobile-sheet-link"><span className="mobile-sheet-link-icon green"><Download size={19} /></span><span><strong>Install app</strong><small>Add Dayflow to your home screen</small></span></Link>
            <div className="mobile-sheet-label">YOUR CATEGORIES</div>
            <div className="mobile-sheet-categories">{categories.map(({ label, icon: Icon, color }) => <Link key={label} href={`/dashboard/tasks?category=${label}`} onClick={() => setMoreOpen(false)}><span className={`mobile-category-icon ${color}`}><Icon size={17} /></span>{label}</Link>)}</div>
            <div className="mobile-sheet-label">PREFERENCES</div>
            <button type="button" className="mobile-sheet-link" onClick={() => { onTheme(); setMoreOpen(false); }}><span className="mobile-sheet-link-icon lavender">{darkMode ? <Sun size={19} /> : <Moon size={19} />}</span><span><strong>{darkMode ? "Light appearance" : "Dark appearance"}</strong><small>Make it feel like you</small></span></button>
            <button type="button" className="mobile-sheet-link mobile-logout-link" onClick={onLogout}><span className="mobile-sheet-link-icon neutral"><LogOut size={19} /></span><span><strong>Log out</strong><small>See you again soon</small></span></button>
          </section>
        </div>
      )}
    </>
  );
}
