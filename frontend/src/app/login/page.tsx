import type { Metadata } from "next";
import { LoginView } from "./view";

export const metadata: Metadata = { title: "Open the demo" };

export default function Page() {
  return <LoginView />;
}
