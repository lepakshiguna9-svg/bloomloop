import type { ReactNode } from "react";
import { LiveShell } from "@/components/live/live-shell";

export default function ShellLayout({ children }: { children: ReactNode }) {
  return <LiveShell>{children}</LiveShell>;
}
