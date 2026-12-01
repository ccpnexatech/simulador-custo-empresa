"use client";
import { useId } from "react";
import { ATIVIDADES, type Atividade, type Entrada } from "@/lib/calc";
import { moeda, numero } from "@/lib/format";

const ATALHOS = [5_000, 15_000, 40_000, 100_000];
const MAX_SLIDER = 400_000;

type Props = {
  entrada: Entrada;
  onChange: (e: Entrada) => void;
  onStart: () => void;
};

export default function Inputs({ entrada, onChange, onStart }: Props) {
  const fid = useId();
  const set = (patch: Partial<Entrada>) => onChange({ ...entrada, ...patch });
  const fat = entrada.faturamentoMensal;

  return (
    <div className="inputs" onFocusCapture={onStart} onPointerDownCapture={onStart}>
      <div className="campo">
        <label htmlFor={`${fid}-fat`} className="rotulo">
          <span className="passo mono" aria-hidden="true">01</span>
          Faturamento mensal
        </label>
        <div className="input-moeda">
          <span aria-hidden="true">R$</span>
          <input
            id={`${fid}-fat`}
            inputMode="numeric"
            autoComplete="off"
            aria-describedby={`${fid}-fat-ajuda`}
            value={fat ? numero(fat) : ""}
            onChange={(e) => set({ faturamentoMensal: Number(e.target.value.replace(/\D/g, "")) || 0 })}
            placeholder="15.000"
          />
        </div>
        <input
          type="range"
          className="slider"
          min={1000}
          max={MAX_SLIDER}
          step={500}
          value={Math.min(fat || 1000, MAX_SLIDER)}
          onChange={(e) => set({ faturamentoMensal: Number(e.target.value) })}
          aria-label="Ajustar faturamento mensal"
          aria-valuetext={moeda(fat)}
          style={{ ["--p" as string]: `${(Math.min(fat, MAX_SLIDER) / MAX_SLIDER) * 100}%` }}
        />
        <div className="atalhos" role="group" aria-label="Valores rápidos">
          {ATALHOS.map((v) => (
            <button key={v} type="button" className={`chip ${fat === v ? "ativo" : ""}`} aria-pressed={fat === v} onClick={() => set({ faturamentoMensal: v })}>
              {moeda(v).replace(".000", " mil")}
            </button>
          ))}
        </div>
        <p id={`${fid}-fat-ajuda`} className="ajuda">
          Média do que você espera receber por mês, antes de qualquer desconto. Equivale a {moeda(fat * 12)} por ano.
        </p>
      </div>

      <fieldset className="campo">
        <legend className="rotulo">
          <span className="passo mono" aria-hidden="true">02</span>
          Atividade principal
        </legend>
        <div className="opcoes">
          {(Object.keys(ATIVIDADES) as Atividade[]).map((k) => (
            <label key={k} className={`opcao ${entrada.atividade === k ? "ativa" : ""}`}>
              <input type="radio" name={`${fid}-atividade`} value={k} checked={entrada.atividade === k} onChange={() => set({ atividade: k })} />
              <span className="opcao-titulo">{ATIVIDADES[k].label}</span>
              <span className="opcao-sub">{ATIVIDADES[k].exemplo}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="campo">
        <span className="rotulo" id={`${fid}-socios`}>
          <span className="passo mono" aria-hidden="true">03</span>
          Número de sócios
        </span>
        <div className="stepper" role="group" aria-labelledby={`${fid}-socios`}>
          <button type="button" aria-label="Remover um sócio" disabled={entrada.socios <= 1} onClick={() => set({ socios: Math.max(1, entrada.socios - 1) })}>
            −
          </button>
          <output aria-live="polite" aria-atomic="true">
            {entrada.socios} <span className="sr-only">{entrada.socios > 1 ? "sócios" : "sócio"}</span>
          </output>
          <button type="button" aria-label="Adicionar um sócio" disabled={entrada.socios >= 10} onClick={() => set({ socios: Math.min(10, entrada.socios + 1) })}>
            +
          </button>
        </div>
        <p className="ajuda">Cada sócio que trabalha na empresa recebe pró-labore e paga INSS.</p>
      </div>
    </div>
  );
}
