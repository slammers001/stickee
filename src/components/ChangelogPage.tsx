import { cn } from "@/lib/utils";
import { ArrowUpRight } from "lucide-react";
import { useState, useEffect, useRef } from "react";

interface ChangelogEntry {
  version: string;
  title: string;
  description: string;
  type: string;
  date?: string;
}

interface ChangelogPageProps {
  entries: ChangelogEntry[];
}

const typeStyles: Record<string, { label: string; color: string }> = {
  feature: {
    label: "New feature",
    color:
      "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  },
  improvement: {
    label: "Improvement",
    color:
      "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  },
  fix: {
    label: "Bug fix",
    color:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  },
  update: {
    label: "Update",
    color:
      "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  },
};

export function ChangelogPage({
  entries,
}: ChangelogPageProps) {
  const [activeVersion, setActiveVersion] = useState<string | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute("data-version");
            if (id) setActiveVersion(id);
          }
        });
      },
      { threshold: 0.5 }
    );

    const elements = document.querySelectorAll("[data-version]");
    elements.forEach((el) => observerRef.current?.observe(el));

    return () => {
      observerRef.current?.disconnect();
    };
  }, [entries]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      {/* Decorative background */}
      <div className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full bg-pink-400/10 blur-3xl" />
      <div className="pointer-events-none absolute -left-32 top-96 h-80 w-80 rounded-full bg-violet-400/10 blur-3xl" />

      <div className="relative mx-auto max-w-6xl px-6 py-10 md:py-16">
        {/* Hero */}
        <div className="relative mb-12">
          <h1 className="text-5xl font-black tracking-tight text-foreground md:text-7xl">
            Fresh off
            <br />
            <span className="text-pink-500">the board.</span>
          </h1>

          <p className="mt-6 max-w-md text-base leading-relaxed text-muted-foreground md:text-lg">
            New things, little fixes, and big ideas. Here's everything
            that's been happening around Stickee.
          </p>

          {entries.length > 0 && (
            <div className="mt-8 flex items-center gap-3">
              <span className="text-3xl font-black tracking-tight text-foreground">
                {entries.length.toString().padStart(2, "0")}
              </span>
              <span className="max-w-24 text-xs font-medium leading-relaxed text-muted-foreground">
                updates and counting
              </span>
            </div>
          )}
        </div>

        {/* Two-column layout */}
        <div className="flex gap-8">
          {/* Sidebar with versions */}
          <aside className="hidden md:block w-48 shrink-0 sticky top-20 h-fit">
            <div className="space-y-1">
              {entries.map((entry) => (
                <button
                  key={entry.version}
                  onClick={() => {
                    setActiveVersion(entry.version);
                    const el = document.querySelector(`[data-version="${entry.version}"]`);
                    el?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className={cn(
                    "w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                    activeVersion === entry.version
                      ? "bg-pink-500 text-white"
                      : "text-muted-foreground hover:bg-muted"
                  )}
                >
                  v{entry.version}
                </button>
              ))}
            </div>
          </aside>

          {/* Main content */}
          <div className="flex-1">
            <div className="relative space-y-12">
              {entries.map((entry, index) => {
                return (
                  <article
                    key={entry.version}
                    data-version={entry.version}
                    className="group"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <h2 className="text-3xl font-black tracking-tight text-foreground">
                        v{entry.version}
                      </h2>

                      {entry.date && (
                        <span className="text-sm text-muted-foreground">
                          {entry.date}
                        </span>
                      )}
                    </div>

                    <p className="text-base leading-relaxed text-muted-foreground max-w-2xl">
                      {entry.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
