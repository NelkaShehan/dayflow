"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, LayoutDashboard, Loader2, LockKeyhole, Sparkles } from "lucide-react";
import { DashboardApp } from "@/components/dashboard/dashboard-app";
import { clearFallbackSession, establishClientSession, readFallbackToken, workspaceRequest, WorkspaceRequestError } from "@/lib/client-auth";
import type { Category, DashboardView, SessionUser } from "@/lib/types";

export function DashboardGateway({
  destination = "/dashboard",
  view = "overview",
  initialCategory = "All",
}: {
  destination?: string;
  view?: DashboardView;
  initialCategory?: Category | "All";
}) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const frame = window.requestAnimationFrame(() => {
      void (async () => {
        // An embedded preview may reject SameSite cookies. Reuse its tab-scoped
        // bearer session instead of creating another demo account on every view.
        if (readFallbackToken()) {
          try {
            const existing = await workspaceRequest<{ user: SessionUser }>("snapshot");
            if (active) setUser(existing.user);
            return;
          } catch (cause) {
            if (cause instanceof WorkspaceRequestError && cause.status === 401) {
              clearFallbackSession();
            } else {
              throw cause;
            }
          }
        }

        const response = await fetch("/api/auth/demo", {
          method: "POST", credentials: "same-origin", cache: "no-store",
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || "Could not prepare your workspace.");

        await establishClientSession(result);
        // The same-origin demo response already contains the created user.
        // Task and analytics APIs independently verify every subsequent request.
        if (active) setUser(result.user);
      })().catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not open the dashboard.");
      });
    });
    return () => { active = false; window.cancelAnimationFrame(frame); };
  }, [attempt]);

  if (user) return <DashboardApp user={user} view={view} initialCategory={initialCategory} />;

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f8f9fc] px-5 py-12 text-[#20223a]">
      <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-[#ece7ff] blur-[90px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-32 h-96 w-96 rounded-full bg-[#ece7ff] blur-[100px]" />
      <div className="relative w-full max-w-[450px] rounded-[22px] border border-[#eae8f4] bg-white px-7 py-9 text-center shadow-[0_26px_75px_rgba(47,38,105,.09)] sm:px-11 sm:py-11">
        <Link href="/" className="brand-lockup mx-auto mb-10 justify-center text-[#20223a]"><span className="brand-mark"><Check size={19} strokeWidth={3} /></span><span>dayflow<span className="brand-dot">.</span></span></Link>
        <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-[18px] bg-[#f0edff] text-[#735be7]"><LayoutDashboard size={29} /></div>
        <div className="mb-3 flex items-center justify-center gap-2 text-[10px] font-extrabold tracking-[.16em] text-[#735be7]"><Sparkles size={14} /> YOUR SPACE TO GET THINGS DONE</div>
        <h1 className="mb-3 text-[30px] font-bold tracking-[-1.2px] sm:text-[34px]">Opening your dashboard<span className="text-[#735be7]">.</span></h1>
        <p className="mx-auto max-w-[310px] text-[13px] leading-6 text-[#888ba2]">We&apos;re preparing a private demo workspace so you can explore right away.</p>
        {error ? (
          <div className="mt-6 rounded-xl border border-red-100 bg-red-50 p-4 text-left text-[12px] leading-5 text-red-600" role="alert">{error}</div>
        ) : (
          <div className="mt-7 flex items-center justify-center gap-2 text-[12px] font-semibold text-[#735be7]" role="status"><Loader2 size={17} className="animate-spin" /> Setting up your workspace...</div>
        )}
        <div className="mt-8 flex flex-col gap-3">
          {error && <button type="button" onClick={() => { setError(""); setAttempt((value) => value + 1); }} className="button-primary w-full">Try again <ArrowRight size={16} /></button>}
          <form action={`/api/auth/demo/enter?next=${encodeURIComponent(destination)}`} method="post"><button type="submit" className="button-outline w-full">Open dashboard now <ArrowRight size={16} /></button></form>
        </div>
        <div className="mt-8 flex items-center justify-center gap-2 border-t border-[#efedf5] pt-6 text-[11px] text-[#9293a7]"><LockKeyhole size={14} /> Already have an account? <Link href="/login" className="font-bold text-[#735be7] hover:underline">Log in</Link></div>
      </div>
    </main>
  );
}
