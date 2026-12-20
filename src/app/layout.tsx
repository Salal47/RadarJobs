import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk" });
export const metadata: Metadata = { title: "JobRadar", description: "New job openings in Lahore, matched to you." };
export const viewport: Viewport = { themeColor: "#0F1115" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${inter.variable} ${grotesk.variable}`}><body>{children}</body></html>;
}
