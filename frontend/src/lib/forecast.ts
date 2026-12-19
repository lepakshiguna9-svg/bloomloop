// BloomForecast: transparent rule-based estimate (project context, section 6).
// No machine learning and no claimed accuracy. Every factor is shown to the user.
// Temporary client-side copy; move to the backend forecasting Lambda when it exists.

import type { DecorationLevel, EventType, FlowerLine, Forecast } from "./domain";

/** Share of purchased decoration flowers assumed to be discarded after the event. */
export const DISCARD_SHARE = 0.9;

/** Average floral waste per function-hall ceremony reported by a 2021 Hyderabad study. */
export const REFERENCE_KG = 136.91;

/** Guest count we treat as a "typical" ceremony for scaling. A planning assumption. */
export const REFERENCE_GUESTS = 400;

export const DECORATION_FACTOR: Record<DecorationLevel, number> = {
  simple: 0.5,
  standard: 1,
  grand: 1.6,
};

export const EVENT_TYPE_FACTOR: Record<EventType, number> = {
  wedding: 1,
  reception: 0.8,
  engagement: 0.6,
  festival: 1.2,
  corporate: 0.4,
};

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function forecastWaste(input: {
  type: EventType;
  guest_count: number;
  decoration: DecorationLevel;
  flowers: FlowerLine[];
}): Forecast {
  const purchased = input.flowers.reduce((s, f) => s + (f.quantity_kg > 0 ? f.quantity_kg : 0), 0);

  if (purchased > 0) {
    return {
      kg: Math.round(purchased * DISCARD_SHARE),
      method: "inventory",
      assumptions: [
        `Based on ${purchased.toLocaleString("en-IN")} kg of decoration flowers declared for the event.`,
        `Assumes ${Math.round(DISCARD_SHARE * 100)}% of purchased flowers are discarded afterwards.`,
        "Rounded to the nearest kg.",
      ],
    };
  }

  const guestFactor = clamp(input.guest_count / REFERENCE_GUESTS, 0.5, 2);
  const kg = Math.round(
    REFERENCE_KG * DECORATION_FACTOR[input.decoration] * EVENT_TYPE_FACTOR[input.type] * guestFactor,
  );
  return {
    kg,
    method: "reference",
    assumptions: [
      `Starts from ${REFERENCE_KG} kg, the average per function-hall ceremony in a 2021 Hyderabad study.`,
      `Decoration "${input.decoration}" multiplies by ${DECORATION_FACTOR[input.decoration]}.`,
      `Event type "${input.type}" multiplies by ${EVENT_TYPE_FACTOR[input.type]}.`,
      `${input.guest_count} guests against an assumed ${REFERENCE_GUESTS}-guest ceremony multiplies by ${guestFactor.toFixed(2)} (limited to 0.5 to 2).`,
      "Add the flower inventory for a tighter estimate.",
    ],
  };
}
