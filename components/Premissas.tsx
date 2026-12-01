"use client";
import { useId, useState } from "react";
import type { Faixa } from "@/lib/params";
import type { Premissas as P } from "@/lib/params";
import { premissasPadrao } from "@/lib/params";
import { numero } from "@/lib/format";
import { track } from "@/lib/analytics";

type Props = { valor: P; onChange: (p: P) => void };

const padrao = premissasPadrao();

export default function Premissas({ valor, onChange }: Props) {
  const [aberto, setAberto] = useState(false);
  const id = useId();
  const alterado = JSON.stringify(valor) !== JSON.stringify(padrao);

  const set = (patch: Partial<P>, campo: string) => {
    onChange({ ...valor, ...patch });
    track("assumptions_change", { campo });
  };

  return (
    <section className="premissas" aria-labelledby={`${id}-t`}>
      <button
        type="button"
        className="premissas-toggle"
        aria-expanded={aberto}
        aria-controls={`${id}-p`}
        onClick={() => setAberto((v) => !v)}
      >
        <span id={`${id}-t`}>Ajustar premissas</span>
        {alterado && <span className="selo">Personalizado</span>}
        <span className="seta" aria-hidden="true" />
      </button>
      <div id={`${id}-p`} className="expansivel" data-open={aberto} inert={!aberto}>
        <div className="expansivel-inner">
          <p className="ajuda">
            Use os valores do seu escritório ou do seu caso. Os valores de lei (tabelas do Simples e teto do INSS) ficam fixos.
          </p>
          <div className="grade-premissas">
            <CampoNumero label="Pró-labore mínimo por sócio" ajuda="Padrão: 1 salário mínimo de 2026" valor={valor.proLaboreMinimo} onChange={(v) => set({ proLaboreMinimo: Math.max(0, v) }, "pro_labore")} />
            <CampoNumero label="Taxa da Junta Comercial" valor={valor.jucec} onChange={(v) => set({ jucec: v }, "jucec")} />
            <CampoNumero label="Certificado digital (ano)" valor={valor.certificadoDigital} onChange={(v) => set({ certificadoDigital: v }, "certificado")} />
            <CampoFaixa label="Alvará de funcionamento" valor={valor.alvara} onChange={(v) => v && set({ alvara: v }, "alvara")} />
            <CampoFaixa label="Honorário de abertura" valor={valor.honorarioAbertura} onChange={(v) => v && set({ honorarioAbertura: v }, "honorario_abertura")} />
            <CampoFaixa
              label="Honorário contábil mensal"
              ajuda="Em branco, usamos a faixa de mercado pelo faturamento"
              valor={valor.honorarioMensal}
              opcional
              onChange={(v) => set({ honorarioMensal: v }, "honorario_mensal")}
            />
          </div>
          <button type="button" className="btn-link" disabled={!alterado} onClick={() => { onChange(premissasPadrao()); track("assumptions_change", { campo: "reset" }); }}>
            Restaurar valores padrão
          </button>
        </div>
      </div>
    </section>
  );
}

function InputMoeda({ id, value, onChange, label, placeholder }: { id: string; value: number | null; onChange: (v: number | null) => void; label: string; placeholder?: string }) {
  return (
    <div className="input-moeda pequeno">
      <span aria-hidden="true">R$</span>
      <input
        id={id}
        inputMode="numeric"
        aria-label={label}
        value={value === null ? "" : numero(value)}
        placeholder={placeholder}
        onChange={(e) => {
          const raw = e.target.value.replace(/\D/g, "");
          onChange(raw === "" ? null : Number(raw));
        }}
      />
    </div>
  );
}

function CampoNumero({ label, ajuda, valor, onChange }: { label: string; ajuda?: string; valor: number; onChange: (v: number) => void }) {
  const id = useId();
  return (
    <div className="premissa">
      <label htmlFor={id}>{label}</label>
      <InputMoeda id={id} label={label} value={valor} onChange={(v) => onChange(v ?? 0)} />
      {ajuda && <small>{ajuda}</small>}
    </div>
  );
}

function CampoFaixa({ label, ajuda, valor, onChange, opcional }: { label: string; ajuda?: string; valor: Faixa | null; onChange: (v: Faixa | null) => void; opcional?: boolean }) {
  const id = useId();
  const upd = (k: "min" | "max", v: number | null) => {
    if (v === null) {
      if (opcional) return onChange(null);
      v = 0;
    }
    const base = valor ?? { min: v, max: v };
    const novo = { ...base, [k]: v };
    if (novo.max < novo.min) k === "min" ? (novo.max = novo.min) : (novo.min = novo.max);
    onChange(novo);
  };
  return (
    <fieldset className="premissa">
      <legend id={id}>{label}</legend>
      <div className="faixa-inputs">
        <InputMoeda id={`${id}-min`} label={`${label}, de`} value={valor?.min ?? null} placeholder={opcional ? "auto" : "0"} onChange={(v) => upd("min", v)} />
        <span aria-hidden="true">a</span>
        <InputMoeda id={`${id}-max`} label={`${label}, até`} value={valor?.max ?? null} placeholder={opcional ? "auto" : "0"} onChange={(v) => upd("max", v)} />
      </div>
      {ajuda && <small>{ajuda}</small>}
    </fieldset>
  );
}
