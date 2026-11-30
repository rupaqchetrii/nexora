import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Download,
  FolderTree,
  Layers,
  PenLine,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Button } from '../../components/ui/Button';
import { ThemeToggle } from '../../components/ui/ThemeToggle';

const highlights = [
  {
    icon: PenLine,
    title: 'Write',
    description:
      'Distraction-free structured notes with headings, checklists, tables, code blocks, and LaTeX equations.',
  },
  {
    icon: FolderTree,
    title: 'Organise',
    description:
      'Deeply nested folders for semesters, subjects, units, and topics with instant breadcrumbs.',
  },
  {
    icon: Layers,
    title: 'Personalise',
    description:
      'Ruled, dotted, grid, and Cornell page backgrounds alongside freeform canvas pages and stickers.',
  },
  {
    icon: Download,
    title: 'Export',
    description:
      'Print-ready PDFs, images, Markdown, and structured backups whenever you need to submit or archive.',
  },
];

export function LandingPage() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="min-h-screen bg-bg text-text-primary flex flex-col">
      <header className="border-b border-border bg-surface/80 backdrop-blur-sm sticky top-0 z-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between">
          <BrandLogo />
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link to="/login">
              <Button variant="ghost" size="sm">
                Sign in
              </Button>
            </Link>
            <Link to="/register">
              <Button size="sm">Get started</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-16 pb-14 sm:pt-24 sm:pb-20">
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24 }}
            className="max-w-2xl"
          >
            <p className="text-xs font-medium uppercase tracking-widest text-accent mb-3">
              Digital Notebook & Academic Workspace
            </p>
            <h1 className="font-heading text-4xl sm:text-5xl font-semibold tracking-tight text-text-primary leading-[1.12]">
              A quieter space for bigger ideas.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-text-secondary leading-relaxed">
              NEXORA gives students a calm, focused studio to write lecture notes, organise
              semesters with nested folders, compose visual pages, and export clean PDFs.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/register">
                <Button size="lg">
                  Create your workspace
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="secondary" size="lg">
                  Sign in to continue
                </Button>
              </Link>
            </div>
          </motion.div>

          {/* Realistic Notebook Preview (no generic stock or AI imagery) */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.08 }}
            className="mt-14 rounded-panel border border-border bg-surface shadow-sm overflow-hidden"
          >
            <div className="border-b border-border px-4 py-3 flex items-center justify-between bg-bg/50">
              <div className="flex items-center gap-2 text-xs text-text-secondary">
                <BookOpen className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>B.Tech CSE</span>
                <span>/</span>
                <span>Semester 1</span>
                <span>/</span>
                <span className="text-text-primary font-medium">Limits & Continuity</span>
              </div>
              <span className="text-xs text-success font-medium">Saved</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12">
              <aside className="md:col-span-3 border-b md:border-b-0 md:border-r border-border p-4 space-y-2 bg-surface">
                <p className="text-xs font-medium text-text-secondary uppercase tracking-wider px-2">
                  Pages
                </p>
                <div className="rounded-control bg-accent/10 text-accent px-3 py-2 text-sm font-medium">
                  1. Epsilon-Delta Definition
                </div>
                <div className="rounded-control px-3 py-2 text-sm text-text-secondary">
                  2. Continuity Theorems
                </div>
                <div className="rounded-control px-3 py-2 text-sm text-text-secondary">
                  3. Practice Problems
                </div>
              </aside>

              <div className="md:col-span-9 p-6 sm:p-10 bg-bg/30">
                <div className="mx-auto max-w-2xl rounded-panel border border-border bg-surface p-6 sm:p-8 space-y-4">
                  <h2 className="font-serif text-2xl font-semibold text-text-primary">
                    Lecture 04 — Epsilon-Delta Definition of a Limit
                  </h2>
                  <p className="text-sm text-text-secondary leading-relaxed">
                    We say that the limit of <code className="text-accent">f(x)</code> as{' '}
                    <code className="text-accent">x</code> approaches{' '}
                    <code className="text-accent">a</code> is <code className="text-accent">L</code>{' '}
                    if for every positive number ε there exists a δ &gt; 0 such that whenever{' '}
                    0 &lt; |x − a| &lt; δ, we have |f(x) − L| &lt; ε.
                  </p>
                  <div className="rounded-control border border-border bg-bg/60 p-4 text-sm text-text-primary">
                    <span className="font-medium text-accent">Key takeaway:</span> δ depends on
                    the chosen ε and the point a, never on x itself.
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        <section className="border-t border-border bg-surface/50 py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {highlights.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-panel border border-border bg-surface p-5 space-y-2.5"
                  >
                    <div className="h-9 w-9 rounded-control bg-accent/10 text-accent flex items-center justify-center">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <h3 className="font-heading text-base font-semibold text-text-primary">
                      {item.title}
                    </h3>
                    <p className="text-sm text-text-secondary leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-6 text-center text-xs text-text-secondary">
        NEXORA — A quieter space for bigger ideas.
      </footer>
    </div>
  );
}
