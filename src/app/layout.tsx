import type { Metadata, Viewport } from "next";
import { getSession } from "@/lib/auth";
import { NavBar } from "@/components/NavBar";
import { NotificationPoller } from "@/components/NotificationPoller";
import "./globals.css";

export const metadata: Metadata = {
  title: "Analyst Radar",
  description: "Find US analyst roles fast: fresh postings, sponsorship labels, company size and an application tracker.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};
export const viewport: Viewport = { themeColor: "#2557d6" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  return (
    <html lang="en">
      <body>
        {session ? (
          <>
            <NavBar isAdmin={session.role === "ADMIN"} />
            <main className="mx-auto max-w-6xl px-4 md:px-6 py-6">{children}</main>
            <NotificationPoller />
          </>
        ) : (
          <main>{children}</main>
        )}
      </body>
    </html>
  );
}
