"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Eye, EyeOff, Loader2, LockKeyhole, Mail, Sparkles } from "lucide-react";
import { DemoButton } from "@/components/auth/demo-button";
import { establishClientSession } from "@/lib/client-auth";

type Mode = "login" | "register";

export function AuthForm({ mode }: { mode: Mode }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const isRegister = mode === "register";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isRegister ? { name, email, password } : { email, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      await establishClientSession(data);
      // A full navigation avoids a prefetched unauthenticated dashboard response.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/dashboard");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong");
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <aside className="auth-showcase">
        <Link href="/" className="brand-lockup auth-brand"><span className="brand-mark"><Check size={20} strokeWidth={3.1} /></span><span>dayflow<span className="brand-dot">.</span></span></Link>
        <div className="auth-showcase-inner">
          <div className="auth-shine"><Sparkles size={20} /></div>
          <h2>A little progress,<br /><em>every day.</em></h2>
          <p>Make space for the work, ideas, and moments that matter most to you.</p>
          <div className="auth-illustration">
            <div className="auth-illustration-head"><span><span className="auth-dot" /> Your day, your way</span><span>✳</span></div>
            <div className="auth-illustration-task"><span className="auth-illustration-check done"><Check size={14} /></span><span>Plan my priorities</span><small>DONE</small></div>
            <div className="auth-illustration-task"><span className="auth-illustration-check" /><span>Make something great</span><small>IN PROGRESS</small></div>
            <div className="auth-illustration-task"><span className="auth-illustration-check" /><span>Take a little break</span><small>UP NEXT</small></div>
          </div>
        </div>
        <div className="auth-showcase-footer">A calmer way to get things done. <span>✦</span></div>
      </aside>

      <main className="auth-main">
        <div className="auth-main-top"><Link href="/" className="auth-back"><ArrowLeft size={17} /> Back to home</Link><span>{isRegister ? "Already have an account?" : "New to dayflow?"} <Link href={isRegister ? "/login" : "/register"}>{isRegister ? "Log in" : "Sign up"}</Link></span></div>
        <div className="auth-card">
          <span className="auth-form-icon"><LockKeyhole size={21} /></span>
          <h1>{isRegister ? "Create your account" : "Welcome back"}<span className="auth-title-dot">.</span></h1>
          <p>{isRegister ? "A more intentional day starts right here." : "Pick up right where you left off. Your day is waiting."}</p>
          <form onSubmit={submit} className="auth-form">
            {isRegister && <label>Full name<input type="text" value={name} onChange={(event) => setName(event.target.value)} placeholder="Alex Morgan" required minLength={2} maxLength={120} autoComplete="name" /></label>}
            <label>Email address<div className="auth-field-icon"><Mail size={18} /><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required autoComplete="email" /></div></label>
            <label>Password<div className="auth-field-icon"><LockKeyhole size={18} /><input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isRegister ? "At least 8 characters" : "Enter your password"} required minLength={isRegister ? 8 : 1} autoComplete={isRegister ? "new-password" : "current-password"} /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label>
            {isRegister && <div className="auth-hint"><CheckCircle2 size={15} /> Use at least 8 characters for a secure password</div>}
            {error && <div className="auth-error" role="alert">{error}</div>}
            <button type="submit" disabled={loading} className="button-primary auth-submit">{loading ? <Loader2 size={18} className="animate-spin" /> : null}{loading ? "Just a moment..." : isRegister ? "Create account" : "Log in to dashboard"}<ArrowRight size={18} /></button>
          </form>
          <div className="auth-divider"><span>or jump right in</span></div>
          <DemoButton className="button-outline auth-demo" label="Explore with a demo account" />
          <p className="auth-fineprint">Your tasks are yours. We keep things simple and secure.</p>
        </div>
      </main>
    </div>
  );
}
