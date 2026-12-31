import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { app } from "@/config/app";
import "./globals.css";

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-hanken",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: app.name, template: `%s · ${app.name}` },
  description: app.description,
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  colorScheme: "dark",
  themeColor: "#0b1426",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={hanken.variable}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
