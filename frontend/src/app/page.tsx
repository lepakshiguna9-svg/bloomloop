import { existsSync } from "node:fs";
import path from "node:path";
import { Hero } from "@/components/landing/hero";
import { BeforeAfter, LoopSequence } from "@/components/landing/journey";
import { Fan, Gallery, Outro } from "@/components/landing/outro";
import type { AssetName, Available } from "@/components/landing/picture";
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
      <main>
        <Hero available={available} />
        <Manifesto />
        <Signature available={available} />
        <BeforeAfter available={available} />
        <LoopSequence />
        <Gallery available={available} />
        <Fan available={available} />
        <Outro />
      </main>
    </Scene>
  );
}
