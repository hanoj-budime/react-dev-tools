import { Link } from "react-router-dom";
import { ArrowRight, Command, ShieldCheck, Zap } from "lucide-react";
import { SITE, TOOLS } from "@/lib/tools";
import { Badge } from "@/components/ui";

const HIGHLIGHTS = [
  { icon: Zap, title: "Instant", copy: "Everything runs locally in the browser - no round trips, no waiting." },
  { icon: ShieldCheck, title: "Private", copy: "Your input never leaves the page. Nothing is uploaded or logged." },
  { icon: Command, title: "Keyboard first", copy: "Press Ctrl K anywhere to jump straight to a tool." },
];

export function HomePage() {
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3 pt-2">
        <Badge tone="brand" className="w-fit">
          {TOOLS.length} tools &middot; one app
        </Badge>
        <h1 className="max-w-3xl font-display text-3xl font-semibold leading-tight tracking-tight text-content sm:text-4xl">
          A small, fast toolbox for everyday{" "}
          <span className="bg-gradient-to-r from-sky-500 to-indigo-500 bg-clip-text text-transparent">
            developer chores
          </span>
          .
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          Encode and decode text, make sense of a wall of JSON, or assemble an AWS Cognito Hosted UI URL - all in
          one place, with one consistent interface.
        </p>
      </section>

      <section aria-label="Tools" className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {TOOLS.map((tool) => (
          <Link
            key={tool.id}
            to={tool.path}
            className="group surface-card gap-3 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-pop focus-visible:-translate-y-0.5"
          >
            <div className="flex items-start gap-4">
              <span
                className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${tool.accent} text-white shadow-sm`}
              >
                <tool.icon className="h-6 w-6" aria-hidden="true" />
              </span>

              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-base font-semibold tracking-tight text-content sm:text-lg">
                    {tool.name}
                  </h2>
                  {tool.badge ? <Badge tone="brand">{tool.badge.toUpperCase()}</Badge> : null}
                </div>
                <p className="text-sm leading-relaxed text-muted">{tool.description}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand">
                  Open
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </span>
              </div>
            </div>
          </Link>
        ))}
      </section>

      <section aria-label="Why this toolbox" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {HIGHLIGHTS.map(({ icon: Icon, title, copy }) => (
          <div key={title} className="rounded-xl border border-line bg-surface/60 p-4">
            <Icon className="mb-2 h-4 w-4 text-brand" aria-hidden="true" />
            <p className="text-sm font-semibold text-content">{title}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">{copy}</p>
          </div>
        ))}
      </section>

      <p className="text-xs text-subtle">
        Source and issues:{" "}
        <a
          href={SITE.repo}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-brand hover:underline"
        >
          {SITE.repo.replace("https://", "")}
        </a>
      </p>
    </div>
  );
}
