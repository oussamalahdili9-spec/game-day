import { FREE_LAUNCH } from "./config";
import type { Plan } from "./types";

/** True when this teacher can use Pro features: on the Pro plan, or during the free launch. */
export function hasPro(plan: Plan | null | undefined): boolean {
  return FREE_LAUNCH || plan === "pro";
}
