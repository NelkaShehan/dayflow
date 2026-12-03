"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Clock3, Coffee, Pause, Play, RotateCcw, Sparkles, Zap } from "lucide-react";

type TimerMode = "focus" | "break";
type TimerState = { mode: TimerMode; remaining: number; running: boolean; endsAt: number | null; sessions: number };
const DURATION: Record<TimerMode, number> = { focus: 25 * 60, break: 5 * 60 };
const INITIAL: TimerState = { mode: "focus", remaining: DURATION.focus, running: false, endsAt: null, sessions: 0 };

export function usePomodoro() {
  const [state, setState] = useState<TimerState>(INITIAL);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const saved = localStorage.getItem("dayflow-pomodoro");
        if (saved) {
          const parsed = JSON.parse(saved) as TimerState;
          if ((parsed.mode === "focus" || parsed.mode === "break") && typeof parsed.remaining === "number") {
            setState({
              ...parsed,
              remaining: parsed.running && parsed.endsAt ? Math.max(0, Math.ceil((parsed.endsAt - Date.now()) / 1000)) : parsed.remaining,
            });
          }
        }
      } catch { /* A corrupt local timer should not stop the workspace. */ }
      setReady(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem("dayflow-pomodoro", JSON.stringify(state));
  }, [state, ready]);

  useEffect(() => {
    if (!state.running) return;
    const interval = window.setInterval(() => {
      setState((current) => {
        if (!current.running || !current.endsAt) return current;
        const remaining = Math.max(0, Math.ceil((current.endsAt - Date.now()) / 1000));
        if (remaining === 0) {
          const nextMode = current.mode === "focus" ? "break" : "focus";
          return { mode: nextMode, remaining: DURATION[nextMode], running: false, endsAt: null, sessions: current.sessions + (current.mode === "focus" ? 1 : 0) };
        }
        return current.remaining === remaining ? current : { ...current, remaining };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [state.running]);

  function toggle() {
    setState((current) => current.running
      ? { ...current, remaining: current.endsAt ? Math.max(0, Math.ceil((current.endsAt - Date.now()) / 1000)) : current.remaining, running: false, endsAt: null }
      : { ...current, running: true, endsAt: Date.now() + current.remaining * 1000 });
  }

  function reset() {
    setState((current) => ({ ...current, remaining: DURATION[current.mode], running: false, endsAt: null }));
  }

  function setMode(mode: TimerMode) {
    setState((current) => ({ ...current, mode, remaining: DURATION[mode], running: false, endsAt: null }));
  }

  return { ...state, toggle, reset, setMode, progress: (DURATION[state.mode] - state.remaining) / DURATION[state.mode] };
}

export type PomodoroController = ReturnType<typeof usePomodoro>;

function displayTime(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export function CompactTimer({ timer }: { timer: PomodoroController }) {
  return (
    <div className="sidebar-timer">
      <div className="sidebar-timer-top"><span className="timer-sparkle"><Zap size={15} fill="currentColor" /></span><Link href="/dashboard/focus" aria-label="Open focus timer"><ArrowUpRight size={17} /></Link></div>
      <p className="sidebar-timer-label">TIME TO FOCUS</p>
      <strong className="sidebar-timer-clock">{displayTime(timer.remaining)}</strong>
      <p className="sidebar-timer-caption">{timer.mode === "focus" ? "Your next great work session" : "Take a breath. You've earned it."}</p>
      <div className="sidebar-timer-progress"><span style={{ width: `${Math.max(3, timer.progress * 100)}%` }} /></div>
      <div className="sidebar-timer-actions"><button type="button" onClick={timer.toggle}>{timer.running ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}{timer.running ? "Pause" : "Start focus"}</button><button type="button" onClick={timer.reset} aria-label="Reset timer"><RotateCcw size={15} /></button></div>
    </div>
  );
}

export function FocusTimer({ timer }: { timer: PomodoroController }) {
  return (
    <div className="focus-timer-panel">
      <div className="focus-panel-decoration decoration-one" /><div className="focus-panel-decoration decoration-two" />
      <div className="focus-timer-top"><span><Sparkles size={16} /> YOUR FOCUS SPACE</span><span>{timer.sessions} {timer.sessions === 1 ? "session" : "sessions"} completed today</span></div>
      <div className="focus-mode-switch"><button type="button" onClick={() => timer.setMode("focus")} className={timer.mode === "focus" ? "active" : ""}><Zap size={16} /> Focus</button><button type="button" onClick={() => timer.setMode("break")} className={timer.mode === "break" ? "active" : ""}><Coffee size={16} /> Short break</button></div>
      <div className="focus-timer-ring" style={{ background: `conic-gradient(#ffffff ${timer.progress * 100}%, rgba(255,255,255,.18) 0)` }}><div><span>{timer.mode === "focus" ? "STAY IN THE FLOW" : "TAKE A BREATH"}</span><strong>{displayTime(timer.remaining)}</strong><small>{timer.mode === "focus" ? "One thing at a time" : "Rest is productive too"}</small></div></div>
      <div className="focus-timer-controls"><button type="button" className="focus-start" onClick={timer.toggle}>{timer.running ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}{timer.running ? "Pause session" : timer.mode === "focus" ? "Start focusing" : "Start break"}</button><button type="button" className="focus-reset" onClick={timer.reset} aria-label="Reset timer"><RotateCcw size={20} /></button></div>
      <div className="focus-timer-foot"><Clock3 size={16} /> {timer.mode === "focus" ? "25 minutes of focus, then a 5-minute break" : "A 5-minute break before your next focus session"}</div>
    </div>
  );
}
