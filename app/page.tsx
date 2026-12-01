import Simulator from "@/components/Simulator";
import A11yBar from "@/components/A11yBar";
import { BRAND } from "@/lib/brand";

export default function Page() {
  return (
    <>
      <A11yBar />
      <header className="topo">
        <div className="topo-inner">
          <span className="marca">{BRAND.nome}</span>
          <span className="cidade mono">{BRAND.cidade}</span>
        </div>
      </header>
      <main id="conteudo">
        <section className="hero">
          <p className="sobretitulo mono">Simulador 2026 · Simples Nacional e MEI</p>
          <h1>Quanto custa abrir e manter a sua empresa?</h1>
          <p className="lead-texto">
            Três respostas e você vê o custo de abertura, os impostos do mês, o pró-labore e o total do primeiro ano.
            Cada número vem com a conta aberta.
          </p>
        </section>
        <Simulator />
        <footer className="rodape">
          <p>
            Simulação estimada com as tabelas do Simples Nacional (LC 123/2006), salário mínimo de R$ 1.621, teto do INSS de
            R$ 8.475,55 e taxas de abertura praticadas em Fortaleza/CE em 2026. Não substitui a análise de um contador: ISS,
            ICMS-ST, licenças específicas e IR do pró-labore acima de R$ 5 mil podem mudar o valor final.
          </p>
        </footer>
      </main>
    </>
  );
}
