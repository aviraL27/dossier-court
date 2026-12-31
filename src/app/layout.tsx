import "./globals.css";
import type { ReactNode } from "react";
import { Fraunces, Outfit, JetBrains_Mono } from "next/font/google";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-fraunces",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-outfit",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata = {
  title: "Dossier Court — Claim Verification & Evidence Tribunal",
  description:
    "Verify forwarded investment pitches, URLs, and YouTube reels across live public registries, market data, and resilient fallbacks.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${outfit.variable} ${jetbrainsMono.variable}`}
    >
      <body className="antialiased selection:bg-[var(--accent)] selection:text-[var(--accent-ink)]">
        <div className="paper-grain" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
