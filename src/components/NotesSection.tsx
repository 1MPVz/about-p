"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { NOTES_CONTENT, type NoteItem } from "@/data/content";

interface NotesSectionProps {
  title: string;
}

export function NotesSection({ title }: NotesSectionProps) {
  const [selectedNote, setSelectedNote] = useState<NoteItem | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!selectedNote) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedNote(null);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [selectedNote]);

  return (
    <section aria-labelledby="notes-heading" className="space-y-8">
      <h1
        id="notes-heading"
        className="text-2xl font-medium tracking-tight text-neutral-900 dark:text-neutral-100 sm:text-3xl"
      >
        {title}
      </h1>

      <ul className="divide-y divide-neutral-200/80 border-y border-neutral-200/80 dark:divide-neutral-800/80 dark:border-neutral-800/80">
        {NOTES_CONTENT.items.map((note) => (
          <li key={note.id}>
            <button
              type="button"
              onClick={() => setSelectedNote(note)}
              className="group flex w-full flex-col gap-2 py-6 text-left transition-colors hover:bg-neutral-100/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-400 dark:hover:bg-neutral-900/50 sm:px-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-medium text-neutral-900 transition-colors group-hover:text-neutral-700 dark:text-neutral-100 dark:group-hover:text-white">
                  {note.title}
                </h2>
                <div className="flex items-center gap-2.5 font-mono text-xs text-neutral-500 dark:text-neutral-400">
                  <span className="rounded bg-neutral-100 px-2 py-0.5 text-[11px] dark:bg-neutral-800/80">
                    {note.category}
                  </span>
                  <span>{note.date}</span>
                </div>
              </div>
              <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                {note.takeaway}
              </p>
            </button>
          </li>
        ))}
      </ul>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {selectedNote && (
              <motion.div
                key="note-modal-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setSelectedNote(null)}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm dark:bg-black/65"
              >
                <motion.div
                  key="note-modal-panel"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="note-modal-title"
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  onClick={(event) => event.stopPropagation()}
                  className="relative max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-neutral-200 bg-[#fafafa] p-6 shadow-xl dark:border-neutral-800 dark:bg-[#111113] sm:p-8"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs text-neutral-500 dark:text-neutral-400">
                        <span className="rounded bg-neutral-200/70 px-2 py-0.5 text-[11px] dark:bg-neutral-800">
                          {selectedNote.category}
                        </span>
                        <span>{selectedNote.date}</span>
                      </div>
                      <h2
                        id="note-modal-title"
                        className="text-xl font-medium tracking-tight text-neutral-900 dark:text-neutral-100"
                      >
                        {selectedNote.title}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedNote(null)}
                      aria-label="Close note"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-200/70 hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M18 6 6 18" />
                        <path d="m6 6 12 12" />
                      </svg>
                    </button>
                  </div>

                  <p className="mt-4 border-l-2 border-neutral-300 pl-3 text-sm italic text-neutral-600 dark:border-neutral-700 dark:text-neutral-400">
                    {selectedNote.takeaway}
                  </p>

                  <div className="mt-6 space-y-4 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                    {selectedNote.body.map((paragraph, index) => (
                      <p key={`${selectedNote.id}-p-${index}`}>{paragraph}</p>
                    ))}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
}
