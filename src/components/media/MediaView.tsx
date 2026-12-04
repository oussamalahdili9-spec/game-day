"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ImageOff, Maximize2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { mediaObjectUrl, mediaUrlNow } from "@/lib/media/store";
import type { QuestionMedia } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Resolve a question's picture to something an <img> can show. */
export function useMediaSrc(media: QuestionMedia | undefined): { src: string | null; missing: boolean } {
  const [src, setSrc] = useState<string | null>(() => (media ? mediaUrlNow(media) : null));
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let alive = true;
    setMissing(false);
    if (!media) {
      setSrc(null);
      return;
    }
    if (media.kind !== "upload") {
      setSrc(media.src);
      return;
    }
    mediaObjectUrl(media.src)
      .then((url) => {
        if (!alive) return;
        setSrc(url);
        setMissing(!url);
      })
      .catch(() => alive && setMissing(true));
    return () => {
      alive = false;
    };
  }, [media?.kind, media?.src]); // eslint-disable-line

  return { src, missing };
}

/**
 * Shows a question's photo, transparent PNG or animated GIF, centred and scaled to
 * fit its box without cropping. Transparent pictures sit on a clean light panel.
 * With `zoomable`, a click opens the picture full screen (handy on a projector).
 */
export function MediaView({
  media,
  className,
  imgClassName,
  alt,
  rounded = "rounded-2xl",
  zoomable = false,
}: {
  media: QuestionMedia | undefined;
  className?: string;
  imgClassName?: string;
  alt?: string;
  rounded?: string;
  zoomable?: boolean;
}) {
  const { src, missing } = useMediaSrc(media);
  const [failed, setFailed] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => setFailed(false), [src]);
  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setZoomed(false);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [zoomed]);

  if (!media) return null;
  const label = alt || media.name || "Question picture";
  const canZoom = zoomable && !!src && !missing && !failed;

  const picture =
    missing || failed ? (
      <div className="flex flex-col items-center gap-2 p-4 text-center text-ink-soft">
        <ImageOff className="size-8" aria-hidden="true" />
        <span className="text-sm font-semibold">Picture unavailable</span>
      </div>
    ) : src ? (
      // A plain <img> keeps GIF animation and works with blob: and any web address.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={label}
        draggable={false}
        decoding="async"
        onError={() => setFailed(true)}
        className={cn("block h-full w-full object-contain", imgClassName)}
      />
    ) : (
      <div className="size-10 animate-pulse rounded-full bg-slate-200" aria-label="Loading picture" />
    );

  const frame = cn(
    // Flex (not grid) so the picture's 100% height follows the box and it never overflows or crops.
    "relative flex items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_center,white,var(--color-slate-50))] ring-1 ring-slate-200",
    rounded,
    className,
  );

  return (
    <>
      {canZoom ? (
        <button type="button" onClick={() => setZoomed(true)} className={cn(frame, "group cursor-zoom-in focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300")} aria-label={`Show ${label} full screen`}>
          {picture}
          <span className="absolute right-2 top-2 grid size-9 place-items-center rounded-xl bg-white/90 text-ink opacity-0 shadow-card ring-1 ring-slate-200 transition group-hover:opacity-100 group-focus-visible:opacity-100">
            <Maximize2 className="size-4" aria-hidden="true" />
          </span>
        </button>
      ) : (
        <div className={frame}>{picture}</div>
      )}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {zoomed && src && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={label}
                className="fixed inset-0 z-[70] flex cursor-zoom-out items-center justify-center bg-white p-4 sm:p-8"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setZoomed(false)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={label} className="h-full w-full object-contain" draggable={false} />
                <button
                  type="button"
                  autoFocus
                  onClick={() => setZoomed(false)}
                  className="absolute right-4 top-4 grid size-12 place-items-center rounded-2xl bg-ink text-white shadow-lift focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
                  aria-label="Close full screen picture"
                >
                  <X className="size-6" aria-hidden="true" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
