"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRightLeft,
  Factory,
  FlaskConical,
  LayoutDashboard,
  Leaf,
  Package,
} from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/batches", label: "Waste batches", icon: Package },
  { href: "/facilities", label: "Facilities", icon: Factory },
  { href: "/allocation", label: "Allocation", icon: ArrowRightLeft },
  { href: "/simulation", label: "Simulation", icon: FlaskConical },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="border-b border-stone-200 bg-white md:sticky md:top-0 md:h-dvh md:w-60 md:shrink-0 md:border-r md:border-b-0">
      <div className="flex items-center gap-2 px-4 py-4 md:px-5 md:py-6">
        <span className="flex size-9 items-center justify-center rounded-xl bg-forest text-ivory">
          <Leaf className="size-5" aria-hidden />
        </span>
        <div className="leading-tight">
          <p className="text-base font-semibold">BloomLoop</p>
          <p className="text-xs text-stone-600">From celebration to circulation</p>
        </div>
      </div>

      <nav
        aria-label="Main"
        className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible md:pb-0"
      >
        {links.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium",
                active
                  ? "bg-forest text-ivory"
                  : "text-stone-700 hover:bg-stone-100 hover:text-charcoal",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
