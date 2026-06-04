import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, VT323 } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const retroFont = VT323({
  weight: "400",
  variable: "--font-retro",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Popcat Retro - 8-Bit Realtime Clicker Game",
  description: "Pop the cat in retro chiptune style! Contribute to your country's score and compete on the global arcade leaderboard.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Popcat Retro",
  },
  applicationName: "Popcat Retro",
  keywords: ["popcat", "retro", "chiptune", "arcade", "clicker", "game", "realtime"],
  authors: [{ name: "Antigravity Dev" }],
  openGraph: {
    title: "Popcat Retro - 8-Bit Realtime Clicker Game",
    description: "Pop the cat in retro chiptune style! Contribute to your country's score and compete on the global arcade leaderboard.",
    type: "website",
    locale: "en_US",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#070908",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${retroFont.variable} h-full antialiased dark`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col transition-colors duration-200">
        {children}
      </body>
    </html>
  );
}
