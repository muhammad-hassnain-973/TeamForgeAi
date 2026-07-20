import { Link } from "react-router-dom";

import { Button } from "../components/ui/Button";

const steps = [
  ["01", "Shape the idea", "Turn a rough concept into a practical, structured architecture."],
  ["02", "Plan the work", "Generate a focused task board your project team can actually build."],
  ["03", "Tell the story", "Create a polished pitch outline and Devpost-ready submission."],
];

export default function Landing() {
  return (
    <div className="min-h-screen overflow-hidden bg-background text-text-primary">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link to="/" className="font-heading text-xl font-bold tracking-tight text-primary">TeamForge <span className="text-accent">AI</span></Link>
        <div className="flex items-center gap-3"><Link to="/login"><Button variant="secondary">Log in</Button></Link><Link to="/signup"><Button>Sign up free</Button></Link></div>
      </header>

      <main>
        <section className="relative mx-auto max-w-6xl px-6 pb-24 pt-16 text-center sm:pt-24">
          <div className="absolute left-1/2 top-0 -z-10 h-96 w-96 -translate-x-1/2 rounded-full bg-primary/15 blur-3xl" />
          <p className="inline-flex rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-amber-500">Your hackathon co-pilot</p>
          <h1 className="mx-auto mt-6 max-w-4xl font-heading text-5xl font-semibold leading-[1.06] tracking-tight sm:text-7xl">From first idea to <span className="text-primary">final pitch.</span></h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-text-muted sm:text-lg">TeamForge AI turns your project brief into an architecture, build plan, task board, and presentation—so you can spend your hackathon building.</p>
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row"><Link to="/signup"><Button className="w-full px-7 py-3 sm:w-auto">Start your project</Button></Link><Link to="/login"><Button variant="secondary" className="w-full px-7 py-3 sm:w-auto">I already have an account</Button></Link></div>
          <div className="mx-auto mt-16 grid max-w-4xl gap-4 rounded-3xl border border-border bg-surface/70 p-5 text-left shadow-2xl sm:grid-cols-3 sm:p-7">
            <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5"><p className="text-xs font-bold uppercase tracking-widest text-amber-500">AI Architect</p><p className="mt-3 font-heading text-lg font-semibold">A clear MVP plan</p><p className="mt-2 text-sm text-text-muted">Stack choices, feature scope, and reasoning in one view.</p></div>
            <div className="rounded-2xl border border-border bg-background/60 p-5"><p className="text-xs font-bold uppercase tracking-widest text-primary">Task Board</p><p className="mt-3 font-heading text-lg font-semibold">Work that moves</p><p className="mt-2 text-sm text-text-muted">Break down the build and track each task to done.</p></div>
            <div className="rounded-2xl border border-border bg-background/60 p-5"><p className="text-xs font-bold uppercase tracking-widest text-primary">Pitch Coach</p><p className="mt-3 font-heading text-lg font-semibold">A story judges remember</p><p className="mt-2 text-sm text-text-muted">Create a deck outline and submission without last-minute panic.</p></div>
          </div>
        </section>

        <section className="border-y border-border bg-surface/40"><div className="mx-auto max-w-6xl px-6 py-20"><div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-widest text-primary">One focused workflow</p><h2 className="mt-3 font-heading text-3xl font-semibold sm:text-4xl">Everything you need for a stronger demo.</h2></div><div className="mt-10 grid gap-5 md:grid-cols-3">{steps.map(([number, title, copy]) => <article key={number} className="rounded-2xl border border-border bg-background p-6"><p className="font-heading text-3xl font-semibold text-primary/60">{number}</p><h3 className="mt-8 font-heading text-xl font-semibold">{title}</h3><p className="mt-3 text-sm leading-relaxed text-text-muted">{copy}</p></article>)}</div></div></section>

        <section className="mx-auto max-w-4xl px-6 py-24 text-center"><h2 className="font-heading text-3xl font-semibold sm:text-4xl">Build the demo, not the chaos.</h2><p className="mx-auto mt-4 max-w-xl text-text-muted">Start with a structured project brief and leave the planning friction behind.</p><Link to="/signup" className="mt-7 inline-block"><Button className="px-7 py-3">Create your account</Button></Link></section>
      </main>
    </div>
  );
}
