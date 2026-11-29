import type { Metadata, Viewport } from "next";
import {
  Lexend,
  Manrope,
  Noto_Sans_Devanagari,
  Noto_Sans_Kannada,
  Noto_Sans_Tamil,
} from "next/font/google";
import type { ReactNode } from "react";
import { PwaRegistrar } from "@/components/PwaRegistrar";
import "./globals.css";

const lexend = Lexend({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-body",
  display: "swap",
});

const notoTamil = Noto_Sans_Tamil({
  subsets: ["tamil", "latin"],
  weight: ["500", "700"],
  variable: "--font-tamil",
  display: "swap",
});

const notoKannada = Noto_Sans_Kannada({
  subsets: ["kannada", "latin"],
  weight: ["500", "700"],
  variable: "--font-kannada",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["500", "700"],
  variable: "--font-devanagari",
  display: "swap",
});

const DIRECTION_CONTRACT_COMMENT = `<!--
THESIS: Picko fuses crisp South Indian kolam geometry with Duolingo/Rapido tactile clarity—turning 5 seconds of street speech into one bold hybrid commute move.
OWN-WORLD: Sunlit alabaster (#F5FBF6) and pure white (#FFFFFF) anchored by vibrant emerald green (#07B53B), WCAG-accessible forest green CTAs (#047826), deep forest ink (#0F2417), 3D tactile CTA edges (#03541B), emerald hairline frames (#07B53B), and intricate kolam corner/arch SVG ornaments.
STORY: Desktop visitors see the live interactive iPhone 18 Pro app (60%) alongside how Indian Metro+Bus+Rapido arbitrage works (40%); commuters inside enter via kolam-arch Splash -> 3-card Quick Guide -> centerpiece concentric-wave Voice Intake -> Best Move card.
FIRST VIEWPORT: Comp 3 horizontal header (left "picko" + tagline, right Chennai/Bengaluru pill switcher); left 60% iPhone 18 Pro frame over 620px radial mint kolam halo; right 40% emerald-framed Everyday Access For All + benefits showcase cards.
FORM: Comp 3 — Bold Modular Grid + Kolam Halo (explicitly selected by user 2026-11-28, retaining Splash + 3-card Quick Guide inside phone).
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, and DESIGN.md.
-->`;

export const metadata: Metadata = {
  title: "Picko — Voice In, Decision Out",
  description:
    "Voice-first Indian multimodal transit decider for Chennai and Bengaluru. Speak in Tamil, Tanglish, Kannada, Hindi, or English.",
  applicationName: "Picko",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Picko",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f4fbf6",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${lexend.variable} ${manrope.variable} ${notoTamil.variable} ${notoKannada.variable} ${notoDevanagari.variable}`}
    >
      <body className="font-utility-sans min-h-dvh bg-[var(--bg-ground)] text-[var(--ink-primary)]">
        <div
          hidden
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: DIRECTION_CONTRACT_COMMENT }}
        />
        <PwaRegistrar />
        {children}
      </body>
    </html>
  );
}
