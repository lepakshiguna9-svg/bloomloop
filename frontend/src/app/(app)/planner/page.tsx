import type { Metadata } from "next";
import { PlannerView } from "./view";

export const metadata: Metadata = { title: "Recovery planner" };

export default function Page() {
  return <PlannerView />;
}
