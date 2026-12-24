"use client";

import { ABOUT_CONTENT } from "@/data/content";

interface AboutSectionProps {
  title: string;
}

export function AboutSection({ title }: AboutSectionProps) {
  return (
    <div className="space-y-14">
      {/* Intro Block */}
      <section aria-labelledby="about-heading" className="space-y-4">
        <h1
          id="about-heading"
          className="text-2xl font-medium tracking-tight text-neutral-900 dark:text-neutral-100 sm:text-3xl"
        >
          {title}
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-neutral-600 dark:text-neutral-400 sm:text-lg">
          {ABOUT_CONTENT.bio}
        </p>
      </section>

      {/* Experience / Education Timeline */}
      <section aria-labelledby="timeline-heading" className="space-y-6">
        <h2
          id="timeline-heading"
          className="font-mono text-xs uppercase tracking-widest text-neutral-500 dark:text-neutral-400"
        >
          {ABOUT_CONTENT.timelineHeading}
        </h2>

        <ol className="relative space-y-8 border-l border-neutral-200 pl-6 dark:border-neutral-800">
          {ABOUT_CONTENT.timeline.map((item) => (
            <li key={item.id} className="relative">
              <span
                aria-hidden="true"
                className="absolute -left-[29px] top-1.5 h-2 w-2 rounded-full border border-neutral-400 bg-[#fafafa] dark:border-neutral-600 dark:bg-[#0b0b0c]"
              />
              <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                <h3 className="text-base font-medium text-neutral-900 dark:text-neutral-100">
                  {item.role}
                </h3>
                <span className="font-mono text-xs text-neutral-500 dark:text-neutral-400">
                  {item.year}
                </span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                {item.description}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Social / Contact Links */}
      <section aria-labelledby="links-heading" className="space-y-4">
        <h2
          id="links-heading"
          className="font-mono text-xs uppercase tracking-widest text-neutral-500 dark:text-neutral-400"
        >
          {ABOUT_CONTENT.linksHeading}
        </h2>

        <ul className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {ABOUT_CONTENT.links.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                target={link.external ? "_blank" : undefined}
                rel={link.external ? "noopener noreferrer" : undefined}
                className="group inline-flex items-center gap-1.5 text-sm font-medium text-neutral-700 underline decoration-neutral-300 underline-offset-4 transition-colors hover:text-neutral-950 hover:decoration-neutral-900 dark:text-neutral-300 dark:decoration-neutral-700 dark:hover:text-white dark:hover:decoration-neutral-300"
              >
                <span>{link.label}</span>
                {link.external && (
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="opacity-60 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100"
                  >
                    <path d="M7 17 17 7" />
                    <path d="M7 7h10v10" />
                  </svg>
                )}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
