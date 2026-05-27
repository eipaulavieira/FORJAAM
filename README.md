# FORJAAM — Análise FBA Amazon

> Analise a viabilidade de qualquer produto FBA da Amazon em segundos.

## O que é?

FORJAAM extrai dados públicos de produtos da Amazon (preço, avaliações, peso, categoria) e calcula automaticamente:

- 💰 **Lucro por unidade** — após taxas FBA, comissão e impostos
- 📊 **Margem de lucro** em %
- 📈 **Vendas estimadas/mês** — usando fórmula baseada no mercado Keepa
- 🎯 **ROI e Payback** — baseado no seu investimento inicial
- ✅ **Viabilidade** — MUITO BOA / BOA / OK / FRACA

## Stack

- **Next.js 15** (App Router) + TypeScript
- **Tailwind CSS 4**
- **Cheerio** — parsing de HTML server-side

## Setup local

```bash
# 1. Clone o repositório
git clone https://github.com/SEU_USUARIO/FORJAAM.git
cd FORJAAM

# 2. Instale as dependências
npm install

# 3. Rode o servidor de desenvolvimento
npm run dev
```

Acesse **http://localhost:3000** 🎉

## Como usar

1. Abra qualquer produto na Amazon (amazon.com.br ou amazon.com)
2. Copie a URL do produto
3. Cole no campo "Link do produto Amazon"
4. Informe o **seu custo unitário** (o que você paga pelo produto)
5. Opcionalmente: investimento inicial e tamanho do lote
6. Clique em **"Analisar Produto"**
7. Veja os resultados nas abas **Dados do Produto** e **Análise Financeira**

## Cálculos

| Item | Fonte |
|------|-------|
| Taxa de Referência | 12-17% por categoria (padrão Amazon Brasil) |
| Taxa FBA | Baseada no peso (R$ 14 - R$ 50+) |
| Impostos | 20% fixo (ICMS + PIS/COFINS) |
| Estimativa de vendas | Fórmula Keepa: reviews ÷ velocidade ÷ taxa de review |

## Deploy na Vercel

Conecte o repositório GitHub diretamente no [dashboard da Vercel](https://vercel.com).

## Roadmap

- [x] MVP: análise via URL
- [ ] Extensão Chrome
- [ ] Autenticação (Google/Email)
- [ ] Histórico de análises
- [ ] Planos PRO com Stripe

## Aviso Legal

FORJAAM usa apenas **dados públicos visíveis** na página da Amazon, da mesma forma que qualquer usuário os veria. Não viola os Termos de Uso da Amazon.
