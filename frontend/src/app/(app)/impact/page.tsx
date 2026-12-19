import type { Metadata } from "next";
import { ImpactView } from "./view";

export const metadata: Metadata = { title: "Impact" };

export default function Page() {
  return <ImpactView />;
}
