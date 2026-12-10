import type { Metadata, Viewport } from "next";
import { JetBrains_Mono } from "next/font/google";
import { GeistSans } from "geist/font/sans";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { AppChrome } from "@/components/layout/AppChrome";
import { ScrollRestoration } from "@/components/layout/ScrollRestoration";
import { getAppUrl } from "@/lib/app-url";

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "DevFolio — Portfolio for Roblox Developers",
    template: "%s | DevFolio",
  },
  description:
    "Showcase your Roblox games with live stats. The web-native developer hub for Roblox creators.",
  metadataBase: new URL(getAppUrl()),
  verification: { google: "KvzWmJyf2YYGr7zwaZJ4yFxwRM8hFBRjRrNNDZbXRu4" },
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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1a1d" },
  ],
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
    <html lang="en" suppressHydrationWarning className={GeistSans.variable}>
      <body
        className={`${GeistSans.className} ${jetbrains.variable} font-sans antialiased bg-surface text-content-1`}
      >
        <ThemeProvider>
          <AuthProvider>
            <ScrollRestoration />
            <AppChrome>{children}</AppChrome>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
