"use client"

import { FullAnalysis } from "@/types"

const VIABILITY = {
  MUITO_BOA: { label: "MUITO BOA", emoji: "🚀", color: "bg-emerald-100 text-emerald-800 border-emerald-200", desc: "Excelente oportunidade de negócio" },
  BOA:       { label: "BOA",       emoji: "✅", color: "bg-green-100 text-green-800 border-green-200",   desc: "Produto viável e lucrativo" },
  OK:        { label: "OK",        emoji: "⚠️", color: "bg-amber-100 text-amber-800 border-amber-200",   desc: "Margem apertada — analise bem os custos" },
  FRACA:     { label: "FRACA",     emoji: "❌", color: "bg-red-100 text-red-800 border-red-200",         desc: "Produto pouco ou nada lucrativo" },
}

function brl(n: number) {
  return n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
function pct(n: number) {
  return n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "%"
}
function num(n: number) {
  return n.toLocaleString("pt-BR", { maximumFractionDigits: 0 })
}

export default function AnalysisResults({ result }: { result: FullAnalysis }) {
  const { produto, custos, vendas, roi } = result
  const viab = VIABILITY[roi.viabilidade]
  const custosTotais = custos.custoUnitario + custos.taxaReferencia.valor + custos.taxaFBA + custos.impostos.valor

  return (
    <div className="space-y-4 mt-2">

      {/* ── 1. Produto ──────────────────────────────────────────────────── */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Produto</p>

        <div className="flex gap-5">
          {produto.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={produto.imageUrl}
              alt={produto.nome}
              className="w-24 h-24 flex-shrink-0 object-contain rounded-xl border border-gray-100 bg-gray-50 p-1.5"
            />
          )}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap gap-1.5 mb-2">
              <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full">{produto.categoria}</span>
              {produto.asin && (
                <span className="text-xs font-mono px-2 py-0.5 bg-gray-50 text-gray-400 rounded-full border border-gray-200">
                  {produto.asin}
                </span>
              )}
            </div>
            <p className="font-semibold text-gray-900 text-sm leading-snug line-clamp-2 mb-2">{produto.nome}</p>
            {produto.rating > 0 && (
              <div className="flex items-center gap-1 mb-2">
                <span className="text-amber-400 text-sm">{"★".repeat(Math.round(produto.rating))}{"☆".repeat(5 - Math.round(produto.rating))}</span>
                <span className="text-sm font-medium">{produto.rating.toFixed(1)}</span>
                {produto.reviews > 0 && <span className="text-xs text-gray-400">({num(produto.reviews)})</span>}
              </div>
            )}
            <a
              href={produto.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-gray-400 hover:text-black transition-colors underline underline-offset-2"
            >
              Ver na Amazon ↗
            </a>
          </div>
        </div>

        {/* Grid de métricas do produto */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Metric label="Preço de venda" value={`R$ ${brl(produto.preco)}`} big />
          <Metric label="Avaliações" value={produto.reviews > 0 ? num(produto.reviews) : "—"} />
          <Metric label="Rating" value={produto.rating > 0 ? `${produto.rating.toFixed(1)} ⭐` : "—"} />
          <Metric
            label="Peso"
            value={produto.pesoGramas > 0
              ? produto.pesoGramas >= 1000 ? `${(produto.pesoGramas / 1000).toFixed(2)} kg` : `${produto.pesoGramas} g`
              : "—"}
          />
        </div>

        {(produto.vendasMesReal || produto.bsr) && (
          <div className="mt-3 grid grid-cols-2 gap-3">
            {produto.vendasMesReal && (
              <Metric
                label="Compras / mês"
                value={`~${num(produto.vendasMesReal)}`}
                sub="✅ Dado real da Amazon"
                highlight
              />
            )}
            {produto.bsr && (
              <Metric
                label="Ranking Amazon"
                value={`#${num(produto.bsr)}`}
                sub={produto.bsrCategoria?.slice(0, 28)}
              />
            )}
          </div>
        )}
      </div>

      {/* ── 2. Viabilidade + KPIs ────────────────────────────────────────── */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Resultado da Análise</p>

        {/* Badge viabilidade */}
        <div className={`rounded-xl border p-4 mb-5 flex items-center gap-3 ${viab.color}`}>
          <span className="text-2xl">{viab.emoji}</span>
          <div>
            <p className="font-bold text-base">{viab.label}</p>
            <p className="text-sm opacity-70">{viab.desc}</p>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KPI
            label="Lucro / Unidade"
            value={`R$ ${brl(custos.lucroUnidade)}`}
            positive={custos.lucroUnidade > 0}
          />
          <KPI
            label="Margem %"
            value={pct(custos.margemPercentual)}
            positive={custos.margemPercentual >= 15}
            warn={custos.margemPercentual >= 8 && custos.margemPercentual < 15}
          />
          <KPI
            label="Vendas / mês"
            value={num(vendas.vendasMesRealista)}
            sub={vendas.fonteVendas === "real" ? "✅ dado real" : "📊 estimado"}
            neutral
          />
          <KPI
            label="ROI %"
            value={pct(roi.roiPercentual)}
            positive={roi.roiPercentual >= 30}
            warn={roi.roiPercentual >= 15 && roi.roiPercentual < 30}
          />
        </div>
      </div>

      {/* ── 3. Custos por unidade ─────────────────────────────────────────── */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">💰 Custos por Unidade</p>

        <table className="w-full text-sm">
          <tbody className="divide-y divide-gray-100">
            <tr>
              <td className="py-2.5 font-semibold text-gray-900">Preço de venda</td>
              <td className="py-2.5 text-right font-semibold">R$ {brl(custos.precoVenda)}</td>
            </tr>
            <tr>
              <td className="py-2.5 text-gray-500">− Custo do produto <span className="text-xs text-gray-400">(seu custo)</span></td>
              <td className="py-2.5 text-right text-red-600">R$ {brl(custos.custoUnitario)}</td>
            </tr>
            <tr>
              <td className="py-2.5 text-gray-500">− Taxa da Amazon <span className="text-xs text-gray-400">({pct(custos.taxaReferencia.percentual)} comissão)</span></td>
              <td className="py-2.5 text-right text-red-600">R$ {brl(custos.taxaReferencia.valor)}</td>
            </tr>
            <tr>
              <td className="py-2.5 text-gray-500">− Taxa FBA <span className="text-xs text-gray-400">(fulfillment por peso)</span></td>
              <td className="py-2.5 text-right text-red-600">R$ {brl(custos.taxaFBA)}</td>
            </tr>
            <tr>
              <td className="py-2.5 text-gray-500">− Impostos <span className="text-xs text-gray-400">({pct(custos.impostos.percentual)} — ICMS + PIS/COFINS)</span></td>
              <td className="py-2.5 text-right text-red-600">R$ {brl(custos.impostos.valor)}</td>
            </tr>
            <tr className="border-t-2 border-gray-900">
              <td className="py-3 font-bold text-gray-900">= Lucro por unidade</td>
              <td className={`py-3 text-right font-bold text-lg ${custos.lucroUnidade >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                R$ {brl(custos.lucroUnidade)}
              </td>
            </tr>
          </tbody>
        </table>

        <div className="mt-3 flex justify-between text-xs text-gray-400 border-t border-gray-100 pt-3">
          <span>Custos totais: R$ {brl(custosTotais)}</span>
          <span>Margem: {pct(custos.margemPercentual)}</span>
        </div>
      </div>

      {/* ── 4. Faturamento estimado ───────────────────────────────────────── */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">📈 Faturamento Estimado</p>
        {vendas.fonteVendas === "real"
          ? <p className="text-xs text-emerald-600 mb-4">✅ Baseado em dados reais de compras da Amazon</p>
          : <p className="text-xs text-blue-600 mb-4">📊 Estimado via fórmula Keepa ({num(produto.reviews)} avaliações)</p>
        }

        {/* Cenários */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          <div className="text-center bg-red-50 rounded-xl py-4">
            <p className="text-xs text-gray-400 mb-1">Pessimista</p>
            <p className="font-bold text-xl text-red-500">{num(vendas.vendasMesPessimista)}</p>
            <p className="text-xs text-gray-400">un / mês</p>
          </div>
          <div className="text-center bg-blue-50 rounded-xl py-4 ring-2 ring-blue-200">
            <p className="text-xs text-gray-400 mb-1">Realista</p>
            <p className="font-bold text-2xl text-blue-700">{num(vendas.vendasMesRealista)}</p>
            <p className="text-xs text-gray-400">un / mês</p>
          </div>
          <div className="text-center bg-emerald-50 rounded-xl py-4">
            <p className="text-xs text-gray-400 mb-1">Otimista</p>
            <p className="font-bold text-xl text-emerald-600">{num(vendas.vendasMesOtimista)}</p>
            <p className="text-xs text-gray-400">un / mês</p>
          </div>
        </div>

        <table className="w-full text-sm">
          <tbody className="divide-y divide-gray-100">
            <tr>
              <td className="py-2.5 text-gray-500">Faturamento bruto / mês</td>
              <td className="py-2.5 text-right font-medium">R$ {brl(vendas.faturamentoBrutoMes)}</td>
            </tr>
            <tr>
              <td className="py-2.5 text-gray-500">− Custos totais / mês</td>
              <td className="py-2.5 text-right text-red-600">R$ {brl(vendas.custoTotalMes)}</td>
            </tr>
            <tr>
              <td className="py-2.5 font-semibold text-gray-900">= Lucro líquido / mês</td>
              <td className={`py-2.5 text-right font-semibold ${vendas.lucroLiquidoMes >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                R$ {brl(vendas.lucroLiquidoMes)}
              </td>
            </tr>
            <tr>
              <td className="py-2.5 text-gray-500">Faturamento anual</td>
              <td className="py-2.5 text-right font-medium">R$ {brl(vendas.faturamentoAnual)}</td>
            </tr>
            <tr>
              <td className="py-2.5 font-semibold text-gray-900">Lucro anual</td>
              <td className={`py-2.5 text-right font-semibold ${vendas.lucroAnual >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                R$ {brl(vendas.lucroAnual)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* ── 5. ROI e Payback ─────────────────────────────────────────────── */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">🎯 ROI e Payback</p>

        <div className="grid grid-cols-3 gap-3 mb-5">
          <div className="text-center bg-gray-50 rounded-xl py-4">
            <p className="text-xs text-gray-400 mb-1">Capital do lote</p>
            <p className="font-bold text-base text-gray-900">R$ {brl(roi.investimentoInicial)}</p>
            <p className="text-xs text-gray-400">{num(roi.quantidadeLote)} unidades</p>
          </div>
          <div className={`text-center rounded-xl py-4 ${roi.roiPercentual >= 30 ? "bg-emerald-50" : roi.roiPercentual >= 15 ? "bg-amber-50" : "bg-red-50"}`}>
            <p className="text-xs text-gray-400 mb-1">ROI</p>
            <p className={`font-bold text-2xl ${roi.roiPercentual >= 30 ? "text-emerald-600" : roi.roiPercentual >= 15 ? "text-amber-600" : "text-red-500"}`}>
              {pct(roi.roiPercentual)}
            </p>
          </div>
          <div className="text-center bg-gray-50 rounded-xl py-4">
            <p className="text-xs text-gray-400 mb-1">Payback</p>
            <p className="font-bold text-base text-gray-900">
              {roi.paybackMeses > 0 ? `${roi.paybackMeses.toFixed(1)} meses` : "—"}
            </p>
          </div>
        </div>

        <table className="w-full text-sm">
          <tbody className="divide-y divide-gray-100">
            <tr>
              <td className="py-2.5 text-gray-500">Lucro acumulado no lote</td>
              <td className={`py-2.5 text-right font-semibold ${roi.lucroAcumulado >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                R$ {brl(roi.lucroAcumulado)}
              </td>
            </tr>
            <tr>
              <td className="py-2.5 text-gray-500">Tempo para esgotar estoque</td>
              <td className="py-2.5 text-right">{roi.tempoEsgotarMeses > 0 ? `${roi.tempoEsgotarMeses.toFixed(1)} meses` : "—"}</td>
            </tr>
          </tbody>
        </table>
      </div>

    </div>
  )
}

// ── Sub-componentes ───────────────────────────────────────────────────────────

function Metric({ label, value, sub, big, highlight }: {
  label: string; value: string; sub?: string; big?: boolean; highlight?: boolean
}) {
  return (
    <div className={`rounded-xl p-3 text-center border ${highlight ? "bg-[#FF6B9D]/5 border-[#FF6B9D]/20" : "bg-gray-50 border-gray-100"}`}>
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className={`font-bold text-gray-900 ${big ? "text-lg" : "text-sm"}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  )
}

function KPI({ label, value, sub, positive, warn, neutral }: {
  label: string; value: string; sub?: string
  positive?: boolean; warn?: boolean; neutral?: boolean
}) {
  const color = neutral
    ? "text-blue-600"
    : positive
    ? "text-emerald-600"
    : warn
    ? "text-amber-600"
    : "text-red-500"

  const bg = neutral
    ? "bg-blue-50 border-blue-100"
    : positive
    ? "bg-emerald-50 border-emerald-100"
    : warn
    ? "bg-amber-50 border-amber-100"
    : "bg-red-50 border-red-100"

  return (
    <div className={`rounded-xl p-4 border ${bg}`}>
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`font-bold text-xl ${color}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  )
}
