import type { Faixa } from "./calc";

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const brlCent = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const moeda = (v: number, centavos = false) => (centavos ? brlCent : brl).format(v);

export const faixa = (x: Faixa, centavos = false) =>
  Math.round(x.min) === Math.round(x.max)
    ? moeda(x.min, centavos)
    : `${moeda(x.min)} a ${moeda(x.max)}`;
