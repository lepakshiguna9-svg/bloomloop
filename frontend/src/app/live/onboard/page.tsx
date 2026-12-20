import type { Metadata } from "next";
import { OnboardView } from "./view";

export const metadata: Metadata = { title: "Choose your role" };

export default function Page() {
  return <OnboardView />;
}
