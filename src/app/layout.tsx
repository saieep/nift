import type { Metadata, Viewport } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import { Providers } from "@/components/Providers";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "NIFT — Shoot coordination",
  description: "Campus shoot coordination for NIFT — requests, applications, chat, reviews.",
  applicationName: "NIFT",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "NIFT",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#1a3a4a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${sourceSans.variable}`}>
      <body>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
