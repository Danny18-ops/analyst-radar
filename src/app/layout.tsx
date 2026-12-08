import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { NotificationPoller } from "@/components/NotificationPoller";
import "./globals.css";

export const metadata: Metadata = {
  title: "Analyst Radar",
  description: "Find US analyst roles fast: fresh postings, sponsorship labels, company size and an application tracker.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};
export const viewport: Viewport = { themeColor: "#2357d8" };

const NAV = [
  ["/", "Dashboard"],
  ["/jobs", "Job feed"],
  ["/companies", "Companies"],
  ["/saved", "Saved"],
  ["/tracker", "Tracker"],
  ["/settings", "Settings"],
];

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  return (
    <html lang="en">
      <body>
        {session ? (
          <div className="min-h-screen md:flex">
            <aside className="md:w-52 md:min-h-screen border-b md:border-b-0 md:border-r border-line bg-panel p-3 flex md:flex-col gap-1 overflow-x-auto">
              <Link href="/" className="font-bold text-base px-2 py-1 mb-2 whitespace-nowrap">📡 Analyst Radar</Link>
              {NAV.map(([href, label]) => (
                <Link key={href} href={href} className="px-2 py-1.5 rounded-md hover:bg-bg whitespace-nowrap">{label}</Link>
              ))}
              {session.role === "ADMIN" && (
                <>
                  <Link href="/admin/sources" className="px-2 py-1.5 rounded-md hover:bg-bg whitespace-nowrap">Sources</Link>
                  <Link href="/admin/excluded" className="px-2 py-1.5 rounded-md hover:bg-bg whitespace-nowrap">Excluded (debug)</Link>
                </>
              )}
              <form action="/api/auth/logout" method="post" className="md:mt-auto">
                <button className="px-2 py-1.5 text-muted hover:text-ink whitespace-nowrap">Sign out</button>
              </form>
            </aside>
            <main className="flex-1 p-4 md:p-6 max-w-[1400px]">{children}</main>
            <NotificationPoller />
          </div>
        ) : (
          <main>{children}</main>
        )}
      </body>
    </html>
  );
}
