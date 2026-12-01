import { describe, expect, it } from "vitest";
import { calcular, validar } from "./calc";
import { aliquotaEfetiva } from "./simples";
import { aplicarPremissas, premissasPadrao } from "./params";

describe("aliquotaEfetiva", () => {
  it("usa a alíquota nominal na 1ª faixa", () => {
    expect(aliquotaEfetiva("III", 120_000)).toBeCloseTo(0.06);
  });
  it("aplica a parcela a deduzir na 2ª faixa do Anexo III", () => {
    // (300.000 x 11,2% - 9.360) / 300.000 = 8,08%
    expect(aliquotaEfetiva("III", 300_000)).toBeCloseTo(0.0808, 4);
  });
  it("recusa receita acima do limite do Simples", () => {
    expect(() => aliquotaEfetiva("I", 5_000_000)).toThrow();
  });
});

describe("calcular", () => {
  it("enquadra como MEI quando pode", () => {
    const r = calcular({ faturamentoMensal: 5_000, atividade: "servicos", socios: 1 });
    expect(r.regime).toBe("MEI");
    expect(r.mensal.linhas[0].valor.min).toBeCloseTo(86.05);
  });

  it("não deixa sociedade ser MEI", () => {
    const r = calcular({ faturamentoMensal: 5_000, atividade: "servicos", socios: 2 });
    expect(r.regime).toBe("Simples Nacional");
  });

  it("calcula DAS do comércio no Anexo I", () => {
    const r = calcular({ faturamentoMensal: 20_000, atividade: "comercio", socios: 1 });
    expect(r.anexo).toBe("I");
    // RBT12 240k: (240.000 x 7,3% - 5.940) / 240.000 = 4,825% -> R$ 965
    expect(r.mensal.linhas[0].valor.min).toBeCloseTo(965);
  });

  it("aplica o Fator R quando compensa", () => {
    const r = calcular({ faturamentoMensal: 15_000, atividade: "intelectual", socios: 1 });
    expect(r.anexo).toBe("III");
    expect(r.fatorR?.economiaMensal).toBeGreaterThan(0);
  });

  it("sinaliza faturamento fora do Simples", () => {
    const r = calcular({ faturamentoMensal: 500_000, atividade: "servicos", socios: 2 });
    expect(r.regime).toBe("Fora do Simples");
  });

  it("valida entradas", () => {
    expect(validar({ faturamentoMensal: 0, atividade: "servicos", socios: 1 })).not.toBeNull();
    expect(validar({ faturamentoMensal: 10_000, atividade: "servicos", socios: 0 })).not.toBeNull();
  });
});


describe("premissas editáveis", () => {
  it("usa o honorário informado no lugar da tabela", () => {
    const pr = { ...premissasPadrao(), honorarioMensal: { min: 900, max: 900 } };
    const r = calcular({ faturamentoMensal: 20_000, atividade: "servicos", socios: 1 }, aplicarPremissas(pr));
    expect(r.mensal.linhas.find((l) => l.id === "contabilidade")!.valor).toEqual({ min: 900, max: 900 });
  });

  it("recalcula o INSS com outro pró-labore mínimo", () => {
    const pr = { ...premissasPadrao(), proLaboreMinimo: 3000 };
    const r = calcular({ faturamentoMensal: 20_000, atividade: "servicos", socios: 2 }, aplicarPremissas(pr));
    expect(r.mensal.linhas.find((l) => l.id === "inss")!.valor.min).toBeCloseTo(660);
  });

  it("gera memória de cálculo com a alíquota efetiva", () => {
    const r = calcular({ faturamentoMensal: 25_000, atividade: "servicos", socios: 1 });
    const das = r.mensal.linhas.find((l) => l.id === "das")!;
    expect(das.memoria.join(" ")).toContain("8,08%");
  });

  it("calcula a sobra mensal para os sócios", () => {
    const r = calcular({ faturamentoMensal: 15_000, atividade: "intelectual", socios: 1 });
    expect(r.sobraMensal.max).toBeLessThan(15_000);
    expect(r.fatorR!.custoAnexoV).toBeGreaterThan(r.fatorR!.custoAnexoIII);
  });
});
