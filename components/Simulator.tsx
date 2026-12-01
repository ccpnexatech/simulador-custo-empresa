"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ATIVIDADES, calcular, validar, type Atividade, type Resultado } from "@/lib/calc";
import { faixa, moeda } from "@/lib/format";
import { getUtm, track } from "@/lib/analytics";
import { BRAND } from "@/lib/brand";

const parseMoeda = (s: string) => Number(s.replace(/\D/g, "")) || 0;
const mascaraMoeda = (n: number) => (n ? n.toLocaleString("pt-BR") : "");

export default function Simulator() {
  const [faturamento, setFaturamento] = useState(15000);
  const [atividade, setAtividade] = useState<Atividade>("servicos");
  const [socios, setSocios] = useState(1);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const iniciou = useRef(false);

  useEffect(() => {
    getUtm();
  }, []);

  const marcarInicio = () => {
    if (!iniciou.current) {
      iniciou.current = true;
      track("simulator_start");
    }
  };

  const simular = (e: React.FormEvent) => {
    e.preventDefault();
    const entrada = { faturamentoMensal: faturamento, atividade, socios };
    const msg = validar(entrada);
    if (msg) {
      setErro(msg);
      return;
    }
    setErro(null);
    const r = calcular(entrada);
    setResultado(r);
    track("simulation_complete", {
      atividade,
      socios,
      faixa_faturamento: faixaFaturamento(faturamento),
      regime: r.regime,
      anexo: r.anexo,
      fator_r: Boolean(r.fatorR),
    });
    requestAnimationFrame(() =>
      document.getElementById("resultado")?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  return (
    <>
      <form className="card form" onSubmit={simular} onFocus={marcarInicio} noValidate>
        <label>
          <span>Quanto a empresa vai faturar por mês?</span>
          <div className="input-moeda">
            <span aria-hidden>R$</span>
            <input
              inputMode="numeric"
              aria-label="Faturamento mensal em reais"
              value={mascaraMoeda(faturamento)}
              onChange={(e) => setFaturamento(parseMoeda(e.target.value))}
              placeholder="15.000"
            />
          </div>
        </label>

        <fieldset>
          <legend>Qual é a atividade?</legend>
          <div className="opcoes">
            {(Object.keys(ATIVIDADES) as Atividade[]).map((k) => (
              <label key={k} className={`opcao ${atividade === k ? "ativa" : ""}`}>
                <input
                  type="radio"
                  name="atividade"
                  value={k}
                  checked={atividade === k}
                  onChange={() => setAtividade(k)}
                />
                <strong>{ATIVIDADES[k].label}</strong>
                <small>{ATIVIDADES[k].exemplo}</small>
              </label>
            ))}
          </div>
        </fieldset>

        <label>
          <span>Quantos sócios?</span>
          <div className="stepper">
            <button type="button" aria-label="Menos um sócio" onClick={() => setSocios((s) => Math.max(1, s - 1))}>
              −
            </button>
            <output aria-live="polite">{socios}</output>
            <button type="button" aria-label="Mais um sócio" onClick={() => setSocios((s) => Math.min(10, s + 1))}>
              +
            </button>
          </div>
        </label>

        {erro && <p className="erro" role="alert">{erro}</p>}
        <button className="btn primario" type="submit">
          Calcular meus custos
        </button>
      </form>

      {resultado && (
        <ResultadoView r={resultado} entrada={{ faturamentoMensal: faturamento, atividade, socios }} />
      )}
    </>
  );
}

function faixaFaturamento(v: number) {
  if (v <= 6750) return "ate_6.7k";
  if (v <= 20000) return "6.7k_20k";
  if (v <= 50000) return "20k_50k";
  if (v <= 100000) return "50k_100k";
  return "100k_mais";
}

function ResultadoView({
  r,
  entrada,
}: {
  r: Resultado;
  entrada: { faturamentoMensal: number; atividade: Atividade; socios: number };
}) {
  if (r.regime === "Fora do Simples") {
    return (
      <section id="resultado" className="card">
        <h2>Esse caso precisa de um contador desde o começo</h2>
        {r.alertas.map((a) => (
          <p key={a}>{a}</p>
        ))}
        <LeadForm entrada={entrada} regime={r.regime} />
      </section>
    );
  }

  return (
    <section id="resultado" className="card resultado" aria-live="polite">
      <p className="tag">
        {r.regime}
        {r.anexo ? ` · Anexo ${r.anexo}` : ""}
      </p>
      <div className="totais">
        <div>
          <small>Para abrir</small>
          <strong>{faixa(r.abertura.total)}</strong>
        </div>
        <div>
          <small>Por mês</small>
          <strong>{faixa(r.mensal.total)}</strong>
        </div>
        <div>
          <small>1º ano completo</small>
          <strong>{faixa(r.primeiroAno)}</strong>
        </div>
      </div>

      {r.fatorR && (
        <div className="destaque">
          <strong>Economia possível de {moeda(r.fatorR.economiaMensal * 12)} por ano.</strong>
          <span>
            Com planejamento do pró-labore (Fator R), sua atividade sai do Anexo V e vai para o Anexo III.
          </span>
        </div>
      )}

      <Tabela titulo="Abertura (uma vez)" linhas={r.abertura.linhas} />
      <Tabela titulo="Manutenção (todo mês)" linhas={r.mensal.linhas} />

      {r.alertas.length > 0 && (
        <ul className="alertas">
          {r.alertas.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      )}

      <LeadForm entrada={entrada} regime={r.regime} />
    </section>
  );
}

function Tabela({ titulo, linhas }: { titulo: string; linhas: Resultado["mensal"]["linhas"] }) {
  return (
    <table>
      <caption>{titulo}</caption>
      <tbody>
        {linhas.map((l) => (
          <tr key={l.item}>
            <th scope="row">
              {l.item}
              {l.nota && <small>{l.nota}</small>}
            </th>
            <td>{faixa(l.valor, true)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function LeadForm({
  entrada,
  regime,
}: {
  entrada: { faturamentoMensal: number; atividade: Atividade; socios: number };
  regime: string;
}) {
  const [estado, setEstado] = useState<"idle" | "enviando" | "ok" | "erro">("idle");
  const [msg, setMsg] = useState("");
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        track("lead_form_view", { regime });
        obs.disconnect();
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [regime]);

  const whatsappLink = useMemo(() => {
    if (!BRAND.whatsapp) return null;
    const texto = `Olá! Fiz a simulação no site: faturamento de ${moeda(entrada.faturamentoMensal)}/mês, ${ATIVIDADES[entrada.atividade].label.toLowerCase()}, ${entrada.socios} sócio(s). Quero abrir minha empresa.`;
    return `https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(texto)}`;
  }, [entrada]);

  const enviar = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setEstado("enviando");
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          nome: fd.get("nome"),
          whatsapp: fd.get("whatsapp"),
          email: fd.get("email"),
          consentimento: fd.get("consentimento") === "on",
          website: fd.get("website"),
          simulacao: entrada,
          origem: getUtm(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.erro || "Erro ao enviar.");
      setEstado("ok");
      track("generate_lead", { regime, atividade: entrada.atividade, currency: "BRL", value: 1 });
    } catch (err) {
      setEstado("erro");
      setMsg(err instanceof Error ? err.message : "Erro ao enviar.");
      track("lead_error");
    }
  };

  if (estado === "ok") {
    return (
      <div className="lead ok" role="status">
        <h3>Recebido! A equipe da {BRAND.nome} vai te chamar no WhatsApp.</h3>
        {whatsappLink && (
          <a className="btn whatsapp" href={whatsappLink} target="_blank" rel="noopener" onClick={() => track("whatsapp_click", { posicao: "pos_lead" })}>
            Prefiro chamar agora no WhatsApp
          </a>
        )}
      </div>
    );
  }

  return (
    <form ref={ref} className="lead" onSubmit={enviar}>
      <h3>Quer o valor exato para o seu caso?</h3>
      <p>Um contador da {BRAND.nome} revisa esta simulação e te chama no WhatsApp, sem compromisso.</p>
      <div className="campos">
        <input name="nome" placeholder="Seu nome" autoComplete="name" required minLength={2} />
        <input name="whatsapp" placeholder="WhatsApp com DDD" inputMode="tel" autoComplete="tel" required />
        <input name="email" type="email" placeholder="E-mail (opcional)" autoComplete="email" />
        <input name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden />
      </div>
      <label className="consentimento">
        <input type="checkbox" name="consentimento" required />
        <span>Autorizo a {BRAND.nome} a me contatar sobre esta simulação (LGPD).</span>
      </label>
      {estado === "erro" && <p className="erro" role="alert">{msg}</p>}
      <div className="acoes">
        <button className="btn primario" disabled={estado === "enviando"}>
          {estado === "enviando" ? "Enviando..." : "Quero falar com um contador"}
        </button>
        {whatsappLink && (
          <a className="btn whatsapp" href={whatsappLink} target="_blank" rel="noopener" onClick={() => track("whatsapp_click", { posicao: "pre_lead" })}>
            Chamar no WhatsApp
          </a>
        )}
      </div>
    </form>
  );
}
