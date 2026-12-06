import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Providers } from "@/components/Providers";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.AUTH_URL || process.env.NEXTAUTH_URL || "http://localhost:3000"),
  title: {
    default: "NIFT Crew — Shoot coordination",
    template: "%s · NIFT Crew",
  },
  description:
    "Campus shoot coordination for NIFT Crew — find models, photographers, makeup artists, editors and equipment.",
  applicationName: "NIFT Crew",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "NIFT Crew",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  openGraph: {
    siteName: "NIFT Crew",
    images: [{ url: "/brand/nift-crew-logo.svg", width: 512, height: 512, alt: "NIFT Crew" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#050508",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={plusJakarta.variable}>
      <body>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
