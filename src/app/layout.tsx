import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { PageTransition } from "@/components/layout/PageTransition";

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "DevFolio — Portfolio for Roblox Developers",
    template: "%s | DevFolio",
  },
  description:
    "Showcase your Roblox games with live stats. The web-native developer hub for Roblox creators.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "https://devfolio.gg"
  ),
  icons: {
    icon: "/favicon.svg",
  },
  openGraph: {
    type: "website",
    siteName: "DevFolio",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "DevFolio",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0e14",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${GeistSans.variable} ${jetbrains.variable} font-display antialiased bg-slate-950 text-slate-100`}
      >
        <PageTransition>{children}</PageTransition>
      </body>
    </html>
  );
}
