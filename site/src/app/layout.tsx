import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const latin = Geist({ subsets: ["latin", "latin-ext"], variable: "--latin", display: "swap" });
const deva = Anek_Devanagari({ subsets: ["devanagari"], weight: "500", variable: "--deva", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin", "latin-ext"], variable: "--mono", display: "swap" });

const title = "sutr: AI agents that run a clothing factory’s orders";
const description =
  "sutr takes an order, hands the work to tailors, reads their WhatsApp messages, sorts out delays and pays them. See how it differs from other AI agents, watch a real run, and read what is still wrong with it.";

export const metadata: Metadata = {
  metadataBase: process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? new URL(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
    : new URL("http://localhost:3100"),
  title,
  description,
  openGraph: { title, description, type: "website" },
  twitter: { card: "summary_large_image", title, description },
};
export const viewport: Viewport = { themeColor: "#faf9f7" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${latin.variable} ${deva.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
