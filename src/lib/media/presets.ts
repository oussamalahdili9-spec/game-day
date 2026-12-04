import type { QuestionMedia } from "@/lib/types";

/** Built-in sample pictures (in public/media/presets) so media questions can be tried right away. */
export interface MediaPreset {
  id: string;
  name: string;
  answer: string;
  group: "PNG" | "GIF" | "Photo";
  keywords: string[];
  src: string;
  /** Lesson words this picture can stand for (used when importing lessons). */
  matches?: string[];
  /** Question to ask with this picture, when "What is this?" doesn't fit. */
  prompt?: string;
}

export const MEDIA_PRESETS: MediaPreset[] = [
  { id: "cat", name: "Cat", answer: "A cat", group: "PNG", keywords: ["animal", "pet", "kitten"], src: "/media/presets/cat.png", matches: ["cat", "cats", "kitten"] },
  { id: "dog", name: "Dog", answer: "A dog", group: "PNG", keywords: ["animal", "pet", "puppy"], src: "/media/presets/dog.png", matches: ["dog", "dogs", "puppy"] },
  { id: "elephant", name: "Elephant", answer: "An elephant", group: "PNG", keywords: ["animal", "zoo", "big"], src: "/media/presets/elephant.png", matches: ["elephant", "elephants"] },
  { id: "apple", name: "Apple", answer: "An apple", group: "PNG", keywords: ["food", "fruit", "red"], src: "/media/presets/apple.png", matches: ["apple", "apples"] },
  { id: "banana", name: "Banana", answer: "A banana", group: "PNG", keywords: ["food", "fruit", "yellow"], src: "/media/presets/banana.png", matches: ["banana", "bananas"] },
  { id: "sun", name: "Sun", answer: "Sunny", group: "PNG", keywords: ["weather", "sunny", "hot"], src: "/media/presets/sun.png", matches: ["sun", "sunny"], prompt: "What's the weather like?" },
  { id: "umbrella", name: "Umbrella", answer: "An umbrella", group: "PNG", keywords: ["weather", "rain", "rainy"], src: "/media/presets/umbrella.png", matches: ["umbrella", "umbrellas"] },
  { id: "bus", name: "Bus", answer: "A bus", group: "PNG", keywords: ["transport", "school", "vehicle"], src: "/media/presets/bus.png", matches: ["bus", "school bus"] },
  { id: "book", name: "Book", answer: "A book", group: "PNG", keywords: ["school", "classroom", "read"], src: "/media/presets/book.png", matches: ["book", "books"] },
  { id: "clock", name: "Clock", answer: "A clock", group: "GIF", keywords: ["time", "o'clock", "animated"], src: "/media/presets/clock.gif", matches: ["clock", "clocks"] },
  { id: "rain", name: "Rain cloud", answer: "It's rainy", group: "GIF", keywords: ["weather", "rainy", "cloud", "animated"], src: "/media/presets/rain-cloud.gif", matches: ["rain", "rainy"], prompt: "What's the weather like?" },
  { id: "ball", name: "Bouncing ball", answer: "A ball", group: "GIF", keywords: ["toy", "sport", "bounce", "animated"], src: "/media/presets/bouncing-ball.gif", matches: ["ball", "balls"] },
  { id: "star", name: "Spinning star", answer: "A star", group: "GIF", keywords: ["shape", "space", "animated"], src: "/media/presets/spinning-star.gif", matches: ["star", "stars"] },
  { id: "beach", name: "Beach", answer: "A beach", group: "Photo", keywords: ["place", "holiday", "sea", "summer"], src: "/media/presets/beach.jpg", matches: ["beach", "beaches", "seaside"], prompt: "Where is this?" },
  { id: "mountains", name: "Mountains", answer: "Mountains", group: "Photo", keywords: ["place", "nature", "countryside"], src: "/media/presets/mountains.jpg", matches: ["mountain", "mountains"], prompt: "Where is this?" },
];

export function presetMedia(p: MediaPreset): QuestionMedia {
  return { kind: "preset", src: p.src, format: p.group === "GIF" ? "gif" : "image", name: p.name };
}

export function findPreset(id: string): MediaPreset | undefined {
  return MEDIA_PRESETS.find((p) => p.id === id);
}

export function searchPresets(query: string, group: "All" | MediaPreset["group"]): MediaPreset[] {
  const q = query.trim().toLowerCase();
  return MEDIA_PRESETS.filter(
    (p) =>
      (group === "All" || p.group === group) &&
      (!q || p.name.toLowerCase().includes(q) || p.keywords.some((k) => k.includes(q)) || p.answer.toLowerCase().includes(q)),
  );
}

/** A built-in picture for a lesson word, e.g. "apples" → the apple picture. */
export function presetForWord(word: string): MediaPreset | undefined {
  const k = word.toLowerCase().replace(/’/g, "'").trim();
  return MEDIA_PRESETS.find((p) => (p.matches ?? [p.id]).some((m) => m.replace(/’/g, "'") === k));
}
