/**
 * Tabelas do Simples Nacional (LC 123/2006, Anexos I, II, III e V,
 * redação da LC 155/2016, vigentes desde 2018).
 */
export type Anexo = "I" | "II" | "III" | "V";

type Faixa = { ate: number; aliquota: number; deducao: number };

export const TABELAS: Record<Anexo, Faixa[]> = {
  I: [
    { ate: 180_000, aliquota: 0.04, deducao: 0 },
    { ate: 360_000, aliquota: 0.073, deducao: 5_940 },
    { ate: 720_000, aliquota: 0.095, deducao: 13_860 },
    { ate: 1_800_000, aliquota: 0.107, deducao: 22_500 },
    { ate: 3_600_000, aliquota: 0.143, deducao: 87_300 },
    { ate: 4_800_000, aliquota: 0.19, deducao: 378_000 },
  ],
  II: [
    { ate: 180_000, aliquota: 0.045, deducao: 0 },
    { ate: 360_000, aliquota: 0.078, deducao: 5_940 },
    { ate: 720_000, aliquota: 0.1, deducao: 13_860 },
    { ate: 1_800_000, aliquota: 0.112, deducao: 22_500 },
    { ate: 3_600_000, aliquota: 0.147, deducao: 85_500 },
    { ate: 4_800_000, aliquota: 0.3, deducao: 720_000 },
  ],
  III: [
    { ate: 180_000, aliquota: 0.06, deducao: 0 },
    { ate: 360_000, aliquota: 0.112, deducao: 9_360 },
    { ate: 720_000, aliquota: 0.135, deducao: 17_640 },
    { ate: 1_800_000, aliquota: 0.16, deducao: 35_640 },
    { ate: 3_600_000, aliquota: 0.21, deducao: 125_640 },
    { ate: 4_800_000, aliquota: 0.33, deducao: 648_000 },
  ],
  V: [
    { ate: 180_000, aliquota: 0.155, deducao: 0 },
    { ate: 360_000, aliquota: 0.18, deducao: 4_500 },
    { ate: 720_000, aliquota: 0.195, deducao: 9_900 },
    { ate: 1_800_000, aliquota: 0.205, deducao: 17_100 },
    { ate: 3_600_000, aliquota: 0.23, deducao: 62_100 },
    { ate: 4_800_000, aliquota: 0.305, deducao: 540_000 },
  ],
};

export function faixaDoAnexo(anexo: Anexo, rbt12: number) {
  const i = TABELAS[anexo].findIndex((f) => rbt12 <= f.ate);
  if (i < 0) throw new RangeError("Receita acima do limite do Simples Nacional");
  return { ...TABELAS[anexo][i], indice: i + 1 };
}

/** Alíquota efetiva = (RBT12 × alíquota nominal − parcela a deduzir) / RBT12. */
export function aliquotaEfetiva(anexo: Anexo, rbt12: number): number {
  if (rbt12 <= 0) return TABELAS[anexo][0].aliquota;
  const faixa = faixaDoAnexo(anexo, rbt12);
  return (rbt12 * faixa.aliquota - faixa.deducao) / rbt12;
}
