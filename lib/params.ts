/**
 * Parâmetros de 2026. Tudo que muda por lei ou por mercado fica aqui.
 * O usuário pode ajustar os valores de mercado na interface ("Ajustar premissas");
 * os valores de lei (tabelas do Simples, teto do INSS) ficam fixos.
 */
export type Faixa = { min: number; max: number };

export type Params = {
  ano: number;
  salarioMinimo: number;
  tetoInss: number;
  aliquotaInssProLabore: number;
  isencaoIrMensal: number;
  fatorRMinimo: number;
  mei: { limiteAnual: number; dasBase: number; adicionalIcms: number; adicionalIss: number };
  simplesLimiteAnual: number;
  abertura: { jucec: number; alvara: Faixa; certificadoDigital: number; honorarioAbertura: Faixa };
  /** Quando definido, substitui a tabela de honorários por faixa. */
  honorarioMensal: Faixa | null;
  honorarios: { ate: number; faixa: Faixa }[];
  multiplicadorHonorarioComercio: number;
  honorarioMei: Faixa;
};

export const PARAMS_2026: Params = {
  ano: 2026,
  salarioMinimo: 1621, // Decreto do salário mínimo 2026
  tetoInss: 8475.55, // Portaria Interministerial MPS/MF 2026
  aliquotaInssProLabore: 0.11, // contribuinte individual, com CPP recolhida no DAS
  isencaoIrMensal: 5000, // Lei 15.270/2025: isenção de IR até R$ 5 mil/mês a partir de 2026
  fatorRMinimo: 0.28, // folha / receita >= 28% leva o Anexo V para o Anexo III
  mei: { limiteAnual: 81000, dasBase: 81.05, adicionalIcms: 1, adicionalIss: 5 },
  simplesLimiteAnual: 4_800_000,
  abertura: {
    jucec: 432, // Junta Comercial do Ceará, Ltda/SLU
    alvara: { min: 400, max: 1200 },
    certificadoDigital: 250,
    honorarioAbertura: { min: 800, max: 2500 },
  },
  honorarioMensal: null,
  honorarios: [
    { ate: 20_000, faixa: { min: 450, max: 700 } },
    { ate: 50_000, faixa: { min: 700, max: 1_200 } },
    { ate: 100_000, faixa: { min: 1_200, max: 2_000 } },
    { ate: Infinity, faixa: { min: 2_000, max: 3_500 } },
  ],
  multiplicadorHonorarioComercio: 1.2,
  honorarioMei: { min: 0, max: 150 },
};

/** Campos que o usuário pode editar, com rótulo e explicação. */
export type Premissas = {
  proLaboreMinimo: number;
  jucec: number;
  certificadoDigital: number;
  alvara: Faixa;
  honorarioAbertura: Faixa;
  honorarioMensal: Faixa | null;
};

export const premissasPadrao = (p: Params = PARAMS_2026): Premissas => ({
  proLaboreMinimo: p.salarioMinimo,
  jucec: p.abertura.jucec,
  certificadoDigital: p.abertura.certificadoDigital,
  alvara: { ...p.abertura.alvara },
  honorarioAbertura: { ...p.abertura.honorarioAbertura },
  honorarioMensal: null,
});

export function aplicarPremissas(pr: Premissas, base: Params = PARAMS_2026): Params {
  return {
    ...base,
    salarioMinimo: pr.proLaboreMinimo,
    abertura: {
      jucec: pr.jucec,
      certificadoDigital: pr.certificadoDigital,
      alvara: pr.alvara,
      honorarioAbertura: pr.honorarioAbertura,
    },
    honorarioMensal: pr.honorarioMensal,
  };
}
