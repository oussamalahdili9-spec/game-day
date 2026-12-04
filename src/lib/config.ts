/**
 * Site-wide settings. Change the brand name, prices and limits here and the
 * whole site updates.
 */
export const BRAND_NAME = "Game Day";
export const BRAND_TAGLINE = "Create once, play any way.";
export const SUPPORT_EMAIL = "support@yourdomain.com";

export const PRICING = {
  currency: "$",
  proMonthly: 9,
  proYearly: 79,
};

/** Yearly saving, worked out from the prices above. */
export const YEARLY_SAVING_PERCENT = Math.round(
  (1 - PRICING.proYearly / (PRICING.proMonthly * 12)) * 100,
);

/**
 * Free launch: while this is true, every teacher gets all Pro features for free
 * (all game modes, unlimited sets, AI questions, 8 teams) and the site says so.
 * Change it to false when you start charging for Pro.
 */
export const FREE_LAUNCH = true;

export const LIMITS = {
  free: { questionSets: 5, teams: 4 },
  pro: { questionSets: Infinity, teams: 8 },
};

/**
 * A real quote from a teacher who has used the site. While this is null the
 * login page shows a feature summary instead, so no made-up review is shown.
 */
export const TESTIMONIAL: { quote: string; name: string; role: string } | null = null;
