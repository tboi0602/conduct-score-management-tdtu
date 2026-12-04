"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { imageViewerMessages } from "@/i18n/image-viewer-messages";

const ARROW_CLASS =
  "absolute top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/20 text-white transition hover:bg-white/30";

/** Full-screen viewer, portalled to <body> so transformed ancestors cannot trap it. */
export function ImageLightbox({
  images,
  index,
  onChange,
}: {
  images: string[];
  index: number | null;
  onChange: (index: number | null) => void;
}) {
  const { locale } = useLanguage();
  const t = imageViewerMessages[locale];
  const count = images.length;
  const open = index !== null;

  useEffect(() => {
    if (index === null) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onChange(null);
      if (event.key === "ArrowLeft") onChange((index - 1 + count) % count);
      if (event.key === "ArrowRight") onChange((index + 1) % count);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [count, index, onChange]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  if (index === null) return null;

  // Portal events still bubble through the React tree, so keep them away from the card.
  const act = (next: number | null) => (event: MouseEvent) => {
    event.stopPropagation();
    onChange(next);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.viewer}
      onClick={act(null)}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4"
    >
      <button
        type="button"
        onClick={act(null)}
        aria-label={t.close}
        className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/20 text-white transition hover:bg-white/30"
      >
        <X size={20} />
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={images[index]}
        alt={`${t.image} ${index + 1}`}
        onClick={(event) => event.stopPropagation()}
        className="max-h-[88dvh] max-w-[92vw] object-contain"
      />
      {count > 1 ? (
        <>
          <button
            type="button"
            onClick={act((index - 1 + count) % count)}
            aria-label={t.previous}
            className={`${ARROW_CLASS} left-4`}
          >
            <ChevronLeft size={24} />
          </button>
          <button
            type="button"
            onClick={act((index + 1) % count)}
            aria-label={t.next}
            className={`${ARROW_CLASS} right-4`}
          >
            <ChevronRight size={24} />
          </button>
          <p className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-4 py-1.5 text-xs font-semibold text-white">
            {index + 1} / {count}
          </p>
        </>
      ) : null}
    </div>,
    document.body,
  );
}
