import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FORJAAM — Análise FBA Amazon",
  description:
    "Analise a viabilidade de qualquer produto FBA da Amazon em segundos. Calcule lucro, ROI e payback automaticamente.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#FAFAF8]">{children}</body>
    </html>
  );
}
