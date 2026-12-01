import { PARAMS_2026, type Faixa, type Params } from "./params";
import { TABELAS, aliquotaEfetiva, faixaDoAnexo, type Anexo } from "./simples";

export type { Faixa };

export type Atividade = "comercio" | "industria" | "servicos" | "intelectual";

export const ATIVIDADES: Record<Atividade, { label: string; exemplo: string }> = {
  comercio: { label: "Comércio", exemplo: "Loja, e-commerce, revenda" },
  industria: { label: "Indústria", exemplo: "Fabricação, confecção, alimentos" },
  servicos: { label: "Serviços gerais", exemplo: "Salão, academia, manutenção" },
  intelectual: { label: "Serviços profissionais", exemplo: "TI, saúde, consultoria, engenharia" },
};

export type Entrada = { faturamentoMensal: number; atividade: Atividade; socios: number };

export type Categoria = "imposto" | "inss" | "contabilidade" | "outros";

export type Linha = {
  id: string;
  item: string;
  valor: Faixa;
  nota?: string;
  categoria: Categoria;
  /** Memória de cálculo: passos com os números reais da simulação. */
  memoria: string[];
};

export type Resultado = {
  regime: "MEI" | "Simples Nacional" | "Fora do Simples";
  anexo?: Anexo;
  aliquotaEfetiva?: number;
  rbt12: number;
  proLaborePorSocio: number;
  abertura: { total: Faixa; linhas: Linha[] };
  mensal: { total: Faixa; linhas: Linha[] };
  primeiroAno: Faixa;
  /** O que sobra por mês para os sócios (inclui o pró-labore, que é deles). */
  sobraMensal: Faixa;
  fatorR?: {
    proLaboreTotal: number;
    economiaMensal: number;
    custoAnexoV: number;
    custoAnexoIII: number;
  };
  alertas: string[];
};

const f = (v: number): Faixa => ({ min: v, max: v });
const soma = (xs: Faixa[]): Faixa => ({
  min: arred(xs.reduce((s, x) => s + x.min, 0)),
  max: arred(xs.reduce((s, x) => s + x.max, 0)),
});
export const arred = (n: number) => Math.round(n * 100) / 100;

const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = (v: number, casas = 2) => `${(v * 100).toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })}%`;
const faixaTxt = (x: Faixa) => (x.min === x.max ? brl(x.min) : `${brl(x.min)} a ${brl(x.max)}`);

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

function honorarioMensal(faturamentoMensal: number, atividade: Atividade, p: Params) {
  if (p.honorarioMensal) return { valor: p.honorarioMensal, origem: "valor informado por você nas premissas" };
  const faixa = p.honorarios.find((h) => faturamentoMensal <= h.ate)!;
  const comercio = atividade === "comercio" || atividade === "industria";
  const m = comercio ? p.multiplicadorHonorarioComercio : 1;
  const teto = faixa.ate === Infinity ? "acima de R$ 100 mil/mês" : `até ${brl(faixa.ate)}/mês`;
  return {
    valor: { min: Math.round(faixa.faixa.min * m), max: Math.round(faixa.faixa.max * m) },
    origem: `faixa de mercado para faturamento ${teto}${comercio ? ", +20% por obrigações de estoque e ICMS" : ""}`,
  };
}

export function calcular(e: Entrada, p: Params = PARAMS_2026): Resultado {
  const erro = validar(e);
  if (erro) throw new Error(erro);

  const rbt12 = e.faturamentoMensal * 12;
  const alertas: string[] = [];
  const podeSerMei = rbt12 <= p.mei.limiteAnual && e.socios === 1 && e.atividade !== "intelectual";

  if (podeSerMei) {
    const adicional = e.atividade === "servicos" ? p.mei.adicionalIss : p.mei.adicionalIcms;
    const das = arred(p.mei.dasBase + adicional);
    const abertura: Linha[] = [
      {
        id: "registro", item: "Registro no Portal do Empreendedor", valor: f(0), nota: "Gratuito", categoria: "outros",
        memoria: ["O MEI é aberto no gov.br, sem taxa de Junta Comercial nem honorário obrigatório."],
      },
      {
        id: "certificado", item: "Certificado digital", valor: { min: 0, max: p.abertura.certificadoDigital }, nota: "Opcional no MEI", categoria: "outros",
        memoria: [`O MEI não é obrigado a ter e-CNPJ. Se quiser, o certificado A1 custa cerca de ${brl(p.abertura.certificadoDigital)} por ano.`],
      },
    ];
    const mensal: Linha[] = [
      {
        id: "das", item: "DAS do MEI", valor: f(das), nota: "Valor fixo, já inclui o INSS", categoria: "imposto",
        memoria: [
          `INSS: 5% do salário mínimo (${brl(p.salarioMinimo)}) = ${brl(p.mei.dasBase)}`,
          `${e.atividade === "servicos" ? "ISS" : "ICMS"}: ${brl(adicional)} fixo`,
          `DAS = ${brl(p.mei.dasBase)} + ${brl(adicional)} = ${brl(das)} por mês, qualquer que seja o faturamento`,
        ],
      },
      {
        id: "contabilidade", item: "Contabilidade", valor: p.honorarioMei, nota: "Opcional no MEI", categoria: "contabilidade",
        memoria: ["O MEI pode cuidar sozinho da declaração anual (DASN-SIMEI). Muitos contratam apoio por até R$ 150/mês."],
      },
    ];
    alertas.push(
      `Com faturamento de até ${brl(p.mei.limiteAnual)} por ano você pode ser MEI. Se passar disso, o desenquadramento gera imposto retroativo, então planeje a migração antes.`,
    );
    const ab = soma(abertura.map((l) => l.valor));
    const me = soma(mensal.map((l) => l.valor));
    return {
      regime: "MEI", rbt12, proLaborePorSocio: 0,
      abertura: { total: ab, linhas: abertura },
      mensal: { total: me, linhas: mensal },
      primeiroAno: { min: arred(ab.min + me.min * 12), max: arred(ab.max + me.max * 12) },
      sobraMensal: { min: arred(e.faturamentoMensal - me.max), max: arred(e.faturamentoMensal - me.min) },
      alertas,
    };
  }

  if (rbt12 > p.simplesLimiteAnual) {
    alertas.push(
      "Esse faturamento passa do limite do Simples Nacional (R$ 4,8 milhões por ano). A empresa vai para Lucro Presumido ou Real, e a conta precisa ser feita com o contador.",
    );
    return {
      regime: "Fora do Simples", rbt12, proLaborePorSocio: 0,
      abertura: { total: f(0), linhas: [] }, mensal: { total: f(0), linhas: [] },
      primeiroAno: f(0), sobraMensal: f(0), alertas,
    };
  }

  const proLaboreMinimo = p.salarioMinimo;
  let anexo: Anexo =
    e.atividade === "comercio" ? "I" : e.atividade === "industria" ? "II" : e.atividade === "servicos" ? "III" : "V";
  let proLaborePorSocio = proLaboreMinimo;
  let fatorR: Resultado["fatorR"];

  if (e.atividade === "intelectual") {
    const custoV = arred(e.faturamentoMensal * aliquotaEfetiva("V", rbt12) + inssProLabore(proLaboreMinimo, e.socios, p));
    const proLaboreFatorR = Math.max(proLaboreMinimo, Math.ceil((e.faturamentoMensal * p.fatorRMinimo) / e.socios));
    const custoIII = arred(e.faturamentoMensal * aliquotaEfetiva("III", rbt12) + inssProLabore(proLaboreFatorR, e.socios, p));
    if (custoIII < custoV) {
      anexo = "III";
      proLaborePorSocio = proLaboreFatorR;
      fatorR = {
        proLaboreTotal: proLaboreFatorR * e.socios,
        economiaMensal: arred(custoV - custoIII),
        custoAnexoV: custoV,
        custoAnexoIII: custoIII,
      };
    }
  }

  const faixa = faixaDoAnexo(anexo, rbt12);
  const aliq = aliquotaEfetiva(anexo, rbt12);
  const das = arred(e.faturamentoMensal * aliq);
  const baseInss = Math.min(proLaborePorSocio, p.tetoInss);
  const inss = inssProLabore(proLaborePorSocio, e.socios, p);
  const hon = honorarioMensal(e.faturamentoMensal, e.atividade, p);
  const certificadoMes = arred(p.abertura.certificadoDigital / 12);

  const memoriaDas = [
    `Receita bruta dos últimos 12 meses (RBT12) = ${brl(e.faturamentoMensal)} × 12 = ${brl(rbt12)}`,
    `${anexoNome(anexo)}, ${faixa.indice}ª faixa (até ${brl(faixa.ate)}): alíquota nominal de ${pct(faixa.aliquota, 1)} e parcela a deduzir de ${brl(faixa.deducao)}`,
    `Alíquota efetiva = (RBT12 × nominal − dedução) ÷ RBT12 = (${brl(rbt12)} × ${pct(faixa.aliquota, 1)} − ${brl(faixa.deducao)}) ÷ ${brl(rbt12)} = ${pct(aliq)}`,
    `DAS = ${brl(e.faturamentoMensal)} × ${pct(aliq)} = ${brl(das)} por mês`,
  ];
  if (fatorR) {
    memoriaDas.push(
      `Fator R: com pró-labore de ${brl(fatorR.proLaboreTotal)} (28% do faturamento), a folha passa de 28% da receita e a atividade sai do Anexo V para o Anexo III.`,
    );
  }

  const abertura: Linha[] = [
    {
      id: "jucec", item: "Junta Comercial do Ceará (JUCEC)", valor: f(p.abertura.jucec), categoria: "outros",
      memoria: [`Taxa de registro do contrato social de Ltda ou SLU na JUCEC: ${brl(p.abertura.jucec)}, paga uma vez.`],
    },
    {
      id: "alvara", item: "Alvará de funcionamento", valor: p.abertura.alvara, nota: "Varia com o risco da atividade e a área", categoria: "outros",
      memoria: [
        `Licença de funcionamento da Prefeitura de Fortaleza: ${faixaTxt(p.abertura.alvara)}.`,
        "Atividades de baixo risco podem ter licença automática e custo menor. Clínicas e alimentos pedem vistoria e custam mais.",
      ],
    },
    {
      id: "certificado", item: "Certificado digital e-CNPJ", valor: f(p.abertura.certificadoDigital), categoria: "outros",
      memoria: [`Certificado A1, válido por 1 ano e obrigatório para emitir notas e entregar obrigações: ${brl(p.abertura.certificadoDigital)}.`],
    },
    {
      id: "honorarioAbertura", item: "Honorário de abertura", valor: p.abertura.honorarioAbertura, nota: "Muitos escritórios isentam com contrato anual", categoria: "contabilidade",
      memoria: [`Serviço do contador para registrar a empresa, enquadrar no Simples e tirar inscrições: ${faixaTxt(p.abertura.honorarioAbertura)}.`],
    },
  ];

  const mensal: Linha[] = [
    {
      id: "das", item: `Simples Nacional (DAS, Anexo ${anexo})`, valor: f(das), nota: `Alíquota efetiva de ${pct(aliq)}`, categoria: "imposto",
      memoria: memoriaDas,
    },
    {
      id: "inss", item: `INSS do pró-labore (${e.socios} ${e.socios > 1 ? "sócios" : "sócio"})`, valor: f(inss),
      nota: `11% sobre ${brl(proLaborePorSocio)} por sócio`, categoria: "inss",
      memoria: [
        `Pró-labore por sócio: ${brl(proLaborePorSocio)}${fatorR ? " (28% do faturamento dividido entre os sócios, para usar o Fator R)" : " (mínimo de 1 salário mínimo)"}`,
        `Base do INSS = menor valor entre o pró-labore e o teto (${brl(p.tetoInss)}) = ${brl(baseInss)}`,
        `INSS = 11% × ${brl(baseInss)} × ${e.socios} = ${brl(inss)} por mês`,
        "A contribuição patronal (CPP) já está dentro do DAS nos Anexos I, II, III e V.",
      ],
    },
    {
      id: "contabilidade", item: "Contabilidade", valor: hon.valor, nota: p.honorarioMensal ? "Valor informado" : "Faixa de mercado", categoria: "contabilidade",
      memoria: [`Honorário mensal: ${faixaTxt(hon.valor)}, ${hon.origem}.`],
    },
    {
      id: "certificadoMes", item: "Certificado digital (rateio mensal)", valor: f(certificadoMes), categoria: "outros",
      memoria: [`${brl(p.abertura.certificadoDigital)} por ano ÷ 12 = ${brl(certificadoMes)} por mês`],
    },
  ];

  if (proLaborePorSocio > p.isencaoIrMensal) {
    alertas.push(
      `O pró-labore de cada sócio passa de ${brl(p.isencaoIrMensal)} por mês, então há IR retido na fonte, que não entra nesta conta.`,
    );
  }

  const ab = soma(abertura.map((l) => l.valor));
  const me = soma(mensal.map((l) => l.valor));
  return {
    regime: "Simples Nacional",
    anexo,
    aliquotaEfetiva: aliq,
    rbt12,
    proLaborePorSocio,
    abertura: { total: ab, linhas: abertura },
    mensal: { total: me, linhas: mensal },
    primeiroAno: { min: arred(ab.min + me.min * 12), max: arred(ab.max + me.max * 12) },
    sobraMensal: { min: arred(e.faturamentoMensal - me.max), max: arred(e.faturamentoMensal - me.min) },
    fatorR,
    alertas,
  };
}

export function anexoNome(a: Anexo) {
  return { I: "Anexo I (comércio)", II: "Anexo II (indústria)", III: "Anexo III (serviços)", V: "Anexo V (serviços profissionais)" }[a];
}

export { TABELAS };
