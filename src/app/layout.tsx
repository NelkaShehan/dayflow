import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { PwaRegistration } from "@/components/pwa-registration";
import "@fontsource-variable/dm-sans/wght.css";
import "@fontsource-variable/plus-jakarta-sans/wght.css";
import "./globals.css";
import "./refinements.css";
import "./mobile.css";

export const metadata: Metadata = {
  title: "dayflow — Make room for what matters",
  description: "A calmer place to plan your day, stay focused, and celebrate your progress.",
  applicationName: "dayflow",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/dayflow.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: { capable: true, title: "dayflow", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#664bca" },
    { media: "(prefers-color-scheme: dark)", color: "#17172d" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('dayflow-theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}`,
          }}
        />
      </head>
      <body><PwaRegistration />{children}</body>
    </html>
  );
}
