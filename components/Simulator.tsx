"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ATIVIDADES, calcular, validar, type Atividade, type Entrada } from "@/lib/calc";
import { aplicarPremissas, premissasPadrao, type Premissas as P } from "@/lib/params";
import { faixa } from "@/lib/format";
import { faixaFaturamento, getUtm, track } from "@/lib/analytics";
import Inputs from "./Inputs";
import Premissas from "./Premissas";
import LeadForm from "./LeadForm";
import { Alertas, Aliquota, FatorR, Kpis, Memoria, Projecao, SeuCenario } from "./Results";

const PADRAO: Entrada = { faturamentoMensal: 15000, atividade: "servicos", socios: 1 };

function lerUrl(): Entrada {
  const q = new URLSearchParams(window.location.search);
  const fat = Number(q.get("faturamento"));
  const atv = q.get("atividade") as Atividade | null;
  const soc = Number(q.get("socios"));
  return {
    faturamentoMensal: fat > 0 && fat < 10_000_000 ? Math.round(fat) : PADRAO.faturamentoMensal,
    atividade: atv && atv in ATIVIDADES ? atv : PADRAO.atividade,
    socios: soc >= 1 && soc <= 10 ? Math.round(soc) : PADRAO.socios,
  };
}

export default function Simulator() {
  const [entrada, setEntrada] = useState<Entrada>(PADRAO);
  const [premissas, setPremissas] = useState<P>(premissasPadrao());
  const [anuncio, setAnuncio] = useState("");
  const [copiado, setCopiado] = useState(false);
  const iniciou = useRef(false);
  const pronto = useRef(false);

  useEffect(() => {
    getUtm();
    setEntrada(lerUrl());
    pronto.current = true;
  }, []);

  const erro = validar(entrada);
  const resultado = useMemo(
    () => (erro ? null : calcular(entrada, aplicarPremissas(premissas))),
    [entrada, premissas, erro],
  );

  // URL compartilhável + anúncio para leitor de tela + evento, com debounce.
  useEffect(() => {
    if (!pronto.current || !resultado) return;
    const t = setTimeout(() => {
      const q = new URLSearchParams(window.location.search);
      q.set("faturamento", String(entrada.faturamentoMensal));
      q.set("atividade", entrada.atividade);
      q.set("socios", String(entrada.socios));
      window.history.replaceState(null, "", `?${q.toString()}`);
      setAnuncio(
        resultado.regime === "Fora do Simples"
          ? "Faturamento acima do limite do Simples Nacional."
          : `${resultado.regime}. Por mês: ${faixa(resultado.mensal.total)}. Para abrir: ${faixa(resultado.abertura.total)}. Primeiro ano: ${faixa(resultado.primeiroAno)}.`,
      );
      if (iniciou.current) {
        track("simulation_complete", {
          atividade: entrada.atividade,
          socios: entrada.socios,
          faixa_faturamento: faixaFaturamento(entrada.faturamentoMensal),
          regime: resultado.regime,
          anexo: resultado.anexo,
          fator_r: Boolean(resultado.fatorR),
        });
      }
    }, 900);
    return () => clearTimeout(t);
  }, [entrada, resultado]);

  const marcarInicio = useCallback(() => {
    if (!iniciou.current) {
      iniciou.current = true;
      track("simulator_start");
    }
  }, []);

  const copiarLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
      track("share", { method: "copy_link" });
    } catch {}
  };

  return (
    <div className="app">
      <section id="entrada" className="painel painel-entrada" aria-labelledby="entrada-t" tabIndex={-1}>
        <h2 id="entrada-t" className="painel-titulo">Sua empresa</h2>
        <p className="ajuda">O resultado atualiza enquanto você preenche.</p>
        <Inputs entrada={entrada} onChange={setEntrada} onStart={marcarInicio} />
        <Premissas valor={premissas} onChange={setPremissas} />
      </section>

      <section id="resultado" className="painel painel-resultado" aria-labelledby="resultado-t" tabIndex={-1}>
        <div className="resultado-cabeca">
          <h2 id="resultado-t" className="painel-titulo">Resultado estimado</h2>
          {resultado && <Aliquota r={resultado} />}
        </div>
        <div className="sr-only" aria-live="polite" aria-atomic="true">{anuncio}</div>

        {erro && <p className="erro" role="alert">{erro}</p>}

        {resultado?.regime === "Fora do Simples" && (
          <div className="bloco">
            <h3 className="bloco-titulo">Esse caso precisa de um contador desde o começo</h3>
            {resultado.alertas.map((a) => <p key={a}>{a}</p>)}
          </div>
        )}

        {resultado && resultado.regime !== "Fora do Simples" && (
          <>
            <Kpis r={resultado} />
            <SeuCenario r={resultado} e={entrada} />
            <FatorR r={resultado} />
            <Projecao r={resultado} />
            <Memoria r={resultado} />
            <Alertas r={resultado} />
            <div className="acoes-secundarias">
              <button type="button" className="btn-link" onClick={copiarLink}>
                {copiado ? "Link copiado" : "Copiar link desta simulação"}
              </button>
              <button type="button" className="btn-link" onClick={() => { track("print"); window.print(); }}>
                Imprimir ou salvar em PDF
              </button>
              <span className="sr-only" role="status">{copiado ? "Link copiado" : ""}</span>
            </div>
          </>
        )}

        {resultado && <LeadForm entrada={entrada} regime={resultado.regime} />}
      </section>
    </div>
  );
}
