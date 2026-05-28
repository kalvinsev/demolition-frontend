import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "New Ideas Demolition & Construction",
  description: "Container fleet management",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Demolition Ops",
  },
  manifest: "/manifest.json",
  icons: {
    apple: "/icon-192.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#18181b",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark bg-zinc-900">
      <body className={`${inter.className} bg-zinc-900 antialiased`}>
        {children}
      </body>
    </html>
  );
}
