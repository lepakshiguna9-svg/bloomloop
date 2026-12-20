// SYNTHETIC demo geography for Hyderabad. Coordinates are approximate area centres,
// not real business addresses. Transport cost is a placeholder distance formula;
// the backend team owns real transport cost computation (see NOTES.md).

import type { Partner, Venue } from "../domain";
import type { TransportCost, WasteBatch } from "../types";

export const venues: Venue[] = [
  { id: "venue-kukatpally", name: "Sri Lakshmi Function Hall", area: "Kukatpally", lat: 17.4948, lon: 78.3996 },
  { id: "venue-secunderabad", name: "Royal Palace Convention", area: "Secunderabad", lat: 17.4399, lon: 78.4983 },
  { id: "venue-gachibowli", name: "Green Meadows Banquet", area: "Gachibowli", lat: 17.4401, lon: 78.3489 },
  { id: "venue-lbnagar", name: "Sapthapadi Gardens", area: "LB Nagar", lat: 17.3457, lon: 78.5522 },
  { id: "venue-madhapur", name: "Shilpa Convention Hall", area: "Madhapur", lat: 17.4504, lon: 78.3808 },
];

/** Straight-line distance in km. */
export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Placeholder: fixed handling cost plus a per-km rate, per kg moved. */
export const TRANSPORT_BASE_PER_KG = 0.2;
export const TRANSPORT_PER_KM_PER_KG = 0.03;

export function transportCostPerKg(venue: Venue, partner: Partner) {
  const raw = TRANSPORT_BASE_PER_KG + TRANSPORT_PER_KM_PER_KG * distanceKm(venue, partner);
  return Math.round(raw * 100) / 100;
}

/** Cost rows for every (batch, partner) pair, minus pairs a partner has rejected. */
export function buildTransportCosts(
  batches: (WasteBatch & { event_id: string })[],
  eventVenue: (eventId: string) => Venue | undefined,
  partners: Partner[],
  rejectedPairs: string[] = [],
): TransportCost[] {
  const rejected = new Set(rejectedPairs);
  const rows: TransportCost[] = [];
  for (const b of batches) {
    const venue = eventVenue(b.event_id);
    if (!venue) continue;
    for (const p of partners) {
      if (rejected.has(`${b.id}|${p.id}`)) continue;
      rows.push({ batch_id: b.id, facility_id: p.id, cost_per_kg: transportCostPerKg(venue, p) });
    }
  }
  return rows;
}
