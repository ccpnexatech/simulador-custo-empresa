"use client";
import { useId, useState } from "react";
import { ATIVIDADES, anexoNome, type Categoria, type Entrada, type Linha, type Resultado } from "@/lib/calc";
import { faixa, media, moeda, pct } from "@/lib/format";
import { track } from "@/lib/analytics";
import { Money } from "./Money";

const CAT: Record<Categoria | "sobra", { label: string; cls: string }> = {
  imposto: { label: "Simples Nacional", cls: "c-imposto" },
  inss: { label: "INSS do pró-labore", cls: "c-inss" },
  contabilidade: { label: "Contabilidade", cls: "c-contab" },
  outros: { label: "Certificado e taxas", cls: "c-outros" },
  sobra: { label: "Fica com os sócios", cls: "c-sobra" },
};

export function Kpis({ r }: { r: Resultado }) {
  return (
    <div className="kpis">
      <Kpi rotulo="Para abrir" valor={<Money value={r.abertura.total} />} nota="Pago uma vez" />
      <Kpi rotulo="Por mês" valor={<Money value={r.mensal.total} />} nota="Impostos, INSS e contabilidade" destaque />
      <Kpi rotulo="1º ano completo" valor={<Money value={r.primeiroAno} />} nota="Abertura + 12 meses" />
    </div>
  );
}

function Kpi({ rotulo, valor, nota, destaque }: { rotulo: string; valor: React.ReactNode; nota: string; destaque?: boolean }) {
  return (
    <div className={`kpi ${destaque ? "kpi-destaque" : ""}`}>
      <span className="kpi-rotulo mono">{rotulo}</span>
      <strong className="kpi-valor">{valor}</strong>
      <span className="kpi-nota">{nota}</span>
    </div>
  );
}

/** "Como seria o seu": de cada R$ 100 faturados, para onde vai o dinheiro. */
export function SeuCenario({ r, e }: { r: Resultado; e: Entrada }) {
  const fat = e.faturamentoMensal;
  const porCat = (c: Categoria) => r.mensal.linhas.filter((l) => l.categoria === c).reduce((s, l) => s + media(l.valor), 0);
  const partes = (["imposto", "inss", "contabilidade", "outros"] as Categoria[]).map((c) => ({ c, v: porCat(c) }));
  const custo = partes.reduce((s, p) => s + p.v, 0);
  const sobra = Math.max(0, fat - custo);
  const todas = [...partes, { c: "sobra" as const, v: sobra }].filter((p) => p.v > 0);
  const de100 = (v: number) => (fat > 0 ? (v / fat) * 100 : 0);
  const atividade = ATIVIDADES[e.atividade].label.toLowerCase();

  return (
    <section className="bloco reveal" aria-labelledby="cenario-t">
      <h3 id="cenario-t" className="bloco-titulo">Como seria a sua empresa</h3>
      <p className="frase">
        Uma empresa de <strong>{atividade}</strong> com <strong>{e.socios} {e.socios > 1 ? "sócios" : "sócio"}</strong>, faturando{" "}
        <strong>{moeda(fat)}</strong> por mês{r.anexo ? <>, fica no <strong>{anexoNome(r.anexo)}</strong></> : <>, pode ser <strong>MEI</strong></>}. Depois de
        impostos e contabilidade, sobram cerca de <strong><Money value={r.sobraMensal} /></strong> por mês para os sócios
        {r.proLaborePorSocio > 0 && <>, já contando o pró-labore de {moeda(r.proLaborePorSocio)} de cada um</>}.
      </p>

      <p className="mono rotulo-mini">De cada R$ 100 faturados</p>
      <div className="barra" role="img" aria-label={todas.map((p) => `${CAT[p.c].label}: R$ ${de100(p.v).toFixed(2).replace(".", ",")}`).join("; ")}>
        {todas.map((p) => (
          <span key={p.c} className={`seg ${CAT[p.c].cls}`} style={{ width: `${de100(p.v)}%` }} />
        ))}
      </div>
      <ul className="legenda">
        {todas.map((p) => (
          <li key={p.c}>
            <span className={`ponto ${CAT[p.c].cls}`} aria-hidden="true" />
            <span className="legenda-nome">{CAT[p.c].label}</span>
            <span className="legenda-valor mono">R$ {de100(p.v).toFixed(2).replace(".", ",")}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function FatorR({ r }: { r: Resultado }) {
  if (!r.fatorR) return null;
  const { custoAnexoV, custoAnexoIII, economiaMensal } = r.fatorR;
  const max = Math.max(custoAnexoV, custoAnexoIII);
  return (
    <section className="bloco bloco-fator reveal" aria-labelledby="fator-t">
      <div className="fator-topo">
        <h3 id="fator-t" className="bloco-titulo">Planejamento que paga o contador</h3>
        <p className="economia">
          <span className="mono">Economia estimada</span>
          <strong>{moeda(economiaMensal * 12)}</strong>
          <span>por ano</span>
        </p>
      </div>
      <p className="ajuda">
        Sua atividade cai no Anexo V. Com pró-labore de 28% do faturamento (Fator R), ela passa para o Anexo III. A conta abaixo soma DAS e INSS nos dois cenários.
      </p>
      <dl className="comparativo">
        <div>
          <dt>Sem planejamento (Anexo V)</dt>
          <dd>
            <span className="trilho"><span className="preenche c-alerta" style={{ width: `${(custoAnexoV / max) * 100}%` }} /></span>
            <span className="mono">{moeda(custoAnexoV, true)}/mês</span>
          </dd>
        </div>
        <div>
          <dt>Com Fator R (Anexo III)</dt>
          <dd>
            <span className="trilho"><span className="preenche c-sobra" style={{ width: `${(custoAnexoIII / max) * 100}%` }} /></span>
            <span className="mono">{moeda(custoAnexoIII, true)}/mês</span>
          </dd>
        </div>
      </dl>
    </section>
  );
}

/** Custo acumulado no 1º ano (faixa mínima e máxima). */
export function Projecao({ r }: { r: Resultado }) {
  const id = useId();
  const meses = Array.from({ length: 13 }, (_, i) => i);
  const acumMin = meses.map((m) => r.abertura.total.min + r.mensal.total.min * m);
  const acumMax = meses.map((m) => r.abertura.total.max + r.mensal.total.max * m);
  const teto = Math.max(...acumMax) * 1.08 || 1;
  const W = 600, H = 200, PX = 8, PY = 14;
  const x = (m: number) => PX + (m / 12) * (W - PX * 2);
  const y = (v: number) => H - PY - (v / teto) * (H - PY * 2);
  const linha = (arr: number[]) => arr.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${linha(acumMax)} ${acumMin.map((v, i) => `L${x(12 - i).toFixed(1)},${y(acumMin[12 - i]).toFixed(1)}`).join(" ")} Z`;
  const [ver, setVer] = useState(false);

  return (
    <section className="bloco reveal" aria-labelledby={`${id}-t`}>
      <div className="bloco-cabeca">
        <h3 id={`${id}-t`} className="bloco-titulo">Custo acumulado no 1º ano</h3>
        <button type="button" className="btn-link" aria-expanded={ver} aria-controls={`${id}-tab`} onClick={() => setVer((v) => !v)}>
          {ver ? "Ocultar tabela" : "Ver em tabela"}
        </button>
      </div>
      <figure className="grafico">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={`${id}-cap`} preserveAspectRatio="none">
          {[0.25, 0.5, 0.75].map((g) => (
            <line key={g} x1={PX} x2={W - PX} y1={H - PY - g * (H - PY * 2)} y2={H - PY - g * (H - PY * 2)} className="grade" />
          ))}
          <path d={area} className="area" />
          <path d={linha(acumMax)} className="linha" pathLength={1} key={`a${teto}`} />
          <path d={linha(acumMin)} className="linha linha-min" pathLength={1} key={`b${teto}`} />
          <circle cx={x(12)} cy={y(acumMax[12])} r="4" className="marco" />
        </svg>
        <div className="eixo mono" aria-hidden="true">
          <span>Abertura</span><span>Mês 6</span><span>Mês 12</span>
        </div>
        <figcaption id={`${id}-cap`} className="sr-only">
          Custo acumulado: {faixa(r.abertura.total)} na abertura, {faixa({ min: acumMin[6], max: acumMax[6] })} no mês 6 e {faixa(r.primeiroAno)} no mês 12.
        </figcaption>
      </figure>
      <div id={`${id}-tab`} className="expansivel" data-open={ver} inert={!ver}>
        <div className="expansivel-inner">
          <table className="tabela">
            <caption className="sr-only">Custo acumulado por mês</caption>
            <thead><tr><th scope="col">Mês</th><th scope="col">Acumulado</th></tr></thead>
            <tbody>
              {meses.map((m) => (
                <tr key={m}><th scope="row">{m === 0 ? "Abertura" : `Mês ${m}`}</th><td className="mono">{faixa({ min: acumMin[m], max: acumMax[m] })}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/** Detalhamento linha a linha com a memória de cálculo ("ver cálculo"). */
export function Memoria({ r }: { r: Resultado }) {
  return (
    <section className="bloco reveal" aria-labelledby="memoria-t">
      <h3 id="memoria-t" className="bloco-titulo">Detalhamento e memória de cálculo</h3>
      <p className="ajuda">Abra cada linha para ver a conta feita com os seus números.</p>
      <Grupo titulo="Abertura, paga uma vez" linhas={r.abertura.linhas} total={r.abertura.total} />
      <Grupo titulo="Manutenção, todo mês" linhas={r.mensal.linhas} total={r.mensal.total} />
    </section>
  );
}

function Grupo({ titulo, linhas, total }: { titulo: string; linhas: Linha[]; total: Resultado["mensal"]["total"] }) {
  return (
    <div className="grupo">
      <h4 className="grupo-titulo mono">{titulo}</h4>
      <ul className="linhas">
        {linhas.map((l) => (
          <LinhaItem key={l.id} l={l} />
        ))}
      </ul>
      <p className="grupo-total">
        <span>Total</span>
        <strong><Money value={total} centavos /></strong>
      </p>
    </div>
  );
}

function LinhaItem({ l }: { l: Linha }) {
  const [aberto, setAberto] = useState(false);
  const id = useId();
  return (
    <li className={`linha-item ${aberto ? "aberta" : ""}`}>
      <div className="linha-topo">
        <span className={`ponto ${CAT[l.categoria].cls}`} aria-hidden="true" />
        <span className="linha-nome">
          {l.item}
          {l.nota && <small>{l.nota}</small>}
        </span>
        <span className="linha-valor mono"><Money value={l.valor} centavos /></span>
      </div>
      <button
        type="button"
        className="ver-calculo"
        aria-expanded={aberto}
        aria-controls={`${id}-m`}
        onClick={() => {
          setAberto((v) => !v);
          if (!aberto) track("calculation_view", { linha: l.id });
        }}
      >
        {aberto ? "Ocultar cálculo" : "Ver cálculo"}
        <span className="sr-only"> de {l.item}</span>
        <span className="seta" aria-hidden="true" />
      </button>
      <div id={`${id}-m`} className="expansivel memoria-painel" data-open={aberto} inert={!aberto}>
        <div className="expansivel-inner">
          <ol className="passos">
            {l.memoria.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ol>
        </div>
      </div>
    </li>
  );
}

export function Alertas({ r }: { r: Resultado }) {
  const itens = r.alertas.filter((a) => !/Fator R|Anexo V/.test(a));
  if (!itens.length) return null;
  return (
    <aside className="alertas reveal" aria-label="Pontos de atenção">
      {itens.map((a) => (
        <p key={a}>{a}</p>
      ))}
    </aside>
  );
}

export function Aliquota({ r }: { r: Resultado }) {
  return (
    <div className="selos">
      <span className="selo-regime">{r.regime}{r.anexo ? ` · Anexo ${r.anexo}` : ""}</span>
      {r.aliquotaEfetiva !== undefined && <span className="selo-sec mono">Alíquota efetiva {pct(r.aliquotaEfetiva, 2)}</span>}
    </div>
  );
}
