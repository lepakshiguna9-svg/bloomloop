import type { Metadata } from "next";
import { ProfileView } from "./view";

export const metadata: Metadata = { title: "Collector profile" };

export default function Page() {
  return <ProfileView />;
}
