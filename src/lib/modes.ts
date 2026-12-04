import { Bomb, Castle, Gift, Grid3x3, LayoutGrid, MoveHorizontal } from "lucide-react";
import type { GameMode, ModeId } from "./types";

export const GAME_MODES: GameMode[] = [
  {
    id: "tile-grid",
    name: "Classic Tile Grid",
    tier: "free",
    tagline: "Pick numbered tiles, answer questions, hit power-ups.",
    description:
      "Teams take turns choosing a numbered tile. Most tiles hide a question worth points, and a few hide power-ups that can swing the game.",
    rules: [
      "A team picks any numbered tile on the board.",
      "Answer correctly to win the tile's points. A wrong answer scores nothing.",
      "Power-up tiles add bonus points, steal from the leader or swap scores.",
      "When every tile is open, the team with the most points wins.",
    ],
    bestFor: "Vocabulary review and end-of-unit quizzes",
    accent: "brand",
    icon: LayoutGrid,
  },
  {
    id: "tug-of-war",
    name: "Tug of War",
    tier: "free",
    tagline: "Teams answer to pull the rope across the center line.",
    description:
      "Two teams face off on one rope. Every correct answer drags the knot one step toward your side. Pull it over your line to win.",
    rules: [
      "Split the class into two teams.",
      "Read a question to both teams. The first team with the right answer pulls.",
      "Each correct answer moves the knot one step toward that team.",
      "Pull the knot across your line to win the round.",
    ],
    bestFor: "Fast head-to-head practice like times tables",
    accent: "emerald",
    icon: MoveHorizontal,
  },
  {
    id: "mystery-box",
    name: "Mystery Box",
    tier: "free",
    tagline: "Answer correctly, then choose to Keep or Give the mystery points.",
    description:
      "Every correct answer earns a sealed box. Keep it for yourself or give it to a rival team, then open it. It might be a big win or a nasty surprise.",
    rules: [
      "Answer a question correctly to earn a mystery box.",
      "Choose to Keep the box or Give it to another team.",
      "Open it: points can be positive, negative or doubled.",
      "Highest score after the last question wins.",
    ],
    bestFor: "Mixed-ability classes where anyone can still win",
    accent: "amber",
    icon: Gift,
  },
  {
    id: "bomb-defusal",
    name: "Bomb Defusal",
    tier: "pro",
    tagline: "Rapid-fire countdown timer; pass the bomb before it explodes.",
    description:
      "A countdown ticks on screen while teams fire off quick answers. Answer right to pass the bomb on. Hold it when the timer hits zero and you lose a life.",
    rules: [
      "The bomb starts with one team and a hidden countdown.",
      "Answer correctly to pass the bomb to the next team.",
      "If the timer runs out while you hold it, your team loses a life.",
      "The last team with lives left wins.",
    ],
    bestFor: "Quick recall drills and warm-ups",
    accent: "coral",
    icon: Bomb,
  },
  {
    id: "castle-siege",
    name: "Castle Siege",
    tier: "pro",
    tagline: "Earn coins from right answers to shield your castle or attack rivals.",
    description:
      "Each team guards a castle. Correct answers earn coins to spend on shields or on catapult attacks against other castles.",
    rules: [
      "Every team starts with a castle and 3 walls.",
      "Correct answers earn coins.",
      "Spend coins to add a shield or attack another team's walls.",
      "The last castle standing, or the strongest at the end, wins.",
    ],
    bestFor: "Longer review lessons with a strategy twist",
    accent: "sky",
    icon: Castle,
  },
  {
    id: "connect-4",
    name: "Connect 4 Grid",
    tier: "pro",
    tagline: "Claim squares on a board to block opponents and connect a line.",
    description:
      "Answer to drop your team's counter into the grid. Plan ahead, block your rivals and be the first to connect four in a row.",
    rules: [
      "Teams take turns answering questions.",
      "A correct answer lets you drop a counter into any column.",
      "Block the other team when they have three in a row.",
      "First to connect four in a line, any direction, wins.",
    ],
    bestFor: "Two-team showdowns and test prep",
    accent: "rose",
    icon: Grid3x3,
  },
];

export const FREE_MODES = GAME_MODES.filter((m) => m.tier === "free");

export function getMode(id: ModeId): GameMode {
  return GAME_MODES.find((m) => m.id === id) ?? GAME_MODES[0];
}
