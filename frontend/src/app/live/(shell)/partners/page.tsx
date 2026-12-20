import type { Metadata } from "next";
import { PartnersView } from "./view";

export const metadata: Metadata = { title: "Partner network" };

export default function Page() {
  return <PartnersView />;
}
