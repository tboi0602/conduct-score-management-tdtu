"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { ImageLightbox } from "@/components/ui/ImageLightbox";
import { imageViewerMessages } from "@/i18n/image-viewer-messages";

export function extractImagesFromHtml(html: string): { cleanedHtml: string; images: string[] } {
  if (!html) return { cleanedHtml: "", images: [] };
  const images: string[] = [];
  const imgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
  let match;
  while ((match = imgRegex.exec(html)) !== null) {
    if (match[1]) {
      images.push(match[1]);
    }
  }
  // Remove standalone img tags or paragraphs wrapping them from the html body to prevent duplicate display
  const cleanedHtml = html.replace(/<p>\s*<img[^>]+>\s*<\/p>/gi, "").replace(/<img[^>]+>/gi, "");

  return { cleanedHtml, images };
}

/** Thumbnails always keep the source aspect ratio: bounded by height and width, never cropped. */
export function FacebookImageGallery({
  images,
  layout = "facebook",
}: {
  images: string[];
  layout?: "facebook" | "fixed";
}) {
  const { locale } = useLanguage();
  const t = imageViewerMessages[locale];
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  if (!images || images.length === 0) return null;

  const height =
    layout === "fixed" ? "max-h-40" : images.length === 1 ? "max-h-[420px]" : "max-h-60";

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-start justify-center gap-2">
        {images.map((src, index) => (
          <button
            key={index}
            type="button"
            onClick={() => setLightboxIndex(index)}
            aria-label={`${t.image} ${index + 1}`}
            className="max-w-full cursor-pointer overflow-hidden rounded-lg"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt=""
              loading="lazy"
              className={`block h-auto w-auto max-w-full ${height}`}
            />
          </button>
        ))}
      </div>
      <ImageLightbox images={images} index={lightboxIndex} onChange={setLightboxIndex} />
    </div>
  );
}
