import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "CloudVault — Academic Storage",
  description: "Penyimpanan dokumen akademik berbasis cloud untuk kebutuhan kampus.",
  applicationName: "CloudVault",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#073b3a",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
