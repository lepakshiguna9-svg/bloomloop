import { PageFade } from "@/components/motion-ui";

// A template re-mounts on every navigation, so each screen eases in.
export default function Template({ children }: { children: React.ReactNode }) {
  return <PageFade>{children}</PageFade>;
}
