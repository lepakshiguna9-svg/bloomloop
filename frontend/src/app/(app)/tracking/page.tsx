import type { Metadata } from "next";
import { TrackingView } from "./view";

export const metadata: Metadata = { title: "Recovery tracking" };

export default function Page() {
  return <TrackingView />;
}
