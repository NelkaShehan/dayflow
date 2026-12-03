"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Home,
  LayoutGrid,
  ListTodo,
  Share2,
  Sparkles,
} from "lucide-react";

type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function InstallExperience() {
  const [promptEvent, setPromptEvent] = useState<InstallPrompt | null>(null);
  const [isFramed, setIsFramed] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [appUrl, setAppUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [showSteps, setShowSteps] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try { setIsFramed(window.self !== window.top); } catch { setIsFramed(true); }
      setIsIOS(/iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
      setIsAndroid(/Android/i.test(navigator.userAgent));
      setInstalled(window.matchMedia("(display-mode: standalone)").matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
      setAppUrl(`${window.location.origin}/install`);
    });
    function onPrompt(event: Event) { event.preventDefault(); setPromptEvent(event as InstallPrompt); }
    function onInstalled() { setInstalled(true); }
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!promptEvent) { setShowSteps(true); return; }
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === "accepted") setInstalled(true);
      else setShowSteps(true);
    } catch { setShowSteps(true); }
    setPromptEvent(null);
  }

  async function copyLink() {
    if (!appUrl) return;
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch { setShowSteps(true); }
  }

  return (
    <div className="install-page">
      <header className="install-header install-container">
        <Link href="/" className="brand-lockup" aria-label="dayflow home"><span className="brand-mark"><Check size={20} strokeWidth={3} /></span><span>dayflow<span className="brand-dot">.</span></span></Link>
        <Link href="/dashboard" className="install-dashboard-link">Open dashboard <ArrowUpRight size={16} /></Link>
      </header>

      <main className="install-container install-grid">
        <section className="install-content">
          <div className="install-eyebrow"><span><Sparkles size={15} /></span> YOUR DAY, EVERYWHERE</div>
          <h1>Dayflow in<br /><span>your pocket.</span></h1>
          <p className="install-intro">Bring your tasks, focus timer, and little everyday wins along with you. Add Dayflow to your home screen and open it like an app.</p>

          {isFramed && !installed && <div className="install-embed-notice"><ExternalLink size={19} /><span>You&apos;re viewing an embedded preview. Open Dayflow in your phone&apos;s browser first—install prompts cannot appear inside a preview frame.</span></div>}

          <div className="install-action-card">
            <div className="install-action-icon">{installed ? <CheckCircle2 size={24} /> : <Download size={24} />}</div>
            <div className="install-action-copy"><strong>{installed ? "Already on your home screen" : isFramed ? "First, open in your browser" : "Ready to make it yours?"}</strong><span>{installed ? "Your Dayflow app is ready to open." : isFramed ? "The install option appears in a full browser tab." : "It only takes a couple of taps."}</span></div>
            {installed ? (
              <Link href="/dashboard" className="install-primary-action">Open app <ArrowRight size={17} /></Link>
            ) : isFramed ? (
              <a href={appUrl || "/install"} target="_blank" rel="noopener noreferrer" className="install-primary-action">Open in browser <ExternalLink size={17} /></a>
            ) : (
              <button type="button" className="install-primary-action" onClick={install}>{promptEvent ? "Install Dayflow" : isIOS ? "Show iPhone steps" : "How to install"} <ArrowRight size={17} /></button>
            )}
            {isFramed && !installed && <button type="button" className="install-copy-inline" onClick={copyLink}><Copy size={14} /> {copied ? "Link copied" : "Copy link instead"}</button>}
          </div>
          <p className="install-external-help">Install option missing in a preview? <a href="/install" target="_blank" rel="noopener noreferrer">Open this page in a new browser tab <ExternalLink size={13} /></a></p>

          <div className="install-steps-heading"><span>THE QUICK GUIDE</span><h2>{isIOS ? "On your iPhone" : isAndroid ? "On your Android phone" : "Install on your phone"}</h2></div>
          <div className="install-steps">
            <div className="install-step"><span className="install-step-number">01</span><div><strong>Open Dayflow in your browser</strong><p>{isIOS ? "Use Safari on iPhone. If you're inside another app, open the page in Safari first." : "Use Chrome or Samsung Internet on Android. Open this page directly, not inside a preview frame."}</p></div></div>
            <div className="install-step"><span className="install-step-number">02</span><div><strong>{isIOS ? "Tap Share" : "Tap Install app"}</strong><p>{isIOS ? "Tap the Share icon in Safari, then find Add to Home Screen in the menu." : "Use the Install Dayflow button above, or open the browser's three-dot menu and choose Install app / Add to Home screen."}</p></div></div>
            <div className="install-step"><span className="install-step-number">03</span><div><strong>Find it on your home screen</strong><p>{isIOS ? "Keep Open as Web App enabled, then tap Add. The Dayflow icon will appear on your home screen." : "Confirm the browser prompt. Dayflow will appear alongside your other apps."}</p></div></div>
          </div>
          {showSteps && <div className="install-help-note"><Share2 size={17} /><span>{isIOS ? "Safari: Share → Add to Home Screen → Open as Web App → Add." : "Android Chrome: ⋮ menu → Install app. If that option is missing, open this page directly over HTTPS and try again."}</span></div>}
          <p className="install-footnote">For a permanent install, use a stable HTTPS deployment. Temporary preview addresses may change after a rebuild.</p>
        </section>

        <aside className="install-visual" aria-label="Dayflow phone app preview">
          <div className="install-visual-glow" />
          <div className="install-phone" aria-hidden="true">
            <div className="install-phone-notch" />
            <div className="install-phone-status">9:41 <span>●●● ▰</span></div>
            <div className="install-phone-brand"><span className="brand-mark"><Check size={14} strokeWidth={3} /></span> dayflow<span>.</span></div>
            <div className="install-phone-copy"><small>TODAY IS A GOOD DAY</small><strong>Make it count, Alex ✳</strong><span>Your day, one step at a time.</span></div>
            <div className="install-phone-stats"><div><span>Tasks done</span><strong>05</strong></div><div><span>In progress</span><strong>02</strong></div></div>
            <div className="install-phone-list"><strong>Today&apos;s focus</strong><div><Check size={13} /> Finish the presentation</div><div><span className="install-phone-empty-check" /> Read for 20 minutes</div><div><span className="install-phone-empty-check" /> Plan tomorrow</div></div>
            <div className="install-phone-tabbar"><Home size={16} /><ListTodo size={16} /><LayoutGrid size={16} /><span>•••</span></div>
          </div>
          <div className="install-qr-card"><div className="install-qr-code">{appUrl ? <QRCodeSVG value={appUrl} size={154} level="M" marginSize={1} bgColor="#ffffff" fgColor="#272145" /> : <div className="install-qr-placeholder" />}</div><strong>Scan with your phone</strong><p>Open this page directly in your mobile browser.</p><button type="button" onClick={copyLink}><Copy size={14} /> {copied ? "Link copied!" : "Copy install link"}</button></div>
        </aside>
      </main>

      <footer className="install-footer install-container"><span>✦ A little progress, wherever you go.</span><Link href="/">Back to home</Link></footer>
    </div>
  );
}
