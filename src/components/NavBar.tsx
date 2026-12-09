"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "./ThemeToggle";

const LINKS = [
  ["/", "Home"],
  ["/jobs", "Find jobs"],
  ["/tracker", "My jobs"],
  ["/companies", "Companies"],
] as const;

export function NavBar({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <header className="bg-panel border-b border-line sticky top-0 z-20">
      <div className="mx-auto max-w-6xl px-4 md:px-6 h-16 flex items-center gap-6">
        <Link href="/" className="flex items-center gap-2 font-bold text-[18px] shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" width={28} height={28} /> Analyst Radar
        </Link>
        <nav className="flex gap-1 overflow-x-auto" aria-label="Main">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
              className={`px-3 py-2 rounded-lg text-[15px] font-medium whitespace-nowrap ${active(href) ? "text-accent bg-accent-soft" : "text-ink-2 hover:text-ink"}`}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <Link href="/settings" aria-current={active("/settings") ? "page" : undefined} className={`px-3 py-2 rounded-lg text-[15px] font-medium ${active("/settings") || (isAdmin && active("/admin")) ? "text-accent bg-accent-soft" : "text-ink-2 hover:text-ink"}`}>Settings</Link>
          <form action="/api/auth/logout" method="post"><button className="px-3 py-2 text-[15px] text-muted hover:text-ink">Sign out</button></form>
        </div>
      </div>
    </header>
  );
}
