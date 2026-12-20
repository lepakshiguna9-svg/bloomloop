import type { Metadata } from "next";
import { NewEventView } from "./view";

export const metadata: Metadata = { title: "Register event" };

export default function Page() {
  return <NewEventView />;
}
