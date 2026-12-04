"use client";

import { ImagePlus, LoaderCircle, X } from "lucide-react";
import { useState } from "react";
import { isImageFile } from "@/lib/media/process";
import type { QuestionMedia } from "@/lib/types";
import { cn } from "@/lib/utils";
import { mediaFromFile } from "./MediaPickerModal";
import { MediaView } from "./MediaView";

/**
 * The small picture box on each question row in the editor. Click to pick a
 * picture, or drop an image file straight onto it.
 */
export function MediaSlot({
  media,
  index,
  needsPicture,
  onOpenPicker,
  onChange,
  onError,
}: {
  media?: QuestionMedia;
  index: number;
  /** Highlight the slot when the card has no question text yet. */
  needsPicture?: boolean;
  onOpenPicker: () => void;
  onChange: (media: QuestionMedia | undefined, fileName?: string) => void;
  onError: (message: string) => void;
}) {
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);

  const onDrop = async (e: React.DragEvent) => {
    const file = [...(e.dataTransfer.files ?? [])].find(isImageFile);
    if (!file) return;
    e.preventDefault();
    e.stopPropagation();
    setOver(false);
    setBusy(true);
    try {
      const { media: m } = await mediaFromFile(file);
      onChange(m, file.name);
    } catch (err) {
      onError(err instanceof Error ? err.message : "That picture couldn't be used.");
    } finally {
      setBusy(false);
    }
  };

  const dropProps = {
    onDragOver: (e: React.DragEvent) => {
      if ([...e.dataTransfer.items].some((i) => i.kind === "file")) {
        e.preventDefault();
        e.stopPropagation();
        setOver(true);
      }
    },
    onDragLeave: () => setOver(false),
    onDrop,
  };

  if (busy) {
    return (
      <div className="grid size-16 place-items-center rounded-xl bg-white ring-1 ring-slate-200" aria-label="Adding picture">
        <LoaderCircle className="size-6 animate-spin text-brand-600" aria-hidden="true" />
      </div>
    );
  }

  if (media) {
    return (
      <div className={cn("group relative size-16 shrink-0", over && "ring-4 ring-brand-300 rounded-xl")} {...dropProps}>
        <button
          type="button"
          onClick={onOpenPicker}
          aria-label={`Change picture for question ${index + 1}`}
          className="block size-16 rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
        >
          <MediaView media={media} className="size-16 p-1" rounded="rounded-xl" />
          {media.format === "gif" && (
            <span className="absolute bottom-1 left-1 rounded bg-ink/80 px-1 text-[10px] font-black text-white">GIF</span>
          )}
        </button>
        <button
          type="button"
          onClick={() => onChange(undefined)}
          aria-label={`Remove picture from question ${index + 1}`}
          className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-ink text-white shadow-card focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
        >
          <X className="size-3.5" strokeWidth={3} aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpenPicker}
      {...dropProps}
      aria-label={`Add a picture to question ${index + 1}`}
      title="Add a photo, PNG or GIF (or drop one here)"
      className={cn(
        "grid size-16 shrink-0 place-items-center rounded-xl border-2 border-dashed transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300",
        over ? "border-brand-500 bg-brand-50 text-brand-700" : needsPicture ? "border-amber-400 bg-amber-50 text-amber-700" : "border-slate-300 bg-white text-ink-soft hover:border-brand-400 hover:text-brand-700",
      )}
    >
      <ImagePlus className="size-6" aria-hidden="true" />
    </button>
  );
}
