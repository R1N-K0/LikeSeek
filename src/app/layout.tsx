import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import "./globals.css";

const APP_TITLE = "LikeSeek";
const HOME_TITLE = "LikeSeek — Search Your Liked YouTube Videos";
const APP_DESCRIPTION =
  "Search your liked YouTube videos instantly by title or channel. Fast, local-first PWA.";

export const metadata: Metadata = {
  title: {
    default: HOME_TITLE,
    template: "%s — LikeSeek",
  },
  description: APP_DESCRIPTION,
  applicationName: APP_TITLE,
  keywords: [
    "YouTube",
    "liked videos",
    "search liked YouTube videos",
    "YouTube likes search",
    "PWA",
    "LikeSeek",
  ],
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: "website",
    siteName: APP_TITLE,
    title: HOME_TITLE,
    description: APP_DESCRIPTION,
    locale: "en_US",
    alternateLocale: ["ja_JP"],
  },
  twitter: {
    card: "summary",
    title: HOME_TITLE,
    description: APP_DESCRIPTION,
  },
  appleWebApp: {
    capable: true,
    title: APP_TITLE,
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#09090b",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh">
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
