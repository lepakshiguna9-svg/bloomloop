import { existsSync } from "node:fs";
import path from "node:path";
import { Hero } from "@/components/landing/hero";
import { BeforeAfter, LoopSequence } from "@/components/landing/journey";
import { Fan, Gallery, Outro } from "@/components/landing/outro";
import type { AssetName, Available } from "@/components/landing/picture";
import { Intro } from "@/components/landing/intro";
import { Scene } from "@/components/landing/scene";
import { Manifesto, Signature } from "@/components/landing/story";

const ASSETS: AssetName[] = [
  "hero-garland",
  "hero-hands",
  "petal-marigold",
  "petal-rose",
  "petal-jasmine",
  "mandap-night",
  "after-event",
  "collection-crates",
  "output-incense",
  "output-compost",
  "output-dye",
  "output-garland",
  "petals-loose",
  "garland-strand",
  "sorting-table",
  "texture-paper",
  "texture-petal-macro",
  "texture-olive-petals",
  "panel-predict",
  "panel-match",
  "panel-optimize",
  "panel-coordinate",
  "panel-verify",
  "gallery-temple-steps",
  "petal-marigold-yellow",
  "petal-rose-pink",
  "leaf-mango",
  "texture-petal-swirl",
];

/** Which photos exist in public/assets. Missing ones render as drawn stand-ins. */
function availableAssets(): Available {
  const dir = path.join(process.cwd(), "public", "assets");
  return Object.fromEntries(ASSETS.map((a) => [a, existsSync(path.join(dir, `${a}.webp`))]));
}

export default function LandingPage() {
  const available = availableAssets();
  return (
    <Scene>
      <Intro />
      <main>
        <Hero available={available} />
        <Manifesto available={available} />
        <Signature available={available} />
        <BeforeAfter available={available} />
        <LoopSequence available={available} />
        <Gallery available={available} />
        <Fan available={available} />
        <Outro available={available} />
      </main>
    </Scene>
  );
}
