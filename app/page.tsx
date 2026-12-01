import Simulator from "@/components/Simulator";
import { BRAND } from "@/lib/brand";

export default function Page() {
  return (
    <main>
      <header className="hero">
        <p className="marca">{BRAND.nome} · {BRAND.cidade}</p>
        <h1>Quanto custa abrir e manter sua empresa?</h1>
        <p>
          Responda 3 perguntas e veja, em 30 segundos, quanto você vai gastar com abertura, impostos,
          pró-labore e contabilidade. Valores de 2026.
        </p>
      </header>

      <Simulator />

      <footer>
        <p>
          Simulação estimada com as tabelas do Simples Nacional (LC 123/2006), salário mínimo de R$ 1.621,
          teto do INSS de R$ 8.475,55 e taxas de abertura praticadas em Fortaleza/CE em 2026. Não substitui a
          análise de um contador: ISS, ICMS-ST, licenças específicas e IR do pró-labore acima de R$ 5 mil
          podem mudar o valor final.
        </p>
      </footer>
    </main>
  );
}
