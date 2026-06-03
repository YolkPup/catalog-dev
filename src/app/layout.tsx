import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "next-themes";
import PWAInstallPrompt from "../components/PWAInstallPrompt";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Catalogg — Your AI Wardrobe",
  description: "A premium digital closet and AI stylist. Upload, classify, and generate outfits from your real wardrobe.",
  manifest: "/manifest.webmanifest",
  keywords: ["AI wardrobe", "outfit generator", "digital closet", "fashion AI", "wardrobe manager"],
  appleWebApp: {
    capable: true,
    title: "Catalogg",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "Catalogg — Your AI Wardrobe",
    description: "AI-powered wardrobe management. Upload clothing, get instant classifications, and generate outfits from your real wardrobe.",
    type: "website",
    locale: "en_IN",
    siteName: "Catalogg",
  },
  twitter: {
    card: "summary_large_image",
    title: "Catalogg — Your AI Wardrobe",
    description: "AI-powered wardrobe management. Generate outfits in seconds.",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className={`${jakarta.variable} antialiased`}
        suppressHydrationWarning
      >
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {children}
          <PWAInstallPrompt />
        </ThemeProvider>
      </body>
    </html>
  );
}
