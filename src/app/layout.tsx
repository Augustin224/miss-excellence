import type { Metadata } from "next";
import { Jost, Playfair_Display } from "next/font/google";
import "./globals.css";

const display = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const body = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-body",
  display: "swap",
});

export const viewport = {
  themeColor: "#0a0806",
};

export const metadata: Metadata = {
  title: {
    default: "Miss Guinée-Ghana — Concours",
    template: "%s · Miss Guinée-Ghana",
  },
  description:
    "Concours culturel et artistique de l'Association des Étudiants Guinéens au Ghana : candidatures, votes du public et évaluation du jury. Accra, Ghana.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${display.variable} ${body.variable}`}>
      <body className="min-h-screen bg-ivory text-ink antialiased">{children}</body>
    </html>
  );
}
