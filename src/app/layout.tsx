import { auth } from "@/auth"
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { SupportBot } from "@/components/support-bot";
import { Suspense } from "react";
import { BottomNav } from "@/components/bottom-nav";

export const viewport: Viewport = {
  themeColor: "#fff9ee",
};

export const metadata: Metadata = {
  applicationName: "RentKart",
  appleWebApp: { capable: true, title: "RentKart", statusBarStyle: "default" },
  metadataBase: new URL("https://www.rentkart.shop"),
  title: {
    default: "RentKart | Rent Anything, Anytime",
    template: "%s | RentKart",
  },
  description: "RentKart is the best platform to rent electronics, furniture, and more. Fast, affordable, and secure.",
  keywords: [
    "RentKart",
    "rentkart",
    "rentkart.shop",
    "www.rentkart.shop",
    "Rent Kart",
    "rent electronics",
    "rent furniture",
    "rent appliances",
    "online rental platform",
    "rental system"
  ],
  openGraph: {
    title: "RentKart | Rent Anything, Anytime",
    description: "RentKart is the best platform to rent electronics, furniture, and more. Fast, affordable, and secure.",
    url: "https://www.rentkart.shop",
    siteName: "RentKart",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "RentKart | Rent Anything, Anytime",
    description: "RentKart is the best platform to rent electronics, furniture, and more.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { url: "/icon.svg?v=bag", type: "image/svg+xml", sizes: "any" }
    ],
    apple: { url: "/apple-touch-icon.png", type: "image/png", sizes: "180x180" },
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth()
  const isLoggedIn = !!session?.user

  // Cart count is fetched client-side via CustomerContext to minimize server response latency (TTFB)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "RentKart",
    "alternateName": ["rentkart", "rentkart.shop", "www.rentkart.shop", "Rent Kart"],
    "url": "https://www.rentkart.shop",
    "description": "RentKart is the best platform to rent electronics, furniture, and more. Fast, affordable, and secure.",
    "potentialAction": {
      "@type": "SearchAction",
      "target": "https://www.rentkart.shop/?query={search_term_string}",
      "query-input": "required name=search_term_string"
    }
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className="font-sans antialiased"
      >
        <Providers>
          <a className="skip-link" href="#content">Skip to content</a>
          <div id="content" tabIndex={-1} className="min-h-screen flex flex-col">
              {children}
          </div>
          <Suspense fallback={null}>
            <SupportBot />
          </Suspense>
          <Suspense fallback={null}>
            <BottomNav isLoggedIn={isLoggedIn} />
          </Suspense>
        </Providers>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </body>
    </html>
  );
}
