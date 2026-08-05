"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { todayISO } from "@/lib/dates";

const ITEMS = [
  { href: "/", label: "Home", match: (p: string) => p === "/" },
  {
    href: `/day/${todayISO()}`,
    label: "Today",
    match: (p: string) => p.startsWith("/day/"),
  },
  {
    href: "/history",
    label: "History",
    match: (p: string) => p.startsWith("/history"),
  },
  {
    href: "/storage",
    label: "Storage",
    match: (p: string) => p.startsWith("/storage"),
  },
] as const;

export function MobileTabBar() {
  const pathname = usePathname() || "/";

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-[#0b0b0b]/95 backdrop-blur-md md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Primary"
    >
      <ul className="mx-auto grid max-w-[720px] grid-cols-4 px-1 pt-1">
        {ITEMS.map((item) => {
          const active = item.match(pathname);
          return (
            <li key={item.label}>
              <Link
                href={item.href}
                className={`flex min-h-12 flex-col items-center justify-center gap-0.5 text-[0.7rem] ${
                  active ? "text-accent" : "text-muted"
                }`}
              >
                <span
                  className={`h-1 w-1 rounded-full ${
                    active ? "bg-accent" : "bg-transparent"
                  }`}
                />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
