// Approximate area centres in and around Hyderabad. They stand in for a map picker: the person
// picks an area and the API receives its coordinates. They are not street addresses.
export interface Area {
  id: string;
  name: string;
  lat: number;
  lon: number;
}

export const AREAS: Area[] = [
  { id: "kukatpally", name: "Kukatpally", lat: 17.4948, lon: 78.3996 },
  { id: "secunderabad", name: "Secunderabad", lat: 17.4399, lon: 78.4983 },
  { id: "gachibowli", name: "Gachibowli", lat: 17.4401, lon: 78.3489 },
  { id: "lbnagar", name: "LB Nagar", lat: 17.3457, lon: 78.5522 },
  { id: "madhapur", name: "Madhapur", lat: 17.4504, lon: 78.3808 },
  { id: "banjara", name: "Banjara Hills", lat: 17.4126, lon: 78.4482 },
  { id: "jubilee", name: "Jubilee Hills", lat: 17.4326, lon: 78.4071 },
  { id: "uppal", name: "Uppal", lat: 17.4058, lon: 78.5591 },
  { id: "miyapur", name: "Miyapur", lat: 17.4969, lon: 78.3548 },
  { id: "shamshabad", name: "Shamshabad", lat: 17.2403, lon: 78.4294 },
];

export function areaById(id: string): Area {
  return AREAS.find((a) => a.id === id) ?? AREAS[0];
}

/** Closest known area name for a coordinate pair, for display only. */
export function areaNear(lat: number, lon: number): string {
  let best = AREAS[0];
  let bestD = Infinity;
  for (const a of AREAS) {
    const d = (a.lat - lat) ** 2 + (a.lon - lon) ** 2;
    if (d < bestD) {
      best = a;
      bestD = d;
    }
  }
  return best.name;
}

export const FLOWERS = [
  "rose", "marigold", "jasmine", "tuberose", "chrysanthemum", "lily", "carnation", "orchid",
  "gerbera", "lotus", "gladiolus", "hydrangea", "lavender", "gypsophila", "foliage", "other",
] as const;

export const CONDITIONS = ["fresh", "wilting", "dried", "damaged"] as const;

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ");

/** `datetime-local` value for a Date in the browser's time zone. */
export function toLocalInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
