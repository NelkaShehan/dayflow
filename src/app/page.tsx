import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  Check,
  CheckCircle2,
  Circle,
  Clock3,
  LayoutDashboard,
  ListTodo,
  Play,
  Sparkles,
  Star,
  Target,
  Zap,
} from "lucide-react";
import { DemoButton } from "@/components/auth/demo-button";
import { InstallAppCard } from "@/components/install-app-card";

function Logo() {
  return (
    <Link href="/" className="brand-lockup" aria-label="dayflow home">
      <span className="brand-mark"><Check size={20} strokeWidth={3.1} /></span>
      <span>dayflow<span className="brand-dot">.</span></span>
    </Link>
  );
}

export default function HomePage() {
  return (
    <div className="marketing-page">
      <header className="marketing-header">
        <div className="marketing-container marketing-nav">
          <Logo />
          <nav className="marketing-links" aria-label="Main navigation">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <Link href="/install">Install app</Link>
            <form action="/api/auth/demo/enter" method="post"><button type="submit" className="marketing-dashboard-entry">Dashboard</button></form>
          </nav>
          <div className="marketing-actions">
            <form action="/api/auth/demo/enter" method="post" className="nav-mobile-dashboard"><button type="submit">Dashboard</button></form>
            <Link href="/login" className="nav-signin">Log in</Link>
            <Link href="/register" className="nav-start">Get started <ArrowUpRight size={15} /></Link>
          </div>
        </div>
      </header>

      <main>
        <section className="landing-hero marketing-container">
          <div className="landing-copy">
            <div className="landing-eyebrow"><span className="eyebrow-sparkle"><Sparkles size={14} /></span> YOUR DAY, A LITTLE MORE CLEAR</div>
            <h1>Make room for<br /><span>what matters.</span></h1>
            <p className="hero-description">The thoughtful space for your tasks, goals, and big ideas. Plan with purpose, find your focus, and feel good about what you get done.</p>
            <div className="hero-ctas">
              <Link href="/register" className="button-primary landing-primary">Get started for free <ArrowRight size={18} /></Link>
              <DemoButton className="button-outline landing-secondary" label="Try the live demo" />
            </div>
            <div className="hero-social">
              <div className="avatar-stack"><span>AM</span><span>JS</span><span>RK</span><span>+</span></div>
              <div><div className="hero-stars"><Star /><Star /><Star /><Star /><Star /></div><p>Made for the way you actually work</p></div>
            </div>
            <InstallAppCard />
          </div>

          <div className="landing-visual" aria-label="Preview of the dayflow dashboard">
            <div className="visual-orb visual-orb-one" /><div className="visual-orb visual-orb-two" />
            <div className="floating-note"><span className="note-icon"><Zap size={18} fill="currentColor" /></span><div><strong>You&apos;re on a roll!</strong><small>3 tasks done today</small></div></div>
            <div className="preview-window">
              <div className="preview-sidebar">
                <div className="preview-logo"><span className="brand-mark"><Check size={15} strokeWidth={3} /></span> dayflow<span className="brand-dot">.</span></div>
                <div className="preview-nav-item active"><LayoutDashboard size={15} /> Dashboard</div>
                <div className="preview-nav-item"><ListTodo size={15} /> My Tasks</div>
                <div className="preview-nav-item"><BarChart3 size={15} /> Analytics</div>
                <div className="preview-sidebar-bottom"><span className="preview-avatar">A</span><span>Alex Morgan</span></div>
              </div>
              <div className="preview-main">
                <div className="preview-top"><span>My workspace <span style={{ opacity: .4 }}>/</span> Dashboard</span><span className="preview-top-date"><CalendarDays size={13} /> Today</span></div>
                <div className="preview-body">
                  <div className="preview-greeting"><small>MONDAY, A FRESH START</small><strong>Good morning, Alex <span>✳</span></strong><p>Let&apos;s make today a good one.</p></div>
                  <div className="preview-stats"><div><span className="preview-stat-icon lavender"><ListTodo size={14} /></span><small>Total tasks</small><strong>12</strong></div><div><span className="preview-stat-icon mint"><CheckCircle2 size={14} /></span><small>Completed</small><strong>05</strong></div><div><span className="preview-stat-icon peach"><Clock3 size={14} /></span><small>In progress</small><strong>02</strong></div></div>
                  <div className="preview-task-panel"><div className="preview-panel-head"><strong>Today&apos;s focus</strong><span>View all <ArrowRight size={11} /></span></div><div className="preview-task"><span className="preview-check purple"><Check size={12} /></span><div><strong>Send project proposal</strong><small>Work · Completed</small></div><span className="preview-pill done">Done</span></div><div className="preview-task"><Circle size={17} className="preview-circle" /><div><strong>Finalize presentation</strong><small>Work · Due today</small></div><span className="preview-pill high">High</span></div><div className="preview-task"><Circle size={17} className="preview-circle" /><div><strong>Read 20 pages</strong><small>Personal · Tomorrow</small></div><span className="preview-pill low">Low</span></div></div>
                </div>
              </div>
              <form className="preview-open-form" action="/api/auth/demo/enter" method="post"><button type="submit" aria-label="Open the live dashboard"><span>Open live dashboard <ArrowUpRight size={13} /></span></button></form>
            </div>
            <div className="floating-focus"><span><Play size={14} fill="currentColor" /></span><div><strong>Focus session</strong><small>25:00 · Find your flow</small></div></div>
          </div>
        </section>

        <section id="features" className="feature-section">
          <div className="marketing-container">
            <div className="section-kicker">EVERYTHING IN ITS PLACE</div>
            <h2>One little space.<br /><span>A lot more momentum.</span></h2>
            <p className="section-intro">All the tools you need to stay organized, without the noise you don&apos;t.</p>
            <div className="feature-grid">
              <article className="feature-card"><span className="feature-icon purple"><ListTodo size={24} /></span><h3>Tasks, made simple</h3><p>Capture your ideas, break big plans into smaller steps, and keep what matters in view.</p><span className="feature-tag">PLAN BETTER <ArrowUpRight size={14} /></span></article>
              <article className="feature-card"><span className="feature-icon orange"><Target size={24} /></span><h3>Find your focus</h3><p>Move work across your board and settle into a flow with a built-in Pomodoro timer.</p><span className="feature-tag">STAY FOCUSED <ArrowUpRight size={14} /></span></article>
              <article className="feature-card"><span className="feature-icon green"><BarChart3 size={24} /></span><h3>See your progress</h3><p>Turn everyday effort into a clear picture of how far you&apos;ve come this week.</p><span className="feature-tag">FEEL THE PROGRESS <ArrowUpRight size={14} /></span></article>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="landing-bottom marketing-container"><div><span className="section-kicker">READY WHEN YOU ARE</span><h2>Good days start<br />with a clear plan.</h2><p>Start small. Keep going. Make space for more of what matters.</p></div><Link href="/register" className="button-primary">Start your day with dayflow <ArrowRight size={18} /></Link></section>
      </main>
      <footer className="marketing-footer marketing-container"><Logo /><span>© {new Date().getFullYear()} dayflow. Made for better days.</span><form action="/api/auth/demo/enter" method="post"><button type="submit">Go to dashboard <ArrowUpRight size={14} /></button></form></footer>
    </div>
  );
}
