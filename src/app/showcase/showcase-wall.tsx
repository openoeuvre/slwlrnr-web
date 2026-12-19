"use client";

import { useCallback, useEffect, useState } from "react";
import type { ShowcaseWork } from "@/data/showcase";

const thumb = (id: string) => `/showcase/${id}-t.jpg`;
const full = (id: string) => `/showcase/${id}.jpg`;

/**
 * A masonry wall (CSS columns, so square and landscape works sit together
 * without cropping) and a full-screen viewer. Untagged by design: no
 * captions, titles or system names — only the work.
 */
export function ShowcaseWall({ works }: { works: ShowcaseWork[] }) {
  const [open, setOpen] = useState<number | null>(null);

  const close = useCallback(() => setOpen(null), []);
  const step = useCallback(
    (d: number) => setOpen((i) => (i === null ? i : (i + d + works.length) % works.length)),
    [works.length],
  );

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, close, step]);

  return (
    <>
      <div className="columns-1 gap-3 sm:columns-2 sm:gap-4 lg:columns-3">
        {works.map((w, i) => (
          <button
            key={w.id}
            type="button"
            onClick={() => setOpen(i)}
            className="mb-3 block w-full break-inside-avoid sm:mb-4"
            aria-label={`Open work ${i + 1} of ${works.length}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thumb(w.id)}
              alt=""
              width={w.w}
              height={w.h}
              loading={i < 6 ? "eager" : "lazy"}
              decoding="async"
              className="h-auto w-full bg-wash transition-opacity hover:opacity-90"
            />
          </button>
        ))}
      </div>

      {open !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Work viewer"
          className="fixed inset-0 z-50 flex items-center justify-center bg-paper/95"
          onClick={close}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={works[open].id}
            src={full(works[open].id)}
            alt=""
            className="max-h-[88vh] max-w-[92vw] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              step(-1);
            }}
            className="label absolute left-2 top-1/2 -translate-y-1/2 p-4 text-muted hover:text-ink sm:left-6"
            aria-label="Previous"
          >
            ←
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              step(1);
            }}
            className="label absolute right-2 top-1/2 -translate-y-1/2 p-4 text-muted hover:text-ink sm:right-6"
            aria-label="Next"
          >
            →
          </button>
          <button
            type="button"
            onClick={close}
            className="label absolute right-4 top-4 p-2 text-muted hover:text-ink sm:right-6 sm:top-6"
          >
            Close
          </button>
          <p className="label absolute bottom-5 left-1/2 -translate-x-1/2 text-faint tabular-nums">
            {open + 1} / {works.length}
          </p>
        </div>
      )}
    </>
  );
}
