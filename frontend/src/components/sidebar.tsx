"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Suspense } from "react";
import {
  CalendarHeart,
  Factory,
  FlaskConical,
  LayoutDashboard,
  Route,
  ScanSearch,
  Settings,
  Sprout,
  Truck,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/domain";
import { roleLabel } from "@/lib/format";
import { setRole, useAppState } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/logo";
import { Contours } from "@/components/landing/drawings";

const ALL: Role[] = ["organizer", "recycler", "collector", "admin"];

const links: { href: string; label: string; icon: LucideIcon; roles: Role[] }[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, roles: ALL },
  { href: "/events", label: "Events", icon: CalendarHeart, roles: ["organizer", "admin"] },
  { href: "/partners", label: "Partner network", icon: Factory, roles: ["recycler", "admin"] },
  { href: "/planner", label: "Recovery planner", icon: Route, roles: ["admin"] },
  { href: "/simulator", label: "What-if simulator", icon: FlaskConical, roles: ["admin"] },
  { href: "/collections", label: "Collections", icon: Truck, roles: ["recycler", "collector", "admin"] },
  { href: "/tracking", label: "Recovery tracking", icon: ScanSearch, roles: ["organizer", "recycler", "admin"] },
  { href: "/impact", label: "Impact", icon: Sprout, roles: ["organizer", "admin"] },
  { href: "/settings", label: "Settings", icon: Settings, roles: ALL },
];

function NavList({ role, pathname }: { role: Role; pathname: string | null }) {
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
                <motion.span
                  layoutId="nav-pill"
                  className="absolute inset-0 rounded-xl bg-marigold"
                  transition={{ duration: 0.55, ease: [0.65, 0.05, 0, 1] }}
                />
              )}
              <Icon className="relative size-4" aria-hidden />
              <span className="relative">{label}</span>
            </Link>
          );
        })}
    </nav>
  );
}

function ActiveNav({ role }: { role: Role }) {
  return <NavList role={role} pathname={usePathname()} />;
}

export function Sidebar() {
  const { role } = useAppState();

  return (
    <aside className="on-dark relative overflow-hidden bg-forest md:sticky md:top-0 md:flex md:h-dvh md:w-64 md:shrink-0 md:flex-col">
      <Contours seed={31} className="absolute inset-0 size-full text-sage/10" />
      <div className="relative px-4 py-4 md:px-5 md:py-6">
        <Link href="/" className="inline-flex rounded-lg">
          <Logo inverted />
        </Link>
      </div>

      {/* usePathname suspends on dynamic routes; the fallback is the same nav without the highlight. */}
      <Suspense fallback={<NavList role={role} pathname={null} />}>
        <ActiveNav role={role} />
      </Suspense>

      <div className="relative flex items-center gap-3 border-t border-sage/20 px-4 py-3 md:mt-auto md:block md:p-4">
        <label htmlFor="role-switch" className="shrink-0 text-xs font-bold uppercase text-sage md:mb-1.5 md:block">
          Viewing as (demo)
        </label>
        <select
          id="role-switch"
          value={role}
          onChange={(e) => setRole(e.target.value as Role)}
          className="w-full min-w-0 rounded-xl border border-sage/30 bg-olive-2 px-2.5 py-2 text-base text-ivory md:py-2 md:text-sm"
        >
          {ALL.map((r) => (
            <option key={r} value={r}>
              {roleLabel[r]}
            </option>
          ))}
        </select>
      </div>
    </aside>
  );
}
