import type { Metadata, Viewport } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import { BottomNav } from "@/components/BottomNav";
import { ServiceWorker } from "@/components/ServiceWorker";
import { SITE_URL } from "@/lib/site";
import { THEME_BOOT_SCRIPT } from "@/lib/themes";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["opsz", "SOFT"] });


export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Golden Coast · Sunrise and sunset forecasts for India's beaches", template: "%s · Golden Coast" },
  keywords: ["sunrise time today", "sunset time today", "sunrise forecast", "sunset forecast", "India beaches", "Goa sunset", "Kerala sunset", "Puri sunrise", "Kanyakumari sunrise", "golden hour"],
  openGraph: { type: "website", siteName: "Golden Coast", locale: "en_IN" },
  twitter: { card: "summary_large_image" },
  description:
    "Sunrise forecasts for 48 east coast beaches (Digha to Kanyakumari) and sunset forecasts for 38 west coast beaches (Mumbai to Kanyakumari). Cloud layers, haze and model agreement turned into one score.",
  applicationName: "Golden Coast",
  appleWebApp: { capable: true, title: "Golden Coast", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0c0f22",
  colorScheme: "dark light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-ink-800 focus:px-3 focus:py-2">
          Skip to content
        </a>
        <main id="main" className="flex-1 pb-28">
          {children}
        </main>
        <BottomNav />
        <ServiceWorker />
      </body>
    </html>
  );
}
