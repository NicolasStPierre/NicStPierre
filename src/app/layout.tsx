import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Grain } from "@/components/Grain";
import { TabBar } from "@/components/TabBar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gaston Club",
  description: "Ton étagère de Blu-ray et de disques 4K, façon Netflix.",
  applicationName: "Gaston Club",
  appleWebApp: { capable: true, title: "Gaston Club", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon.svg", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2e2c2f",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-dvh bg-fond text-white antialiased">
        <Grain />
        <div className="relative z-[1] mx-auto flex min-h-dvh max-w-[430px] flex-col pb-[calc(72px+env(safe-area-inset-bottom))]">
          {children}
        </div>
        <TabBar />
      </body>
    </html>
  );
}
