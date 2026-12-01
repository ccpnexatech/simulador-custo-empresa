import { PARAMS_2026, type Params } from "./params";
import { aliquotaEfetiva, type Anexo } from "./simples";

export type Atividade = "comercio" | "industria" | "servicos" | "intelectual";

export const ATIVIDADES: Record<Atividade, { label: string; exemplo: string }> = {
  comercio: { label: "Comércio", exemplo: "loja, e-commerce, revenda" },
  industria: { label: "Indústria", exemplo: "fabricação, confecção, alimentos" },
  servicos: { label: "Serviços em geral", exemplo: "salão, academia, manutenção, agência" },
  intelectual: {
    label: "Serviços profissionais",
    exemplo: "TI, consultoria, engenharia, saúde, publicidade",
  },
};

export type Entrada = {
  faturamentoMensal: number;
  atividade: Atividade;
  socios: number;
};

export type Faixa = { min: number; max: number };

export type Linha = { item: string; valor: Faixa; nota?: string };

export type Resultado = {
  regime: "MEI" | "Simples Nacional" | "Fora do Simples";
  anexo?: Anexo;
  aliquotaEfetiva?: number;
  abertura: { total: Faixa; linhas: Linha[] };
  mensal: { total: Faixa; linhas: Linha[] };
  primeiroAno: Faixa;
  /** Economia mensal do Fator R quando a atividade cai no Anexo V. */
  fatorR?: { proLaboreTotal: number; economiaMensal: number; anexoSemPlanejamento: Anexo };
  alertas: string[];
};

const f = (v: number): Faixa => ({ min: v, max: v });
const soma = (xs: Faixa[]): Faixa => ({
  min: xs.reduce((s, x) => s + x.min, 0),
  max: xs.reduce((s, x) => s + x.max, 0),
});
const arred = (n: number) => Math.round(n * 100) / 100;

export function validar(e: Entrada): string | null {
  if (!Number.isFinite(e.faturamentoMensal) || e.faturamentoMensal <= 0)
    return "Informe um faturamento mensal maior que zero.";
  if (!Number.isInteger(e.socios) || e.socios < 1 || e.socios > 10)
    return "O número de sócios deve ficar entre 1 e 10.";
  if (!(e.atividade in ATIVIDADES)) return "Escolha uma atividade.";
  return null;
}

function inssProLabore(proLaborePorSocio: number, socios: number, p: Params) {
  const base = Math.min(proLaborePorSocio, p.tetoInss);
  return arred(base * p.aliquotaInssProLabore * socios);
}

function honorarioMensal(faturamentoMensal: number, atividade: Atividade, p: Params): Faixa {
  const faixa = p.honorarios.find((h) => faturamentoMensal <= h.ate)!.faixa;
  const m =
    atividade === "comercio" || atividade === "industria" ? p.multiplicadorHonorarioComercio : 1;
  return { min: Math.round(faixa[0] * m), max: Math.round(faixa[1] * m) };
}

export function calcular(e: Entrada, p: Params = PARAMS_2026): Resultado {
  const erro = validar(e);
  if (erro) throw new Error(erro);

  const rbt12 = e.faturamentoMensal * 12;
  const alertas: string[] = [];

  // MEI: 1 titular, sem sócios, até o limite anual e fora das atividades intelectuais.
  const podeSerMei = rbt12 <= p.mei.limiteAnual && e.socios === 1 && e.atividade !== "intelectual";

  if (podeSerMei) {
    const adicional =
      e.atividade === "servicos" ? p.mei.adicionalIss : p.mei.adicionalIcms;
    const das = arred(p.mei.dasBase + adicional);
    const abertura: Linha[] = [
      { item: "Registro (Portal do Empreendedor)", valor: f(0), nota: "gratuito" },
      { item: "Certificado digital", valor: { min: 0, max: p.abertura.certificadoDigital }, nota: "opcional no MEI" },
    ];
    const mensal: Linha[] = [
      { item: "DAS do MEI", valor: f(das), nota: "valor fixo, já inclui INSS" },
      { item: "Contabilidade", valor: { min: p.honorarioMei[0], max: p.honorarioMei[1] }, nota: "opcional no MEI" },
    ];
    const ab = soma(abertura.map((l) => l.valor));
    const me = soma(mensal.map((l) => l.valor));
    alertas.push(
      `Com faturamento de até R$ ${p.mei.limiteAnual.toLocaleString("pt-BR")} por ano você pode ser MEI. Se passar disso, o desenquadramento gera imposto retroativo: planeje a migração antes.`,
    );
    return {
      regime: "MEI",
      abertura: { total: ab, linhas: abertura },
      mensal: { total: me, linhas: mensal },
      primeiroAno: { min: ab.min + me.min * 12, max: ab.max + me.max * 12 },
      alertas,
    };
  }

  if (rbt12 > p.simplesLimiteAnual) {
    alertas.push(
      "Esse faturamento passa do limite do Simples Nacional (R$ 4,8 milhões por ano). A empresa vai para Lucro Presumido ou Real, e a conta precisa ser feita com o contador.",
    );
    return {
      regime: "Fora do Simples",
      abertura: { total: f(0), linhas: [] },
      mensal: { total: f(0), linhas: [] },
      primeiroAno: f(0),
      alertas,
    };
  }

  // Pró-labore mínimo: 1 salário mínimo por sócio.
  const proLaboreMinimo: number = p.salarioMinimo;
  let anexo: Anexo =
    e.atividade === "comercio" ? "I" : e.atividade === "industria" ? "II" : e.atividade === "servicos" ? "III" : "V";
  let proLaborePorSocio: number = proLaboreMinimo;
  let fatorR: Resultado["fatorR"];

  if (e.atividade === "intelectual") {
    // Cenário A: pró-labore mínimo, Anexo V.
    const dasV = e.faturamentoMensal * aliquotaEfetiva("V", rbt12);
    const custoA = dasV + inssProLabore(proLaboreMinimo, e.socios, p);
    // Cenário B: pró-labore de 28% do faturamento (Fator R), Anexo III.
    const proLaboreFatorR = Math.max(
      proLaboreMinimo,
      Math.ceil((e.faturamentoMensal * p.fatorRMinimo) / e.socios),
    );
    const dasIII = e.faturamentoMensal * aliquotaEfetiva("III", rbt12);
    const custoB = dasIII + inssProLabore(proLaboreFatorR, e.socios, p);

    if (custoB < custoA) {
      anexo = "III";
      proLaborePorSocio = proLaboreFatorR;
      fatorR = {
        proLaboreTotal: proLaboreFatorR * e.socios,
        economiaMensal: arred(custoA - custoB),
        anexoSemPlanejamento: "V",
      };
    }
  }

  const aliq = aliquotaEfetiva(anexo, rbt12);
  const das = arred(e.faturamentoMensal * aliq);
  const inss = inssProLabore(proLaborePorSocio, e.socios, p);
  const honorario = honorarioMensal(e.faturamentoMensal, e.atividade, p);
  const certificadoMes = arred(p.abertura.certificadoDigital / 12);

  const abertura: Linha[] = [
    { item: "Junta Comercial do Ceará (JUCEC)", valor: f(p.abertura.jucecLtda) },
    { item: "Alvará de funcionamento (Fortaleza)", valor: { min: p.abertura.alvara[0], max: p.abertura.alvara[1] }, nota: "varia com o risco da atividade e a área" },
    { item: "Certificado digital e-CNPJ", valor: f(p.abertura.certificadoDigital) },
    { item: "Honorário de abertura", valor: { min: p.abertura.honorarioAbertura[0], max: p.abertura.honorarioAbertura[1] }, nota: "muitos escritórios isentam com contrato anual" },
  ];

  const mensal: Linha[] = [
    { item: `Simples Nacional (DAS, Anexo ${anexo})`, valor: f(das), nota: `alíquota efetiva de ${(aliq * 100).toFixed(2).replace(".", ",")}%` },
    { item: `INSS do pró-labore (${e.socios} ${e.socios > 1 ? "sócios" : "sócio"})`, valor: f(inss), nota: `11% sobre R$ ${proLaborePorSocio.toLocaleString("pt-BR")} por sócio` },
    { item: "Contabilidade", valor: honorario, nota: "faixa de mercado; o escritório confirma" },
    { item: "Certificado digital (rateio mensal)", valor: f(certificadoMes) },
  ];

  if (proLaborePorSocio > p.isencaoIrMensal) {
    alertas.push(
      `O pró-labore de cada sócio passa de R$ ${p.isencaoIrMensal.toLocaleString("pt-BR")} por mês, então há IR retido na fonte. Ele não entra nesta conta.`,
    );
  }
  if (fatorR) {
    alertas.push(
      `Sua atividade cairia no Anexo V. Com pró-labore de 28% do faturamento, ela vai para o Anexo III e você economiza cerca de R$ ${fatorR.economiaMensal.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} por mês. É esse tipo de planejamento que um contador faz.`,
    );
  }

  const ab = soma(abertura.map((l) => l.valor));
  const me = soma(mensal.map((l) => l.valor));
  return {
    regime: "Simples Nacional",
    anexo,
    aliquotaEfetiva: aliq,
    abertura: { total: ab, linhas: abertura },
    mensal: { total: me, linhas: mensal },
    primeiroAno: { min: arred(ab.min + me.min * 12), max: arred(ab.max + me.max * 12) },
    fatorR,
    alertas,
  };
}
