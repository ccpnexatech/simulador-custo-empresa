# Simulador: quanto custa abrir e manter sua empresa

Simulador white-label para escritórios contábeis. O visitante responde 3 perguntas (faturamento, atividade e número de sócios) e o painel calcula ao vivo o custo de abertura, o custo mensal e o total do 1º ano. Cada valor abre a própria memória de cálculo, as premissas podem ser ajustadas e o resultado mostra como ficaria a empresa da pessoa. Depois ela pode pedir a análise de um contador, e o pedido vira um lead com a origem medida.

**Demo:** https://simulador-custo-empresa.vercel.app

## Contexto

Escritório contábil vende serviço recorrente. Um cliente novo de serviços no Simples paga, em média, de R$ 486 a R$ 698 por mês de honorário ([Contabilizei](https://www.contabilizei.com.br/contabilidade-online/servicos-de-contabilidade-precos/)). Em Fortaleza, boa parte desses escritórios atrai visitas pelo Instagram e pelo Google Maps, mas manda tudo para um link de WhatsApp sem medição. Assim, não dá para saber quantos contatos vieram de cada canal, nem quantos desistiram antes de falar.

## Problema

Quem pensa em abrir empresa chega com uma pergunta: "quanto vou gastar?". O site do escritório costuma responder com "fale conosco", e o visitante vai embora para um concorrente que mostra um número. Os problemas são três:

1. Não há resposta imediata para a principal dúvida de quem chega.
2. O contato não é medido, então o escritório não sabe se o Instagram ou o Google traz cliente.
3. O lead que chega não tem contexto, e o contador gasta a 1ª conversa coletando dados.

## Decisões

| Decisão | Alternativa descartada | Por quê |
|---|---|---|
| **3 campos só** (faturamento, atividade, sócios) | Formulário completo com CNAE, folha e município | Cada campo a mais derruba a conclusão. Esses 3 já definem o regime, o anexo e o pró-labore. O resto o contador pergunta depois, com o lead já quente. |
| **Resultado antes do formulário** | Exigir contato para mostrar o valor | Tráfego frio de Instagram não troca o telefone por uma promessa. Mostrar o número primeiro gera confiança, e o formulário pede o próximo passo ("o valor exato para o seu caso"). Isso troca volume por qualidade: para um ticket recorrente, lead qualificado vale mais. |
| **Fator R calculado** para serviços profissionais | Colocar tudo no Anexo V | O simulador mostra quanto a pessoa economiza com pró-labore de 28%. É o argumento de venda do contador: o planejamento paga o honorário. |
| **Faixas (mín. a máx.)** em honorário, alvará e abertura | Um valor único | Esses valores variam por escritório e risco da atividade. Um número exato seria falso e criaria atrito na 1ª conversa. |
| **Parâmetros num único arquivo** (`lib/params.ts`) | Valores espalhados no código | Salário mínimo, teto do INSS e taxas mudam todo ano. O escritório revisa um arquivo, e os testes garantem a fórmula. |
| **Sem banco de dados**: o lead vai para um webhook (`LEAD_WEBHOOK_URL`) | Banco próprio com painel | O escritório já tem onde guardar contato (planilha, CRM). Um banco seria mais um sistema para manter e mais dado pessoal para proteger (LGPD). Sem webhook, o lead fica nos logs da Vercel com o telefone mascarado. |
| **White-label por variável de ambiente** | Multi-tenant | O mesmo código atende vários escritórios ou uma agência, com um deploy por cliente. Multi-tenant só se paga com dezenas de clientes. |
| **Memória de cálculo aberta** ("Ver cálculo" em cada linha) | Mostrar só o total | Contador não confia em número sem conta. A memória mostra a fórmula com os números da pessoa (ex.: alíquota efetiva = (RBT12 × nominal − dedução) ÷ RBT12), e o próprio escritório consegue conferir. |
| **Premissas editáveis** (pró-labore, Junta, certificado, alvará, honorários) | Valores fixos no código | Cada escritório cobra diferente. O contador ajusta ao vivo na frente do cliente, e o selo "Personalizado" deixa claro que não é o padrão. |
| **"Como seria a sua empresa"** | Tabela de custos | A pessoa vê, de cada R$ 100 faturados, quanto vai para imposto, INSS, contabilidade e quanto sobra. É a pergunta real por trás de "quanto custa". |
| **Cálculo ao vivo e link compartilhável** | Botão "calcular" | Sem passo extra. A URL guarda faturamento, atividade e sócios, então o cliente manda a simulação para o sócio ou para o contador. |
| **Eventos no GA4 e na Vercel** com os nomes recomendados do GA4 | Só pageview | O funil fica medido de ponta a ponta, e a origem (UTM) viaja junto com o lead. |

### Funil medido

| Evento | Quando dispara |
|---|---|
| `simulator_start` | 1º foco no formulário |
| `simulation_complete` | Cálculo feito (com atividade, faixa de faturamento, regime e anexo, sem valor exato) |
| `lead_form_view` | O formulário de contato aparece na tela |
| `generate_lead` | Lead enviado com sucesso (evento recomendado do GA4) |
| `whatsapp_click` | Clique no WhatsApp, antes ou depois do lead |
| `calculation_view` | Abriu a memória de cálculo de uma linha |
| `assumptions_change` | Alterou uma premissa (qual campo, sem valor) |
| `share` / `print` | Copiou o link ou imprimiu/salvou em PDF |

A taxa que importa para o escritório é `generate_lead / simulation_complete`, separada por `utm_source`.

### Segurança e LGPD

- O consentimento é explícito e obrigatório, e o servidor valida tudo de novo.
- Um campo honeypot barra bots sem captcha.
- Os eventos não levam nome, telefone ou e-mail. O faturamento vai só em faixa.
- O lead tem limite de tamanho por campo, e o webhook tem timeout de 8 s.

### Acessibilidade

- Barra de acessibilidade com atalhos para entrada, resultado e contato, tamanho do texto (100% a 150%), alto contraste e "sem animações". As escolhas ficam salvas no navegador.
- Texto principal com contraste AAA (7:1 ou mais) sobre o fundo claro. O tema é sempre claro.
- Navegação completa por teclado, com foco visível em todos os controles. Os painéis "Ver cálculo" usam `aria-expanded` e ficam `inert` quando fechados.
- Os números animados têm o valor final para leitor de tela, e cada mudança de resultado é anunciada numa região `aria-live`.
- O gráfico do 1º ano tem descrição textual e uma tabela equivalente ("Ver em tabela").
- `prefers-reduced-motion` é respeitado. A impressão sai limpa, com todas as memórias de cálculo abertas.

### O que quebra em escala

- **Spam no `/api/lead`:** o honeypot segura bot simples. Com tráfego pago grande, o próximo passo é rate limit por IP (Vercel Firewall) ou Turnstile.
- **Webhook lento ou fora do ar:** hoje o usuário recebe erro e o botão de WhatsApp como saída. Em volume, a saída é uma fila com nova tentativa.
- **Mudança de lei:** os parâmetros têm ano. Uma mudança no Simples exige revisar `lib/simples.ts`, e os testes apontam o que quebrou.

## Resultado

- O cálculo segue as tabelas do Simples Nacional (LC 123/2006), as regras do MEI e os valores de 2026: salário mínimo de R$ 1.621, teto do INSS de R$ 8.475,55 e DAS do MEI de R$ 81,05 mais ICMS ou ISS.
- 13 testes automatizados cobrem a alíquota efetiva, o MEI, o Fator R, os limites, as premissas editáveis e a memória de cálculo.
- Build estático, com a página pronta no CDN e só a rota do lead rodando no servidor.
- **Métrica de conversão:** ainda não há tráfego real. A meta para o 1º cliente é medir `generate_lead / simulation_complete` por canal nos primeiros 30 dias.

## Rodar localmente

```bash
npm install
cp .env.example .env.local   # ajuste marca, WhatsApp, GA4 e webhook
npm run dev                  # http://localhost:3000
npm test                     # testes do cálculo
```

### Personalizar para um escritório

| Variável | Para que serve |
|---|---|
| `NEXT_PUBLIC_BRAND_NAME` | Nome do escritório |
| `NEXT_PUBLIC_BRAND_CITY` | Cidade exibida |
| `NEXT_PUBLIC_BRAND_COLOR` | Cor principal |
| `NEXT_PUBLIC_WHATSAPP` | Número com DDI e DDD (ex.: 5585999999999). Ativa o botão com a simulação já escrita na mensagem |
| `NEXT_PUBLIC_GA_ID` | Google Analytics 4 |
| `LEAD_WEBHOOK_URL` | Destino do lead (Apps Script, Make, n8n, CRM) |

## Fontes dos valores

- Tabelas do Simples Nacional: Lei Complementar 123/2006, Anexos I, II, III e V
- Salário mínimo e DAS do MEI 2026: [O Povo](https://www.opovo.com.br/noticias/economia/2026/01/05/mei-vai-pagar-mais-em-2026-contribuicao-mensal-sobe-para-rs-8105.html)
- Taxas de abertura no Ceará 2026 (JUCEC, alvará, certificado, honorários): [Jornal Contábil](https://jornalcontabil.com.br/noticia/quanto-custa-abrir-uma-empresa-no-ceara-em-2026/)
- Teto do INSS 2026: [Contábeis](https://www.contabeis.com.br/noticias/74605/inss-reajusta-teto-de-beneficios-para-r-8-475-55-em-2026/)

> É uma simulação. Não substitui a análise de um contador.

---

Feito por [Caio César Ponte](https://caio-ponte.vercel.app/) · Front-End & Mobile Dev · React · Next.js · React Native · TypeScript
