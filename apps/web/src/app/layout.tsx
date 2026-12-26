import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@repo/ui/lib/utils";
import { currentTheme } from "@/theme/currentTheme";
import { themeAttribute } from "@/theme/theme";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage" });

export const metadata: Metadata = {
  title: "Nehemia",
  description: "Gemeindeverwaltung der FeG Saarbrücken",
};

export async function generateViewport(): Promise<Viewport> {
  const theme = await currentTheme();
  const light = process.env.THEME_COLOR_LIGHT!;
  const dark = process.env.THEME_COLOR_DARK!;
  if (theme !== "system") {
    return { themeColor: theme === "dark" ? dark : light };
  }
  return {
    themeColor: [
      { media: "(prefers-color-scheme: light)", color: light },
      { media: "(prefers-color-scheme: dark)", color: dark },
    ],
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" data-theme={themeAttribute(await currentTheme())} className={cn("h-full antialiased font-sans", inter.variable, bricolage.variable)}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
