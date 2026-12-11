import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./(portal)/portal.css";
import "./auth-glass.css";
import { AuthPopup } from "@/components/portal/AuthPopup";
import { site } from "@/content/site";
const serif = localFont({
  src: [
    {
      path: "../fonts/cormorant-garamond-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../fonts/cormorant-garamond-latin-500-italic.woff2",
      weight: "500",
      style: "italic",
    },
  ],
  variable: "--font-cormorant",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});
const sans = localFont({
  src: [
    { path: "../fonts/manrope-latin-400-normal.woff2", weight: "400" },
    { path: "../fonts/manrope-latin-500-normal.woff2", weight: "500" },
    { path: "../fonts/manrope-latin-600-normal.woff2", weight: "600" },
  ],
  variable: "--font-manrope",
  display: "swap",
  adjustFontFallback: "Arial",
});
export const metadata: Metadata = {
  title: "Olimpus Cerimonial | Assessoria e cerimonial em Brasília",
  description:
    "Cuidado e organização para viver sua celebração. Conheça a Olimpus Cerimonial, as modalidades de assessoria para casamentos e o atendimento para formaturas sob consulta.",
  robots: { index: false, follow: false },
  metadataBase: new URL(site.domain || "http://127.0.0.1:3000"),
  icons: { icon: "/brand/olimpus-logo-transparent.webp" },
  ...(site.domain ? { alternates: { canonical: "/" } } : {}),
  openGraph: {
    title: "Olimpus Cerimonial — Cada grande momento",
    description:
      "Assessoria e cerimonial para organizar os detalhes e deixar você viver sua celebração.",
    locale: "pt_BR",
    type: "website",
    images: [
      {
        url: "/images/og-olimpus.jpg",
        width: 1200,
        height: 630,
        alt: "Olimpus Cerimonial — fotografia de Gustavo e Rafa, por @fotosrapha_",
      },
    ],
  },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className={`${serif.variable} ${sans.variable}`}>
      <body>
        {children}
        <AuthPopup />
      </body>
    </html>
  );
}
