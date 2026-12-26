import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@repo/ui/lib/utils";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage" });

export const metadata: Metadata = {
  title: "Nehemia",
  description: "Gemeindeverwaltung der FeG Saarbrücken",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: process.env.THEME_COLOR_LIGHT! },
    { media: "(prefers-color-scheme: dark)", color: process.env.THEME_COLOR_DARK! },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={cn("h-full antialiased font-sans", inter.variable, bricolage.variable)}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
