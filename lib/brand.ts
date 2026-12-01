/**
 * White-label: cada escritório (ou agência) troca só estas variáveis de ambiente.
 */
export const BRAND = {
  nome: process.env.NEXT_PUBLIC_BRAND_NAME || "Sua Contabilidade",
  cidade: process.env.NEXT_PUBLIC_BRAND_CITY || "Fortaleza/CE",
  whatsapp: (process.env.NEXT_PUBLIC_WHATSAPP || "").replace(/\D/g, ""), // ex.: 5585999999999
  corPrimaria: process.env.NEXT_PUBLIC_BRAND_COLOR || "#0f5c4d",
};
