"use client";
import { useAnimatedNumber } from "@/hooks/useAnimatedNumber";
import { faixa as faixaTxt, igual, moeda } from "@/lib/format";
import type { Faixa } from "@/lib/params";

/** Valor animado na tela; o leitor de tela recebe só o texto final. */
export function Money({ value, centavos = false }: { value: Faixa; centavos?: boolean }) {
  const min = useAnimatedNumber(value.min);
  const max = useAnimatedNumber(value.max);
  const visual = igual(value) ? moeda(min, centavos) : (
    <>
      {moeda(min)} <span className="ate">a</span> {moeda(max)}
    </>
  );
  return (
    <>
      <span aria-hidden="true" className="num">
        {visual}
      </span>
      <span className="sr-only">{faixaTxt(value, centavos)}</span>
    </>
  );
}
