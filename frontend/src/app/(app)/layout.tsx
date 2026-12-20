import { Sidebar } from "@/components/sidebar";
import { DemoClock } from "@/components/demo-clock";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh md:flex">
      {/* Paper grain behind every screen. */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-[url('/assets/texture-paper.webp')] bg-auto bg-repeat opacity-60 mix-blend-multiply" />
      <a
        href="#main"
        className="sr-only rounded-lg bg-forest px-3 py-2 text-sm font-medium text-ivory focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
      >
        Skip to content
      </a>
      <Sidebar />
      <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-10 sm:py-10">
        <div className="mx-auto max-w-6xl">
          <DemoClock />
          {children}
        </div>
      </main>
    </div>
  );
}
