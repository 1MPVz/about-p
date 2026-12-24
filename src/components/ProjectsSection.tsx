"use client";

import { PROJECTS_CONTENT } from "@/data/content";

interface ProjectsSectionProps {
  title: string;
}

export function ProjectsSection({ title }: ProjectsSectionProps) {
  return (
    <section aria-labelledby="projects-heading" className="space-y-8">
      <h1
        id="projects-heading"
        className="text-2xl font-medium tracking-tight text-neutral-900 dark:text-neutral-100 sm:text-3xl"
      >
        {title}
      </h1>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {PROJECTS_CONTENT.items.map((project) => (
          <article
            key={project.id}
            className="flex flex-col justify-between rounded-xl border border-neutral-200/90 bg-white/70 p-6 transition-colors duration-200 hover:border-neutral-400/80 dark:border-neutral-800/90 dark:bg-neutral-900/40 dark:hover:border-neutral-600/80"
          >
            <div className="space-y-3">
              <h2 className="text-base font-medium tracking-tight text-neutral-900 dark:text-neutral-100">
                {project.title}
              </h2>
              <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                {project.summary}
              </p>
            </div>

            <div className="mt-6 space-y-5">
              <ul className="flex flex-wrap gap-1.5">
                {project.tags.map((tag, index) => (
                  <li
                    key={`${project.id}-tag-${index}`}
                    className="rounded-md bg-neutral-100 px-2 py-0.5 font-mono text-[11px] text-neutral-600 dark:bg-neutral-800/80 dark:text-neutral-400"
                  >
                    {tag}
                  </li>
                ))}
              </ul>

              <div className="flex items-center gap-4 border-t border-neutral-100 pt-4 text-xs font-medium dark:border-neutral-800/80">
                {project.githubUrl && (
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-neutral-600 transition-colors hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-neutral-100"
                  >
                    GitHub ↗
                  </a>
                )}
                {project.demoUrl && (
                  <a
                    href={project.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-neutral-600 transition-colors hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-neutral-100"
                  >
                    Demo ↗
                  </a>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
