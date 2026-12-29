import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: "GENSWAG — Comfort Is The Flex | Global Athleisure & Streetwear",
  description:
    "Heavyweight Gen-Z athleisure and streetwear engineered for effortless comfort. 280GSM tees, 420GSM hoodies, utility cargos, and footwear shipped across India and worldwide.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body className="min-h-screen bg-[#F7F6F2] text-[#0B0B0D]">
        <Navbar />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
