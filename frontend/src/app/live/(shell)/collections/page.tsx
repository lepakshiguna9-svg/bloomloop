import type { Metadata } from "next";
import { CollectionsView } from "./view";

export const metadata: Metadata = { title: "Collections" };

export default function Page() {
  return <CollectionsView />;
}
