"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ATIVIDADES, type Entrada } from "@/lib/calc";
import { moeda } from "@/lib/format";
import { getUtm, track } from "@/lib/analytics";
import { BRAND } from "@/lib/brand";

export default function LeadForm({ entrada, regime }: { entrada: Entrada; regime: string }) {
  const [estado, setEstado] = useState<"idle" | "enviando" | "ok" | "erro">("idle");
  const [msg, setMsg] = useState("");
  const ref = useRef<HTMLFormElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const id = useId();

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

  useEffect(() => {
    if (estado === "ok") statusRef.current?.focus();
  }, [estado]);

  const whatsappLink = useMemo(() => {
    if (!BRAND.whatsapp) return null;
    const texto = `Olá! Fiz a simulação no site: faturamento de ${moeda(entrada.faturamentoMensal)}/mês, ${ATIVIDADES[entrada.atividade].label.toLowerCase()}, ${entrada.socios} sócio(s). Quero abrir minha empresa.`;
    return `https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(texto)}`;
  }, [entrada]);

  const enviar = async (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const fd = new FormData(ev.currentTarget);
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
      if (!res.ok || !data.ok) throw new Error(data.erro || "Não foi possível enviar.");
      setEstado("ok");
      track("generate_lead", { regime, atividade: entrada.atividade, currency: "BRL", value: 1 });
    } catch (err) {
      setEstado("erro");
      setMsg(err instanceof Error ? err.message : "Não foi possível enviar.");
      track("lead_error");
    }
  };

  return (
    <section id="contato" className="lead reveal" aria-labelledby={`${id}-t`} tabIndex={-1}>
      {estado === "ok" ? (
        <div ref={statusRef} tabIndex={-1} role="status" className="lead-ok">
          <span className="check" aria-hidden="true" />
          <h3 id={`${id}-t`}>Recebido. A equipe da {BRAND.nome} vai te chamar no WhatsApp.</h3>
          <p>Levamos junto a sua simulação, então a conversa já começa do ponto certo.</p>
          {whatsappLink && (
            <a className="btn btn-sec" href={whatsappLink} target="_blank" rel="noopener" onClick={() => track("whatsapp_click", { posicao: "pos_lead" })}>
              Prefiro chamar agora no WhatsApp
            </a>
          )}
        </div>
      ) : (
        <form ref={ref} onSubmit={enviar} noValidate={false}>
          <h3 id={`${id}-t`} className="lead-titulo">Quer o valor exato para o seu caso?</h3>
          <p className="ajuda">Um contador da {BRAND.nome} revisa esta simulação e te chama no WhatsApp, sem compromisso.</p>
          <div className="campos">
            <div className="campo-lead">
              <label htmlFor={`${id}-nome`}>Nome</label>
              <input id={`${id}-nome`} name="nome" autoComplete="name" required minLength={2} />
            </div>
            <div className="campo-lead">
              <label htmlFor={`${id}-wpp`}>WhatsApp com DDD</label>
              <input id={`${id}-wpp`} name="whatsapp" inputMode="tel" autoComplete="tel" required placeholder="(85) 90000-0000" />
            </div>
            <div className="campo-lead">
              <label htmlFor={`${id}-mail`}>E-mail <span className="opcional">(opcional)</span></label>
              <input id={`${id}-mail`} name="email" type="email" autoComplete="email" />
            </div>
            <input name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
          </div>
          <label className="consentimento">
            <input type="checkbox" name="consentimento" required />
            <span>Autorizo a {BRAND.nome} a me contatar sobre esta simulação, conforme a LGPD.</span>
          </label>
          <div aria-live="assertive">{estado === "erro" && <p className="erro" role="alert">{msg}</p>}</div>
          <div className="acoes">
            <button className="btn" disabled={estado === "enviando"} aria-busy={estado === "enviando"}>
              {estado === "enviando" ? "Enviando…" : "Quero falar com um contador"}
              <span aria-hidden="true" className="btn-seta">→</span>
            </button>
            {whatsappLink && (
              <a className="btn btn-sec" href={whatsappLink} target="_blank" rel="noopener" onClick={() => track("whatsapp_click", { posicao: "pre_lead" })}>
                Chamar no WhatsApp
              </a>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
