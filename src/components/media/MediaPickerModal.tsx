"use client";

import { motion } from "framer-motion";
import { Check, Images, Link2, Search, Upload } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { ACCEPT_ATTR, formatBytes, prepareImage } from "@/lib/media/process";
import { presetMedia, searchPresets, type MediaPreset } from "@/lib/media/presets";
import { saveMediaBlob } from "@/lib/media/store";
import type { QuestionMedia } from "@/lib/types";
import { cn } from "@/lib/utils";
import { MediaView } from "./MediaView";

type Tab = "upload" | "link" | "samples";

/** Save a picture file into the browser and describe it as question media. */
export async function mediaFromFile(file: File): Promise<{ media: QuestionMedia; note: string }> {
  const prepared = await prepareImage(file);
  const id = await saveMediaBlob(prepared.blob, file.name);
  const note = prepared.compressed
    ? `Compressed from ${formatBytes(prepared.originalBytes)} to ${formatBytes(prepared.bytes)}.`
    : prepared.format === "gif"
      ? `Animated GIF kept as is (${formatBytes(prepared.bytes)}).`
      : `Saved (${formatBytes(prepared.bytes)}).`;
  return { media: { kind: "upload", src: id, format: prepared.format, name: file.name }, note };
}

function looksLikeImageUrl(value: string): boolean {
  try {
    const u = new URL(value.trim());
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export function MediaPickerModal({
  open,
  onClose,
  onPick,
  /** Suggested answer from a sample picture, offered to the editor. */
  onSuggestAnswer,
}: {
  open: boolean;
  onClose: () => void;
  /** note: what happened to an uploaded file, e.g. "Compressed from 4.2 MB to 310 KB." */
  onPick: (media: QuestionMedia, note?: string) => void;
  onSuggestAnswer?: (answer: string) => void;
}) {
  const [tab, setTab] = useState<Tab>("upload");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [url, setUrl] = useState("");
  const [urlOk, setUrlOk] = useState<boolean | null>(null);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<"All" | MediaPreset["group"]>("All");
  const fileRef = useRef<HTMLInputElement>(null);
  const inputId = useId();

  useEffect(() => {
    if (!open) return;
    setError(null);
    setNote(null);
    setBusy(false);
    setUrl("");
    setUrlOk(null);
  }, [open]);

  const takeFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const { media, note } = await mediaFromFile(file);
      setNote(note);
      onPick(media, note);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "That picture couldn't be used.");
    } finally {
      setBusy(false);
    }
  };

  const takeUrl = () => {
    const value = url.trim();
    if (!looksLikeImageUrl(value)) {
      setError("Paste a full web address that starts with https://");
      return;
    }
    if (urlOk === false) {
      setError("That address didn't load as a picture. Check it's a direct link to an image or GIF.");
      return;
    }
    onPick({ kind: "url", src: value, format: /\.gif($|\?)/i.test(value) ? "gif" : "image", name: value.split("/").pop()?.split("?")[0] || "Web picture" });
    onClose();
  };

  const tabs: Array<{ id: Tab; label: string; icon: typeof Upload }> = [
    { id: "upload", label: "Upload", icon: Upload },
    { id: "link", label: "Paste a link", icon: Link2 },
    { id: "samples", label: "Samples", icon: Images },
  ];
  const presets = searchPresets(query, group);

  return (
    <Modal open={open} onClose={onClose} title="Add a picture" size="lg">
      <div className="flex flex-col gap-5">
        <div role="tablist" aria-label="Picture source" className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1.5">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => {
                  setTab(t.id);
                  setError(null);
                }}
                className={cn(
                  "relative flex h-11 items-center justify-center gap-2 rounded-xl font-display text-sm font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300 sm:text-base",
                  tab === t.id ? "text-ink" : "text-ink-soft hover:text-ink",
                )}
              >
                {tab === t.id && <motion.span layoutId="media-tab" className="absolute inset-0 rounded-xl bg-white shadow-card" />}
                <Icon className="relative size-4" aria-hidden="true" />
                <span className="relative">{t.label}</span>
              </button>
            );
          })}
        </div>

        {tab === "upload" && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              takeFile(e.dataTransfer.files?.[0]);
            }}
            className={cn(
              "flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed px-6 py-10 text-center transition",
              dragging ? "border-brand-500 bg-brand-50" : "border-slate-300 bg-slate-50",
            )}
          >
            <span className="grid size-14 place-items-center rounded-2xl bg-brand-600 text-white">
              <Upload className="size-7" aria-hidden="true" />
            </span>
            <p className="font-display text-xl font-black text-ink">Drag a picture here</p>
            <p className="text-sm text-ink-soft">PNG, JPG, WebP or animated GIF. Big photos are shrunk automatically, and GIFs keep their animation.</p>
            <input
              ref={fileRef}
              id={inputId}
              type="file"
              accept={ACCEPT_ATTR}
              className="sr-only"
              onChange={(e) => {
                takeFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <Button onClick={() => fileRef.current?.click()} loading={busy} data-autofocus>
              Choose a file
            </Button>
          </div>
        )}

        {tab === "link" && (
          <div className="flex flex-col gap-3">
            <label htmlFor={`${inputId}-url`} className="font-display font-extrabold text-ink">
              Direct link to a picture or GIF
            </label>
            <input
              id={`${inputId}-url`}
              data-autofocus
              type="url"
              inputMode="url"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setUrlOk(null);
                setError(null);
              }}
              placeholder="https://example.com/picture.gif"
              className="h-12 rounded-xl border-2 border-slate-200 px-4 text-base text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
            />
            {looksLikeImageUrl(url) && (
              <div className="relative h-56">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url.trim()}
                  alt="Preview of the linked picture"
                  onLoad={() => setUrlOk(true)}
                  onError={() => setUrlOk(false)}
                  className={cn("mx-auto h-full max-w-full rounded-2xl object-contain ring-1 ring-slate-200", urlOk === false && "hidden")}
                />
                {urlOk === false && (
                  <p className="grid h-full place-items-center rounded-2xl bg-coral-50 px-4 text-center font-semibold text-coral-700">
                    This link didn&apos;t load as a picture.
                  </p>
                )}
              </div>
            )}
            <p className="text-sm text-ink-soft">
              Tip: right-click a picture on the web and choose &quot;Copy image address&quot;. If that website removes it later, it stops showing here.
            </p>
            <Button onClick={takeUrl} className="self-start" disabled={!url.trim()}>
              Use this picture
            </Button>
          </div>
        )}

        {tab === "samples" && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
                <label htmlFor={`${inputId}-q`} className="sr-only">
                  Search sample pictures
                </label>
                <input
                  id={`${inputId}-q`}
                  data-autofocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search: animal, weather, food…"
                  className="h-11 w-full rounded-xl border-2 border-slate-200 pl-10 pr-3 text-base text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                />
              </div>
              <div className="flex gap-1 rounded-xl bg-slate-100 p-1" role="group" aria-label="Picture type">
                {(["All", "PNG", "GIF", "Photo"] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={group === g}
                    onClick={() => setGroup(g)}
                    className={cn("h-9 rounded-lg px-3 text-sm font-bold", group === g ? "bg-white text-ink shadow-card" : "text-ink-soft hover:text-ink")}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
            {presets.length ? (
              <ul className="grid max-h-[46vh] grid-cols-3 gap-3 overflow-y-auto p-1 sm:grid-cols-4">
                {presets.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onPick(presetMedia(p));
                        onSuggestAnswer?.(p.answer);
                        onClose();
                      }}
                      className="group flex w-full flex-col items-stretch gap-1.5 rounded-2xl bg-white p-2 text-left ring-1 ring-slate-200 transition hover:ring-2 hover:ring-brand-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
                    >
                      <MediaView media={presetMedia(p)} className="aspect-square p-2" rounded="rounded-xl" />
                      <span className="flex items-center justify-between gap-1 px-1 text-sm font-bold text-ink">
                        {p.name}
                        <span className="rounded bg-slate-100 px-1.5 text-[11px] font-extrabold text-ink-soft">{p.group}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl bg-slate-50 px-4 py-8 text-center text-ink-soft">No samples match “{query}”.</p>
            )}
            <p className="text-sm text-ink-soft">Sample pictures are built in, so they always work, even offline.</p>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-xl bg-coral-50 px-4 py-3 font-semibold text-coral-700">
            {error}
          </p>
        )}
        {note && !error && (
          <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700" aria-live="polite">
            <Check className="size-4" aria-hidden="true" /> {note}
          </p>
        )}
      </div>
    </Modal>
  );
}
