import type { Metadata } from "next";
import { Fraunces, IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import Link from "next/link";
import SiteNav from "@/components/SiteNav";
import ConsentGate from "@/components/ConsentGate";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  weight: ["500", "600"],
});
const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-plex-sans",
  weight: ["400", "500", "600"],
});
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-plex-mono",
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Salary-Tools — Salary, tax and HR calculators for India",
  description:
    "Free, accurate salary, tax and HR calculators built for Indian professionals. In-hand salary, HRA, PF, gratuity, TDS and more.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        className={`${fraunces.variable} ${plexSans.variable} ${plexMono.variable}`}
      >
        <ConsentGate />
        <header className="bg-ink sticky top-0 z-40">
          <div className="mx-auto max-w-6xl px-6 py-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <Link href="/" className="font-display text-xl text-white">
              Salary-Tools<span className="text-accentLight">.</span>
            </Link>
            <nav className="text-sm flex items-center gap-4 sm:gap-6">
              <SiteNav />
              <Link href="/blog" className="text-slate-300 hover:text-white">Blog</Link>
              <Link href="/news" className="text-slate-300 hover:text-white">News</Link>
            </nav>
          </div>
        </header>
        <main className="pb-24">{children}</main>
        <footer className="border-t border-slate-200 mt-24">
          <div className="mx-auto max-w-6xl px-6 py-10 flex flex-col sm:flex-row justify-between gap-4">
            <p className="text-xs text-charcoal/50 max-w-md">
              Salary-Tools is an independent project and is not affiliated
              with any employer, government body, or tax authority. Figures
              are estimates for planning purposes — always verify against
              your official payslip or a tax professional.
            </p>
            <div className="flex flex-wrap gap-4 text-xs flex-shrink-0">
              <Link href="/salary-breakup" className="text-accent underline">Salary breakup</Link>
              <Link href="/about" className="text-accent underline">About</Link>
              <Link href="/contact" className="text-accent underline">Contact</Link>
              <Link href="/privacy" className="text-accent underline">Privacy</Link>
              <Link href="/terms" className="text-accent underline">Terms</Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
