"use client";

import { useMemo, useState, type MouseEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { ImageLightbox } from "@/components/ui/ImageLightbox";
import { imageViewerMessages } from "@/i18n/image-viewer-messages";

const MAX_THUMBNAILS = 4;

export function EventCardGallery({
  images,
  onImageClick,
  className = "",
}: {
  images?: string[];
  onImageClick?: (index: number) => void;
  className?: string;
}) {
  const { locale } = useLanguage();
  const t = imageViewerMessages[locale];
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const validImages = useMemo(
    () => (images ?? []).filter((img) => typeof img === "string" && img.trim().length > 0),
    [images],
  );
  const count = validImages.length;
  if (count === 0) return null;

  const single = count === 1;
  const hidden = count - MAX_THUMBNAILS;

  function open(event: MouseEvent, index: number) {
    event.stopPropagation();
    if (onImageClick) onImageClick(index);
    else setLightboxIndex(index);
  }

  return (
    <div className={`mt-3 w-full select-none ${className}`}>
      <div className={single ? "" : "grid grid-cols-2 gap-1.5"}>
        {validImages.slice(0, MAX_THUMBNAILS).map((src, index) => (
          <button
            key={index}
            type="button"
            onClick={(event) => open(event, index)}
            aria-label={`${t.image} ${index + 1}`}
            className={`relative flex w-full cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-[#f8fafc] ${
              single ? "h-72" : "h-36"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" loading="lazy" className="max-h-full max-w-full" />
            {index === MAX_THUMBNAILS - 1 && hidden > 0 ? (
              <span className="absolute inset-0 grid place-items-center bg-black/60 text-lg font-bold text-white">
                +{hidden}
              </span>
            ) : null}
          </button>
        ))}
      </div>
      <ImageLightbox images={validImages} index={lightboxIndex} onChange={setLightboxIndex} />
    </div>
  );
}
