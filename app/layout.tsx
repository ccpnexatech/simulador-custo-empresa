import type { Metadata } from "next";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import { BRAND } from "@/lib/brand";
import "./globals.css";

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

export const metadata: Metadata = {
  title: `Quanto custa abrir e manter sua empresa em ${BRAND.cidade} | ${BRAND.nome}`,
  description:
    "Simule em 30 segundos o custo de abrir e manter sua empresa: impostos do Simples Nacional, pró-labore, taxas de abertura e contabilidade.",
  openGraph: {
    title: "Quanto custa abrir e manter sua empresa?",
    description: "Simulação gratuita com impostos, taxas e contabilidade. Valores de 2026.",
    locale: "pt_BR",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" style={{ ["--primaria" as string]: BRAND.corPrimaria }}>
      <body>
        {children}
        <Analytics />
        {GA_ID && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
            <Script id="ga" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
