import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk, JetBrains_Mono, Caveat } from "next/font/google";
import "./globals.css";
import React from "react";
import { MobileNavigation } from "@/components/MobileNavigation";
import { CommandPalette } from "@/components/CommandPalette";
import { CustomCursor } from "@/components/CustomCursor";
import { TouchFeedback } from "@/components/TouchFeedback";
import { CompanionTester } from "@/components/companion/CompanionTester";
import { PointerProvider, SystemRail } from "@/components/effects";
import { Companion } from "@/components/companion";
import "@/components/companion/companion.css";
import { EntrySequence } from "@/sections/EntrySequence";

const inter = Inter({
  variable: "--portfolio-sans",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--portfolio-display",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--portfolio-mono",
  subsets: ["latin"],
});

const caveat = Caveat({
  variable: "--portfolio-hand",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Vaishnav Gadamsetty — AI, Finance & Systems",
  description: "Computer Science and Finance student at BITS Pilani Hyderabad building across AI/ML, RAG & agentic systems, quantitative finance, systems and robotics.",
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
};

const entryBootstrap = `(() => {
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  if (document.hidden || preference.matches ||
    (${process.env.NODE_ENV === "development"} && new URLSearchParams(location.search).get("entry") === "off")) return;
  const root = document.documentElement;
  const dismissEvents = ["pointerdown", "keydown", "pagehide"];
  const begin = (event) => {
    if (event.target.id !== "portfolio-entry") return;
    clearTimeout(timeout);
    timeout = setTimeout(release, 1450);
    document.removeEventListener("animationstart", begin);
  };
  const complete = (event) => {
    if (event.target.id === "portfolio-entry") release();
  };
  const visibility = () => { if (document.hidden) release(); };
  const motion = () => { if (preference.matches) release(); };
  const release = () => {
    delete root.dataset.entryPending;
    clearTimeout(timeout);
    for (const type of dismissEvents) window.removeEventListener(type, release);
    document.removeEventListener("animationstart", begin);
    document.removeEventListener("animationend", complete);
    document.removeEventListener("visibilitychange", visibility);
    preference.removeEventListener("change", motion);
  };
  let timeout = setTimeout(release, 1800);
  for (const type of dismissEvents) window.addEventListener(type, release, {passive:true});
  document.addEventListener("animationstart", begin);
  document.addEventListener("animationend", complete);
  document.addEventListener("visibilitychange", visibility);
  preference.addEventListener("change", motion);
  root.dataset.entryPending = "";
})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} ${caveat.variable} antialiased`}
    >
      <head>
        <style>{":where(html[data-entry-pending]){background-color:var(--background,#100e0f)}:where(#portfolio-entry){display:none}"}</style>
        <script dangerouslySetInnerHTML={{ __html: entryBootstrap }} />
      </head>
      <body className="min-h-full bg-background text-text-primary flex flex-col selection:bg-accent-soft selection:text-accent">
        <EntrySequence />
        <div className="portfolio-content">
          <PointerProvider>
            <CustomCursor />
            <TouchFeedback />
            <SystemRail />
            <MobileNavigation />
            {children}
            <CommandPalette />
            <CompanionTester />
          </PointerProvider>
        </div>
        <div id="familiar-root" popover="manual">
          <Companion />
        </div>
      </body>
    </html>
  );
}
