import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Grain } from "@/components/Grain";
import { estInvite } from "@/lib/profil";
import { getModePromo } from "@/lib/promo";
import { Shell } from "@/components/Shell";
import { SyncAuto } from "@/components/SyncAuto";
import { TabBar } from "@/components/TabBar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gaston Club",
  description: "Ton étagère de Blu-ray, de disques 4K et de DVD, façon Netflix.",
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

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [invite, promo] = await Promise.all([estInvite(), getModePromo()]);
  return (
    <html lang="fr">
      <body className="min-h-dvh bg-fond text-white antialiased">
        <Grain />
        <Shell invite={invite} promo={promo}>{children}</Shell>
        <TabBar invite={invite} />
        {!invite && <SyncAuto />}
      </body>
    </html>
  );
}
