import type { Metadata } from "next";
import { SimulatorView } from "./view";

export const metadata: Metadata = { title: "What-if simulator" };

export default function Page() {
  return <SimulatorView />;
}
