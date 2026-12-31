import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk } from "next/font/google";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { LiquidGlass } from "@/components/liquid-glass";
import { app } from "@/config/app";
import { parseTheme, THEME_COOKIE } from "@/lib/theme";
import "./globals.css";

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-hanken",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: app.name, template: `%s · ${app.name}` },
  description: app.description,
  appleWebApp: { capable: true, title: app.name, statusBarStyle: "black-translucent" },
  robots: { index: false, follow: false },
};

const themeColors = { light: app.themeColorLight, dark: app.themeColor };

const getTheme = async () => parseTheme((await cookies()).get(THEME_COOKIE)?.value);

export async function generateViewport(): Promise<Viewport> {
  const theme = await getTheme();
  return {
    viewportFit: "cover",
    colorScheme: theme === "system" ? "light dark" : theme,
    themeColor:
      theme === "system"
        ? [
            { media: "(prefers-color-scheme: light)", color: themeColors.light },
            { media: "(prefers-color-scheme: dark)", color: themeColors.dark },
          ]
        : themeColors[theme],
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" data-theme={await getTheme()} className={hanken.variable}>
      <body className="font-sans antialiased">
        {children}
        <LiquidGlass />
      </body>
    </html>
  );
}
