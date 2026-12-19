import { Bug, Code2, Github, Linkedin } from "lucide-react";
import { SITE } from "@/lib/tools";

const LINKS = [
  { href: SITE.issues, label: "Report an issue on GitHub", icon: Bug },
  { href: SITE.linkedin, label: "Connect on LinkedIn", icon: Linkedin },
  { href: SITE.github, label: "View GitHub profile", icon: Github },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-line bg-surface/80 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 px-4 py-3 text-xs text-muted sm:flex-row sm:px-6">
        <p className="flex items-center gap-1.5">
          <Code2 className="h-4 w-4" aria-hidden="true" />
          <span>
            Developed by <span className="font-medium text-content">{SITE.author}</span> &middot; {SITE.startYear}
            {year > SITE.startYear ? `-${year}` : ""}
          </span>
        </p>

        <ul className="flex items-center gap-1">
          {LINKS.map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                title={label}
                aria-label={label}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-content"
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
