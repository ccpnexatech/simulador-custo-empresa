/**
 * Parâmetros de 2026. Tudo que muda por lei ou por mercado fica aqui,
 * num único arquivo, para o escritório revisar sem mexer na lógica.
 */
export const PARAMS_2026 = {
  ano: 2026,
  salarioMinimo: 1621, // Decreto do salário mínimo 2026
  tetoInss: 8475.55, // Portaria MPS/MF 2026
  aliquotaInssProLabore: 0.11, // contribuinte individual (sócio) com CPP no DAS
  isencaoIrMensal: 5000, // Lei 15.270/2025: isenção de IR até R$ 5 mil/mês a partir de 2026
  fatorRMinimo: 0.28, // folha/receita >= 28% leva atividades do Anexo V para o Anexo III

  mei: {
    limiteAnual: 81000,
    dasBase: 81.05, // 5% do salário mínimo
    adicionalIcms: 1,
    adicionalIss: 5,
  },

  simplesLimiteAnual: 4_800_000,

  /** Custos de abertura em Fortaleza/CE (faixas de mercado, R$). */
  abertura: {
    jucecLtda: 432, // Junta Comercial do Ceará, Ltda/SLU/ME/EPP
    alvara: [400, 1200] as const, // licença de funcionamento, varia por risco e área
    certificadoDigital: 250, // e-CNPJ A1, por ano
    honorarioAbertura: [800, 2500] as const, // muitos escritórios isentam com contrato de 12 meses
  },

  /** Honorário contábil mensal por faixa de faturamento mensal (Simples Nacional). */
  honorarios: [
    { ate: 20_000, faixa: [450, 700] as const },
    { ate: 50_000, faixa: [700, 1_200] as const },
    { ate: 100_000, faixa: [1_200, 2_000] as const },
    { ate: Infinity, faixa: [2_000, 3_500] as const },
  ],
  /** Comércio e indústria têm mais obrigações (estoque, ICMS, SPED). */
  multiplicadorHonorarioComercio: 1.2,
  honorarioMei: [0, 150] as const,
} as const;

export type Params = typeof PARAMS_2026;
