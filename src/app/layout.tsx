import "./globals.css";
import type { ReactNode } from "react";

export const metadata = {
  title: "Dossier Court — Live Evidence & Anti-Scam Engine",
  description:
    "Courtroom-style claim verification powered by Produck dynamic route discovery and multi-service fallbacks.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
