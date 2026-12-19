"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
    <nav aria-label="Main" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible md:pb-0">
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
                "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium",
                active ? "bg-forest text-ivory" : "text-stone-700 hover:bg-stone-100 hover:text-charcoal",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {label}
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
    <aside className="border-b border-stone-200 bg-white md:sticky md:top-0 md:flex md:h-dvh md:w-64 md:shrink-0 md:flex-col md:border-r md:border-b-0">
      <div className="px-4 py-4 md:px-5 md:py-6">
        <Link href="/" className="inline-flex rounded-lg">
          <Logo />
        </Link>
      </div>

      {/* usePathname suspends on dynamic routes; the fallback is the same nav without the highlight. */}
      <Suspense fallback={<NavList role={role} pathname={null} />}>
        <ActiveNav role={role} />
      </Suspense>

      <div className="flex items-center gap-3 border-t border-stone-200 px-4 py-3 md:mt-auto md:block md:p-4">
        <label htmlFor="role-switch" className="shrink-0 text-xs font-medium text-stone-600 md:mb-1 md:block">
          Viewing as (demo)
        </label>
        <select
          id="role-switch"
          value={role}
          onChange={(e) => setRole(e.target.value as Role)}
          className="w-full min-w-0 rounded-lg border border-stone-300 bg-white px-2 py-2 text-base md:py-1.5 md:text-sm"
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
