"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Suspense, useEffect, type ReactNode } from "react";
import { CalendarHeart, Factory, LayoutDashboard, LogOut, Route, Truck, UserRound, type LucideIcon } from "lucide-react";
import { Logo } from "@/components/logo";
import { Contours } from "@/components/landing/drawings";
import { Button } from "@/components/ui";
import { liveRoleLabel, useLiveSession, type LiveRole } from "@/lib/live/session";
import { cn } from "@/lib/utils";

const OWNERS: LiveRole[] = ["organizer", "decorator"];
const links: { href: string; label: string; icon: LucideIcon; roles: LiveRole[] }[] = [
  { href: "/live/dashboard", label: "Overview", icon: LayoutDashboard, roles: ["organizer", "decorator", "recycler", "collector", "admin"] },
  { href: "/live/events", label: "Events", icon: CalendarHeart, roles: [...OWNERS, "admin"] },
  { href: "/live/partners", label: "Partner network", icon: Factory, roles: ["recycler", "admin", ...OWNERS] },
  { href: "/live/planner", label: "Recovery planner", icon: Route, roles: ["admin"] },
  { href: "/live/collections", label: "Collections", icon: Truck, roles: ["recycler", "collector", "admin", ...OWNERS] },
  { href: "/live/profile", label: "Collector profile", icon: UserRound, roles: ["collector"] },
];

function NavList({ role, pathname }: { role: LiveRole; pathname: string | null }) {
  return (
    <nav aria-label="Main" className="relative flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible md:pb-0">
      {links
        .filter((l) => l.roles.includes(role))
        .map(({ href, label, icon: Icon }) => {
          const active = pathname !== null && (pathname === href || pathname.startsWith(`${href}/`));
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold transition-colors duration-300",
                active ? "text-charcoal" : "text-mist hover:text-marigold",
              )}
            >
              {active && (
                <motion.span layoutId="live-nav-pill" className="absolute inset-0 rounded-xl bg-marigold" transition={{ duration: 0.55, ease: [0.65, 0.05, 0, 1] }} />
              )}
              <Icon className="relative size-4" aria-hidden />
              <span className="relative">{label}</span>
            </Link>
          );
        })}
    </nav>
  );
}

function ActiveNav({ role }: { role: LiveRole }) {
  return <NavList role={role} pathname={usePathname()} />;
}

export function LiveShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { status, user, error, refresh, logout } = useLiveSession();

  useEffect(() => {
    if (status === "signed-out") router.replace("/live/signin");
    if (status === "needs-onboarding") router.replace("/live/onboard");
  }, [status, router]);

  if (status === "error") {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-4">
        <h1 className="display text-2xl text-forest">Cannot reach the server</h1>
        <p role="alert" className="text-sm text-olive-2">{error}</p>
        <div className="flex gap-2">
          <Button onClick={() => void refresh()}>Try again</Button>
          <Button variant="secondary" onClick={logout}>Sign out</Button>
        </div>
      </div>
    );
  }
  if (status !== "ready" || !user) {
    return (
      <div className="grid min-h-dvh place-items-center" role="status">
        <p className="text-sm text-olive-2">Loading your workspace</p>
      </div>
    );
  }

  return (
    <div className="min-h-dvh md:flex">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-[url('/assets/texture-paper.webp')] bg-auto bg-repeat opacity-60 mix-blend-multiply" />
      <a href="#main" className="sr-only rounded-lg bg-forest px-3 py-2 text-sm font-medium text-ivory focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50">
        Skip to content
      </a>
      <aside className="on-dark relative overflow-hidden bg-forest md:sticky md:top-0 md:flex md:h-dvh md:w-64 md:shrink-0 md:flex-col">
        <Contours seed={31} className="absolute inset-0 size-full text-sage/10" />
        <div className="relative px-4 py-4 md:px-5 md:py-6">
          <Link href="/" className="inline-flex rounded-lg">
            <Logo inverted />
          </Link>
        </div>
        <Suspense fallback={<NavList role={user.role} pathname={null} />}>
          <ActiveNav role={user.role} />
        </Suspense>
        <div className="relative flex items-center justify-between gap-3 border-t border-sage/20 px-4 py-3 md:mt-auto md:block md:p-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ivory">{user.display_name}</p>
            <p className="text-xs font-bold uppercase text-sage">{liveRoleLabel[user.role]}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              router.replace("/live/signin");
            }}
            className="flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-2 text-sm font-bold text-mist hover:text-marigold md:mt-3 md:px-0"
          >
            <LogOut className="size-4" aria-hidden />
            Sign out
          </button>
        </div>
      </aside>
      <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-10 sm:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
