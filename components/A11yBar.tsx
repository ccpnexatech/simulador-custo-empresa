"use client";
import { useEffect, useState } from "react";

const ESCALAS = [100, 112, 125, 137, 150];

/** Barra de acessibilidade: atalhos, tamanho do texto, alto contraste e animações. */
export default function A11yBar() {
  const [escala, setEscala] = useState(100);
  const [contraste, setContraste] = useState(false);
  const [semMovimento, setSemMovimento] = useState(false);

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem("a11y") || "{}");
      if (s.escala) setEscala(s.escala);
      if (s.contraste) setContraste(true);
      if (s.semMovimento) setSemMovimento(true);
    } catch {}
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    html.style.fontSize = `${escala}%`;
    html.dataset.contrast = contraste ? "high" : "normal";
    html.dataset.motion = semMovimento ? "off" : "on";
    try {
      localStorage.setItem("a11y", JSON.stringify({ escala, contraste, semMovimento }));
    } catch {}
  }, [escala, contraste, semMovimento]);

  const idx = ESCALAS.indexOf(escala);

  return (
    <div className="a11y-bar" role="region" aria-label="Acessibilidade">
      <nav className="skip" aria-label="Atalhos">
        <a href="#entrada">Ir para o simulador</a>
        <a href="#resultado">Ir para o resultado</a>
        <a href="#contato">Ir para o contato</a>
      </nav>
      <div className="a11y-controls">
        <div className="a11y-group" role="group" aria-label={`Tamanho do texto: ${escala}%`}>
          <button type="button" onClick={() => setEscala(ESCALAS[Math.max(0, idx - 1)])} disabled={idx <= 0} aria-label="Diminuir texto">
            A−
          </button>
          <span className="mono" aria-hidden="true">{escala}%</span>
          <button type="button" onClick={() => setEscala(ESCALAS[Math.min(ESCALAS.length - 1, idx + 1)])} disabled={idx >= ESCALAS.length - 1} aria-label="Aumentar texto">
            A+
          </button>
        </div>
        <button type="button" className="a11y-toggle" aria-pressed={contraste} onClick={() => setContraste((v) => !v)}>
          Alto contraste
        </button>
        <button type="button" className="a11y-toggle" aria-pressed={semMovimento} onClick={() => setSemMovimento((v) => !v)}>
          Sem animações
        </button>
      </div>
    </div>
  );
}
