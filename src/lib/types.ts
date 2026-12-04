import type { LucideIcon } from "lucide-react";

export type Plan = "free" | "pro";
export type Billing = "monthly" | "yearly";

export interface User {
  name: string;
  email: string;
  plan: Plan;
  isGuest?: boolean;
}

export interface Question {
  id: string;
  prompt: string;
  answer: string;
}

export type Accent = "brand" | "emerald" | "amber" | "coral" | "sky" | "rose";

export interface QuestionSet {
  id: string;
  title: string;
  subject: string;
  grade: string;
  accent: Accent;
  questions: Question[];
  updatedAt: number;
}

export type ModeId =
  | "tile-grid"
  | "tug-of-war"
  | "mystery-box"
  | "bomb-defusal"
  | "castle-siege"
  | "connect-4";

export interface GameMode {
  id: ModeId;
  name: string;
  tier: Plan;
  tagline: string;
  description: string;
  rules: string[];
  bestFor: string;
  accent: Accent;
  icon: LucideIcon;
}
