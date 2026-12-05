import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LandingPage } from "@/components/LandingPage";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = {
  title: {
    absolute: "NIFT Crew — Plan the shoot. Find your crew.",
  },
  description:
    "Campus shoot coordination for NIFT students and faculty. Find models, photographers, makeup artists, editors and equipment within NIFT.",
  openGraph: {
    title: "NIFT Crew — Plan the shoot. Find your crew.",
    description:
      "Find models, photographers, makeup artists, editors and equipment within NIFT.",
    siteName: "NIFT Crew",
    images: [
      {
        url: "/brand/nift-crew-logo.svg",
        width: 512,
        height: 512,
        alt: "NIFT Crew logo",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "NIFT Crew — Plan the shoot. Find your crew.",
    description:
      "Find models, photographers, makeup artists, editors and equipment within NIFT.",
    images: ["/brand/nift-crew-logo.svg"],
  },
};

export default async function HomePage() {
  const user = await getSessionUser();
  if (user) {
    redirect("/feed");
  }
  return <LandingPage />;
}
