import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Contours, Jasmine, Marigold, Rose } from "./drawings";

export type AssetName =
  | "hero-garland"
  | "hero-hands"
  | "petal-marigold"
  | "petal-rose"
  | "petal-jasmine"
  | "mandap-night"
  | "after-event"
  | "collection-crates"
  | "output-incense"
  | "output-compost"
  | "output-dye"
  | "output-garland"
  | "petals-loose"
  | "garland-strand"
  | "sorting-table"
  | "texture-paper"
  | "texture-petal-macro"
  | "texture-olive-petals"
  | "panel-predict"
  | "panel-match"
  | "panel-optimize"
  | "panel-coordinate"
  | "panel-verify"
  | "gallery-temple-steps"
  | "petal-marigold-yellow"
  | "petal-rose-pink"
  | "leaf-mango"
  | "texture-petal-swirl";

export type Available = Partial<Record<AssetName, boolean>>;

const ALT: Record<AssetName, string> = {
  "hero-garland": "A heap of marigold garlands, rose petals and jasmine strings",
  "hero-hands": "Cupped hands holding marigolds and rose petals",
  "petal-marigold": "",
  "petal-rose": "",
  "petal-jasmine": "",
  "mandap-night": "A wedding mandap decorated with marigold garlands at night",
  "after-event": "Wilting garlands and petals on a function hall floor the morning after a wedding",
  "collection-crates": "Crates of sorted flowers being loaded into a small delivery vehicle",
  "output-incense": "Handmade incense sticks",
  "output-compost": "A heap of compost with dried petals",
  "output-dye": "Jars of natural flower dye",
  "output-garland": "Garlands remade from reused flowers",
  "petals-loose": "",
  "garland-strand": "",
  "sorting-table": "Flowers sorted into heaps by condition, with plastic and wire removed",
  "texture-paper": "",
  "texture-petal-macro": "",
  "texture-olive-petals": "",
  "panel-predict": "Wedding flowers weighed on a brass scale before the event",
  "panel-match": "Three baskets of flowers sorted as fresh, wilting and dried",
  "panel-optimize": "Streams of petals flowing into three brass bowls",
  "panel-coordinate": "A tempo loaded with crates of flowers at dawn",
  "panel-verify": "A balance weighing compost against fresh marigolds",
  "gallery-temple-steps": "Temple steps covered in fallen marigold and rose petals",
  "petal-marigold-yellow": "",
  "petal-rose-pink": "",
  "leaf-mango": "",
  "texture-petal-swirl": "",
};

/** Drawn stand-in shown until the photo exists, in the same palette. Never a grey box. */
function Fallback({ name }: { name: AssetName }) {
  if (name === "petal-rose" || name === "output-dye") return <Rose className="size-full" />;
  if (name === "petal-jasmine") return <Jasmine className="size-full" />;
  if (name.startsWith("petal") || name.startsWith("hero") || name.startsWith("output"))
    return <Marigold seed={name.length} className="size-full" />;
  // Photo slots: olive ground, contour lines, a marigold.
  return (
    <div className="relative size-full overflow-hidden bg-forest text-sage/30">
      <Contours seed={name.length * 13} className="absolute inset-0 size-full" />
      <Marigold seed={name.length} className="absolute top-1/2 left-1/2 w-2/5 -translate-x-1/2 -translate-y-1/2" />
    </div>
  );
}

/** Full-bleed texture layer behind a section. Renders nothing until the file exists. */
export function Texture({ name, available, className }: { name: AssetName; available: Available; className?: string }) {
  if (!available[name]) return null;
  return <div aria-hidden className={cn("pointer-events-none absolute inset-0 bg-cover bg-center", className)} style={{ backgroundImage: `url(/assets/${name}.webp)` }} />;
}

/**
 * An asset from /public/assets, or its drawn stand-in. `available` comes from the server
 * page, which checks the files at build time.
 */
export function Picture({
  name,
  available,
  sizes,
  className,
  imgClassName,
  priority,
  alt,
  children,
}: {
  name: AssetName;
  available: Available;
  sizes: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  alt?: string;
  children?: ReactNode;
}) {
  const decorative = ALT[name] === "" && alt === undefined;
  return (
    <div className={cn("relative", className)}>
      {available[name] ? (
        <Image
          src={`/assets/${name}.webp`}
          alt={decorative ? "" : (alt ?? ALT[name])}
          fill
          sizes={sizes}
          priority={priority}
          className={cn("object-contain", imgClassName)}
        />
      ) : (
        <div role={decorative ? undefined : "img"} aria-label={decorative ? undefined : (alt ?? ALT[name])} aria-hidden={decorative || undefined} className="size-full">
          <Fallback name={name} />
        </div>
      )}
      {children}
    </div>
  );
}
