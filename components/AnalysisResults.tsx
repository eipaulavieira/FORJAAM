"use client"

import { FullAnalysis } from "@/types"

interface Props {
  result: FullAnalysis
  activeTab: "produto" | "analise"
}

function fmt(n: number) {
  return n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function fmtPct(n: number) {
  return n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "%"
}

const VIABILITY_CONFIG = {
  MUITO_BOA: {
    label: "MUITO BOA",
    color: "bg-emerald-100 text-emerald-800 border-emerald-200",
    dot: "bg-emerald-500",
    emoji: "🚀",
  },
  BOA: {
    label: "BOA",
    color: "bg-green-100 text-green-800 border-green-200",
    dot: "bg-green-500",
    emoji: "✅",
  },
  OK: {
    label: "OK",
    color: "bg-amber-100 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
    emoji: "⚠️",
  },
  FRACA: {
    label: "FRACA",
    color: "bg-red-100 text-red-800 border-red-200",
    dot: "bg-red-500",
    emoji: "❌",
  },
}

export default function AnalysisResults({ result, activeTab }: Props) {
  const { produto, custos, vendas, roi } = result
  const viab = VIABILITY_CONFIG[roi.viabilidade]

  // ── Tab: Dados do Produto ─────────────────────────────────────────────
  if (activeTab === "produto") {
    return (
      <div className="p-6">
        <div className="flex flex-col sm:flex-row gap-6">
          {/* Imagem */}
          {produto.imageUrl && (
            <div className="flex-shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={produto.imageUrl}
                alt={produto.nome}
                className="w-32 h-32 object-contain rounded-xl border border-gray-100 bg-gray-50 p-2"
              />
            </div>
          )}

          {/* Info principal */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start gap-2 mb-2 flex-wrap">
              <span className="text-xs font-medium px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                {produto.categoria}
              </span>
              {produto.asin && (
                <span className="text-xs font-mono text-gray-400 px-2 py-0.5 bg-gray-50 rounded-full border border-gray-200">
                  ASIN: {produto.asin}
                </span>
              )}
            </div>
            <h2 className="font-semibold text-gray-900 text-base leading-snug mb-3 line-clamp-3">
              {produto.nome}
            </h2>

            {/* Rating e reviews */}
            <div className="flex items-center gap-4 mb-4">
              {produto.rating > 0 && (
                <div className="flex items-center gap-1">
                  <span className="text-amber-400 text-sm">★</span>
                  <span className="font-semibold text-sm">{produto.rating.toFixed(1)}</span>
                </div>
              )}
              {produto.reviews > 0 && (
                <span className="text-sm text-gray-500">
                  {produto.reviews.toLocaleString("pt-BR")} avaliações
                </span>
              )}
            </div>

            {/* Preço */}
            <div className="text-2xl font-bold text-black">
              R$ {fmt(produto.preco)}
            </div>
          </div>
        </div>

        {/* Grid de especificações */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-gray-50 rounded-xl p-3 text-center">
            <p className="text-xs text-gray-400 mb-1">Peso</p>
            <p className="font-semibold text-sm text-gray-900">
              {produto.pesoGramas > 0
                ? produto.pesoGramas >= 1000
                  ? `${(produto.pesoGramas / 1000).toFixed(2)} kg`
                  : `${produto.pesoGramas} g`
                : "N/D"}
            </p>
          </div>
          <div className="bg-gray-50 rounded-xl p-3 text-center">
            <p className="text-xs text-gray-400 mb-1">Dimensões</p>
            <p className="font-semibold text-sm text-gray-900">
              {produto.dimensoes || "N/D"}
            </p>
          </div>
          <div className="bg-gray-50 rounded-xl p-3 text-center">
            <p className="text-xs text-gray-400 mb-1">Avaliações</p>
            <p className="font-semibold text-sm text-gray-900">
              {produto.reviews > 0 ? produto.reviews.toLocaleString("pt-BR") : "N/D"}
            </p>
          </div>
          <div className="bg-gray-50 rounded-xl p-3 text-center">
            <p className="text-xs text-gray-400 mb-1">Rating</p>
            <p className="font-semibold text-sm text-gray-900">
              {produto.rating > 0 ? `${produto.rating.toFixed(1)} / 5.0` : "N/D"}
            </p>
          </div>
        </div>

        {/* Aviso se dados incompletos */}
        {(produto.pesoGramas === 0 || produto.preco === 0) && (
          <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-700">
            ⚠️ Alguns dados não puderam ser extraídos automaticamente (peso, dimensões, etc.). Os cálculos usam valores médios estimados.
          </div>
        )}

        <div className="mt-4 pt-4 border-t border-gray-100">
          <a
            href={produto.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-black transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
            Ver produto na Amazon
          </a>
        </div>
      </div>
    )
  }

  // ── Tab: Análise Financeira ───────────────────────────────────────────
  return (
    <div className="p-6">
      {/* Badge de viabilidade */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Viabilidade do Produto</p>
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border font-bold text-sm ${viab.color}`}>
            <span className={`w-2 h-2 rounded-full ${viab.dot}`} />
            {viab.emoji} {viab.label}
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-400">Preço de venda</p>
          <p className="font-bold text-lg text-black">R$ {fmt(custos.precoVenda)}</p>
        </div>
      </div>

      {/* KPIs principais */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <KPICard
          label="Lucro / Unidade"
          value={`R$ ${fmt(custos.lucroUnidade)}`}
          color={custos.lucroUnidade > 0 ? "text-emerald-600" : "text-red-500"}
          bg={custos.lucroUnidade > 0 ? "bg-emerald-50" : "bg-red-50"}
        />
        <KPICard
          label="Margem"
          value={fmtPct(custos.margemPercentual)}
          color={custos.margemPercentual >= 15 ? "text-emerald-600" : custos.margemPercentual >= 8 ? "text-amber-600" : "text-red-500"}
          bg={custos.margemPercentual >= 15 ? "bg-emerald-50" : custos.margemPercentual >= 8 ? "bg-amber-50" : "bg-red-50"}
        />
        <KPICard
          label="Vendas / mês"
          value={vendas.vendasMesRealista.toLocaleString("pt-BR")}
          color="text-blue-600"
          bg="bg-blue-50"
        />
        <KPICard
          label="ROI"
          value={fmtPct(roi.roiPercentual)}
          color={roi.roiPercentual >= 30 ? "text-emerald-600" : roi.roiPercentual >= 15 ? "text-amber-600" : "text-red-500"}
          bg={roi.roiPercentual >= 30 ? "bg-emerald-50" : roi.roiPercentual >= 15 ? "bg-amber-50" : "bg-red-50"}
        />
      </div>

      {/* Breakdown de custos */}
      <Section title="💰 Breakdown de Custos (por unidade)">
        <table className="w-full text-sm">
          <tbody>
            <Row label="Preço de venda" value={`R$ ${fmt(custos.precoVenda)}`} bold />
            <Row label={`Taxa de Referência (${fmtPct(custos.taxaReferencia.percentual)})`} value={`− R$ ${fmt(custos.taxaReferencia.valor)}`} red />
            <Row label="Taxa FBA (fulfillment)" value={`− R$ ${fmt(custos.taxaFBA)}`} red />
            <Row label={`Impostos (${fmtPct(custos.impostos.percentual)})`} value={`− R$ ${fmt(custos.impostos.valor)}`} red />
            <Row label="Custo unitário (seu custo)" value={`− R$ ${fmt(custos.custoUnitario)}`} red />
            <tr className="border-t-2 border-black">
              <td className="py-2.5 font-bold">Lucro por unidade</td>
              <td className={`py-2.5 font-bold text-right ${custos.lucroUnidade >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                R$ {fmt(custos.lucroUnidade)}
              </td>
            </tr>
          </tbody>
        </table>
      </Section>

      {/* Estimativa de vendas */}
      <Section title="📈 Estimativa de Vendas Mensais">
        <div className="grid grid-cols-3 gap-3 mb-4">
          <ScenarioCard label="Pessimista" value={vendas.vendasMesPessimista} color="text-red-500" />
          <ScenarioCard label="Realista" value={vendas.vendasMesRealista} color="text-blue-600" highlight />
          <ScenarioCard label="Otimista" value={vendas.vendasMesOtimista} color="text-emerald-600" />
        </div>
        <table className="w-full text-sm">
          <tbody>
            <Row label="Faturamento bruto/mês" value={`R$ ${fmt(vendas.faturamentoBrutoMes)}`} />
            <Row label="Custos totais/mês" value={`R$ ${fmt(vendas.custoTotalMes)}`} red />
            <Row label="Lucro líquido/mês" value={`R$ ${fmt(vendas.lucroLiquidoMes)}`} bold />
            <Row label="Faturamento anual" value={`R$ ${fmt(vendas.faturamentoAnual)}`} />
            <Row label="Lucro anual" value={`R$ ${fmt(vendas.lucroAnual)}`} bold />
          </tbody>
        </table>
        <p className="text-xs text-gray-400 mt-3">
          * Estimativa baseada em {produto.reviews.toLocaleString("pt-BR")} avaliações usando fórmula Keepa.
          Taxa de conversão de review: {fmtPct(vendas.taxaConversao)}.
        </p>
      </Section>

      {/* Análise ROI */}
      <Section title="🎯 Análise de ROI e Payback">
        <table className="w-full text-sm">
          <tbody>
            <Row label="Investimento inicial" value={`R$ ${fmt(roi.investimentoInicial)}`} bold />
            <Row label="Quantidade do lote" value={`${roi.quantidadeLote.toLocaleString("pt-BR")} unidades`} />
            <Row label="Tempo para esgotar estoque" value={roi.tempoEsgotarMeses > 0 ? `${roi.tempoEsgotarMeses.toFixed(1)} meses` : "N/D"} />
            <Row label="Lucro acumulado no lote" value={`R$ ${fmt(roi.lucroAcumulado)}`} />
            <Row label="ROI" value={fmtPct(roi.roiPercentual)} bold />
            <Row label="Payback" value={roi.paybackMeses > 0 ? `${roi.paybackMeses.toFixed(1)} meses` : "N/D"} bold />
          </tbody>
        </table>
      </Section>
    </div>
  )
}

// ── Componentes auxiliares ────────────────────────────────────────────────

function KPICard({ label, value, color, bg }: { label: string; value: string; color: string; bg: string }) {
  return (
    <div className={`rounded-xl p-4 ${bg}`}>
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`font-bold text-lg ${color}`}>{value}</p>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h3 className="font-semibold text-sm text-gray-900 mb-3">{title}</h3>
      <div className="bg-gray-50 rounded-xl p-4">{children}</div>
    </div>
  )
}

function Row({
  label,
  value,
  bold,
  red,
}: {
  label: string
  value: string
  bold?: boolean
  red?: boolean
}) {
  return (
    <tr className="border-b border-gray-200 last:border-0">
      <td className={`py-2 ${bold ? "font-semibold" : "text-gray-600"}`}>{label}</td>
      <td className={`py-2 text-right ${bold ? "font-semibold" : ""} ${red ? "text-red-600" : ""}`}>
        {value}
      </td>
    </tr>
  )
}

function ScenarioCard({
  label,
  value,
  color,
  highlight,
}: {
  label: string
  value: number
  color: string
  highlight?: boolean
}) {
  return (
    <div className={`text-center py-3 rounded-xl ${highlight ? "bg-white border-2 border-blue-200 shadow-sm" : "bg-gray-100"}`}>
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`font-bold text-xl ${color}`}>{value.toLocaleString("pt-BR")}</p>
      <p className="text-xs text-gray-400">un/mês</p>
    </div>
  )
}
