import type { ReactNode } from "react";
import { LiveSessionProvider } from "@/lib/live/session";

export default function LiveLayout({ children }: { children: ReactNode }) {
  return <LiveSessionProvider>{children}</LiveSessionProvider>;
}
