"use client";

import { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { establishClientSession } from "@/lib/client-auth";

export function DemoButton({ className = "", label = "Explore live demo" }: { className?: string; label?: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function startDemo() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/demo", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not start demo");
      await establishClientSession(data);
      // A document navigation refreshes the dashboard after login.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/dashboard");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong");
      setLoading(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-2">
      <button type="button" onClick={startDemo} disabled={loading} className={className}>
        {loading ? <Loader2 size={17} className="animate-spin" /> : null}
        {loading ? "Setting things up..." : label}
        {!loading && <ArrowRight size={17} />}
      </button>
      {error && <span className="text-xs text-red-500">{error}</span>}
    </span>
  );
}
