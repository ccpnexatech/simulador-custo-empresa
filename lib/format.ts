import type { Faixa } from "./params";

const brl0 = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const brl2 = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 });

export const moeda = (v: number, centavos = false) => (centavos ? brl2 : brl0).format(v);

export const igual = (x: Faixa) => Math.round(x.min) === Math.round(x.max);

export const faixa = (x: Faixa, centavos = false) =>
  igual(x) ? moeda(x.min, centavos) : `${moeda(x.min)} a ${moeda(x.max)}`;

export const media = (x: Faixa) => (x.min + x.max) / 2;

export const pct = (v: number, casas = 1) =>
  `${(v * 100).toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })}%`;

export const numero = (v: number) => v.toLocaleString("pt-BR");
