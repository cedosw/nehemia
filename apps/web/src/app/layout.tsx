import type { Metadata } from "next";
import { Inter, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const sourceSerif = Source_Serif_4({ subsets: ["latin"], variable: "--font-serif" });

export const metadata: Metadata = {
  title: "Nehemia",
  description: "Gemeindeverwaltung der FeG Saarbrücken",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={cn("h-full antialiased font-sans", inter.variable, sourceSerif.variable)}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
