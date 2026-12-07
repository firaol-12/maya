import React from "react";
import type { Metadata, Viewport } from "next";
import { Dancing_Script, Geist, Geist_Mono, Lora } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/hooks/use-cart";
import { ThemeProvider } from "@/components/ui/ThemeProvider";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import { PwaProvider } from "@/components/pwa/PwaProvider";
import { PWA_SHORT_NAME, PWA_THEME_COLOR } from "@/constants/pwa";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const dancingScript = Dancing_Script({
  variable: "--font-dancing",
  subsets: ["latin"],
});
const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
});
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Maya — A tool to see",
    template: "%s | Maya",
  },
  description:
    "Virtual try-on for glasses, hats, necklaces and earrings, powered by your browser. See it on you before you buy it.",
  applicationName: PWA_SHORT_NAME,
  // The manifest itself is linked automatically from src/app/manifest.ts.
  icons: {
    icon: [
      { url: "/brand/maya-favicon.svg", type: "image/svg+xml" },
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: {
    capable: true,
    title: PWA_SHORT_NAME,
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  // Coral status bar and title bar when Maya runs as an installed app.
  themeColor: PWA_THEME_COLOR,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Inline script that runs before React hydration to prevent flash of wrong theme.
// Reads localStorage and applies .dark class immediately.
const themeScript = `
(function(){
  try {
    var p = localStorage.getItem('maya-palette');
    if (p === 'coral' || p === 'orange' || p === 'blue' || p === 'violet') document.documentElement.dataset.palette = p;
    var s = localStorage.getItem('maya-theme');
    if (s === 'dark') { document.documentElement.classList.add('dark'); return; }
    if (s === 'light') return;
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      document.documentElement.classList.add('dark');
    }
  } catch(e) {}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <html
      lang="en"
      data-palette="coral"
      className={`${geistSans.variable} ${geistMono.variable} ${dancingScript.variable} ${lora.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* No-flash theme script — runs synchronously before paint */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground transition-colors duration-200">
        <ThemeProvider>
          <CartProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
            <PwaProvider />
          </CartProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
