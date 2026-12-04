/**
 * Prepare a picture before saving it in the browser:
 * - GIFs are kept exactly as they are, so animations keep playing.
 * - Large photos and PNGs are resized to fit 1600px and re-encoded (WebP when the
 *   browser supports it, otherwise JPEG, or PNG when the image has transparency).
 */
export const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
export const ACCEPT_ATTR = ".png,.jpg,.jpeg,.webp,.gif,image/png,image/jpeg,image/webp,image/gif";

const MAX_DIMENSION = 1600;
const KEEP_IF_UNDER_BYTES = 350 * 1024;
const MAX_GIF_BYTES = 15 * 1024 * 1024;
const MAX_IMAGE_BYTES = 30 * 1024 * 1024;

export interface PreparedImage {
  blob: Blob;
  format: "image" | "gif";
  originalBytes: number;
  bytes: number;
  compressed: boolean;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1048576) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1048576).toFixed(1)} MB`;
}

function guessType(file: File): string {
  if (file.type) return file.type;
  const ext = file.name.split(".").pop()?.toLowerCase();
  return ext === "gif" ? "image/gif" : ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
}

async function decode(file: Blob): Promise<{ source: CanvasImageSource; width: number; height: number; close: () => void }> {
  if ("createImageBitmap" in window) {
    try {
      const bmp = await createImageBitmap(file);
      return { source: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch {
      /* fall back to an <img> element */
    }
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  await img.decode();
  return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
}

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

function hasTransparency(source: CanvasImageSource, w: number, h: number): boolean {
  const size = 64;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return true;
  ctx.drawImage(source, 0, 0, w, h, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size).data;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
  return false;
}

export async function prepareImage(file: File): Promise<PreparedImage> {
  const type = guessType(file);
  if (!ACCEPTED_TYPES.includes(type)) throw new Error("Please choose a PNG, JPG, WebP or GIF picture.");

  if (type === "image/gif") {
    if (file.size > MAX_GIF_BYTES) throw new Error(`That GIF is ${formatBytes(file.size)}. Please use one under ${formatBytes(MAX_GIF_BYTES)}.`);
    return { blob: file, format: "gif", originalBytes: file.size, bytes: file.size, compressed: false };
  }
  if (file.size > MAX_IMAGE_BYTES) throw new Error(`That picture is ${formatBytes(file.size)}. Please use one under ${formatBytes(MAX_IMAGE_BYTES)}.`);

  const img = await decode(file);
  try {
    const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
    if (scale === 1 && file.size <= KEEP_IF_UNDER_BYTES) {
      return { blob: file, format: "image", originalBytes: file.size, bytes: file.size, compressed: false };
    }
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("This browser can't resize pictures.");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img.source, 0, 0, w, h);

    const transparent = type !== "image/jpeg" && hasTransparency(img.source, img.width, img.height);
    let out = await canvasBlob(canvas, "image/webp", 0.86);
    if (!out || out.type !== "image/webp") {
      out = transparent ? await canvasBlob(canvas, "image/png") : await canvasBlob(canvas, "image/jpeg", 0.86);
    }
    if (!out || (out.size >= file.size && scale === 1)) {
      return { blob: file, format: "image", originalBytes: file.size, bytes: file.size, compressed: false };
    }
    return { blob: out, format: "image", originalBytes: file.size, bytes: out.size, compressed: true };
  } finally {
    img.close();
  }
}

export function isImageFile(file: File): boolean {
  return ACCEPTED_TYPES.includes(guessType(file));
}

/** "red-apple_2.png" → "red apple 2" */
export function answerFromFilename(name: string): string {
  return name
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[_\-.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
