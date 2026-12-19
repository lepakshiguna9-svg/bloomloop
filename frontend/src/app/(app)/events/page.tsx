import type { Metadata } from "next";
import { EventsView } from "./view";

export const metadata: Metadata = { title: "Events" };

export default function Page() {
  return <EventsView />;
}
