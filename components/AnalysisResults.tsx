"use client"

import { FullAnalysis } from "@/types"

interface Props {
  result: FullAnalysis
  activeTab: "produto" | "analise"
}

function fmt(n: number) {
  return n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
function fmtK(n: number) {
  return n.toLocaleString("pt-BR", { maximumFractionDigits: 0 })
}
function fmtPct(n: number) {
  return n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "%"
}

const VIABILITY_CONFIG = {
  MUITO_BOA: { label: "MUITO BOA", color: "bg-emerald-100 text-emerald-800 border-emerald-200", dot: "bg-emerald-500", emoji: "🚀", desc: "Excelente oportunidade de negócio" },
  BOA:       { label: "BOA",       color: "bg-green-100 text-green-800 border-green-200",   dot: "bg-green-500",   emoji: "✅", desc: "Produto viável e lucrativo" },
  OK:        { label: "OK",        color: "bg-amber-100 text-amber-800 border-amber-200",   dot: "bg-amber-500",   emoji: "⚠️", desc: "Margem apertada — analise bem os custos" },
  FRACA:     { label: "FRACA",     color: "bg-red-100 text-red-800 border-red-200",         dot: "bg-red-500",     emoji: "❌", desc: "Produto pouco ou nada lucrativo" },
}

export default function AnalysisResults({ result, activeTab }: Props) {
  const { produto, custos, vendas, roi } = result
  const viab = VIABILITY_CONFIG[roi.viabilidade]

  // ── Tab: Dados do Produto ──────────────────────────────────────────────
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
                className="w-36 h-36 object-contain rounded-xl border border-gray-100 bg-gray-50 p-2"
              />
            </div>
          )}

          {/* Info principal */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="text-xs font-medium px-2.5 py-1 bg-gray-100 text-gray-600 rounded-full">
                {produto.categoria}
              </span>
              {produto.asin && (
                <span className="text-xs font-mono text-gray-400 px-2 py-1 bg-gray-50 rounded-full border border-gray-200">
                  ASIN: {produto.asin}
                </span>
              )}
            </div>

            <h2 className="font-semibold text-gray-900 text-base leading-snug mb-3 line-clamp-3">
              {produto.nome}
            </h2>

            {/* Rating */}
            {produto.rating > 0 && (
              <div className="flex items-center gap-1.5 mb-2">
                {"★★★★★".split("").map((s, i) => (
                  <span key={i} className={i < Math.round(produto.rating) ? "text-amber-400" : "text-gray-200"}>
                    ★
                  </span>
                ))}
                <span className="font-semibold text-sm ml-1">{produto.rating.toFixed(1)}</span>
                {produto.reviews > 0 && (
                  <span className="text-sm text-gray-400">({fmtK(produto.reviews)} avaliações)</span>
                )}
              </div>
            )}

            <div className="text-3xl font-bold text-black mt-2">
              R$ {fmt(produto.preco)}
            </div>
          </div>
        </div>

        {/* Métricas do produto */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <MetricCard label="Preço (R$)" value={`R$ ${fmt(produto.preco)}`} icon="💰" />
          <MetricCard label="Avaliações" value={produto.reviews > 0 ? fmtK(produto.reviews) : "N/D"} icon="⭐" />
          <MetricCard label="Rating" value={produto.rating > 0 ? `${produto.rating.toFixed(1)} / 5` : "N/D"} icon="🌟" />
          <MetricCard
            label="Peso"
            value={produto.pesoGramas > 0
              ? produto.pesoGramas >= 1000
                ? `${(produto.pesoGramas / 1000).toFixed(2)} kg`
                : `${produto.pesoGramas} g`
              : "N/D"}
            icon="⚖️"
          />
        </div>

        {/* Dados extras */}
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-3">
          {produto.vendasMesReal && (
            <MetricCard
              label="Compras / mês"
              value={`~${fmtK(produto.vendasMesReal)}`}
              icon="🛒"
              highlight
              sublabel="Dado real da Amazon"
            />
          )}
          {produto.bsr && (
            <MetricCard
              label="BSR (Ranking)"
              value={`#${fmtK(produto.bsr)}`}
              icon="📊"
              sublabel={produto.bsrCategoria?.slice(0, 30)}
            />
          )}
          {produto.dimensoes && (
            <MetricCard label="Dimensões (cm)" value={produto.dimensoes} icon="📐" />
          )}
        </div>

        {/* Aviso de dados incompletos */}
        {(produto.pesoGramas === 0 || produto.preco === 0) && (
          <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-700 flex gap-2">
            <span>⚠️</span>
            <span>
              Alguns dados não foram encontrados na página (peso, preço, etc.).
              Os cálculos usam médias estimadas. Para melhor precisão, tente outro link do mesmo produto.
            </span>
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-gray-100 flex items-center justify-between">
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
          <span className="text-xs text-[#FF6B9D] font-medium">
            Clique em "Análise Financeira" →
          </span>
        </div>
      </div>
    )
  }

  // ── Tab: Análise Financeira ────────────────────────────────────────────
  return (
    <div className="p-6">

      {/* ── Viabilidade ── */}
      <div className={`rounded-xl border p-4 mb-6 flex items-start gap-3 ${viab.color}`}>
        <span className="text-2xl">{viab.emoji}</span>
        <div>
          <p className="text-xs opacity-60 uppercase tracking-wide mb-0.5">Viabilidade do produto</p>
          <p className="font-bold text-lg">{viab.label}</p>
          <p className="text-sm opacity-70">{viab.desc}</p>
        </div>
      </div>

      {/* ── KPIs principais ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <KPICard
          label="Lucro / Unidade"
          value={`R$ ${fmt(custos.lucroUnidade)}`}
          color={custos.lucroUnidade > 0 ? "text-emerald-600" : "text-red-500"}
          bg={custos.lucroUnidade > 0 ? "bg-emerald-50 border-emerald-100" : "bg-red-50 border-red-100"}
        />
        <KPICard
          label="Margem %"
          value={fmtPct(custos.margemPercentual)}
          color={custos.margemPercentual >= 15 ? "text-emerald-600" : custos.margemPercentual >= 8 ? "text-amber-600" : "text-red-500"}
          bg={custos.margemPercentual >= 15 ? "bg-emerald-50 border-emerald-100" : custos.margemPercentual >= 8 ? "bg-amber-50 border-amber-100" : "bg-red-50 border-red-100"}
        />
        <KPICard
          label="Vendas / mês"
          value={fmtK(vendas.vendasMesRealista)}
          sub={vendas.fonteVendas === 'real' ? '✅ Dado real' : '📊 Estimado'}
          color="text-blue-600"
          bg="bg-blue-50 border-blue-100"
        />
        <KPICard
          label="ROI %"
          value={fmtPct(roi.roiPercentual)}
          color={roi.roiPercentual >= 30 ? "text-emerald-600" : roi.roiPercentual >= 15 ? "text-amber-600" : "text-red-500"}
          bg={roi.roiPercentual >= 30 ? "bg-emerald-50 border-emerald-100" : roi.roiPercentual >= 15 ? "bg-amber-50 border-amber-100" : "bg-red-50 border-red-100"}
        />
      </div>

      {/* ── Faturamento estimado ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
        <div className="bg-gray-50 rounded-xl p-4 text-center">
          <p className="text-xs text-gray-400 mb-1">Faturamento bruto / mês</p>
          <p className="font-bold text-lg text-gray-900">R$ {fmt(vendas.faturamentoBrutoMes)}</p>
        </div>
        <div className="bg-gray-50 rounded-xl p-4 text-center">
          <p className="text-xs text-gray-400 mb-1">Lucro líquido / mês</p>
          <p className={`font-bold text-lg ${vendas.lucroLiquidoMes >= 0 ? "text-emerald-600" : "text-red-500"}`}>
            R$ {fmt(vendas.lucroLiquidoMes)}
          </p>
        </div>
        <div className="bg-gray-50 rounded-xl p-4 text-center">
          <p className="text-xs text-gray-400 mb-1">Lucro anual estimado</p>
          <p className={`font-bold text-lg ${vendas.lucroAnual >= 0 ? "text-emerald-600" : "text-red-500"}`}>
            R$ {fmt(vendas.lucroAnual)}
          </p>
        </div>
      </div>

      {/* ── Breakdown de custos ── */}
      <Section title="💰 Breakdown de Custos (por unidade)">
        <table className="w-full text-sm">
          <tbody className="divide-y divide-gray-200">
            <Row label="Preço de venda" value={`R$ ${fmt(custos.precoVenda)}`} bold />
            <Row label={`− Taxa da Amazon (${fmtPct(custos.taxaReferencia.percentual)})`} value={`R$ ${fmt(custos.taxaReferencia.valor)}`} red />
            <Row label={`− Taxa FBA (fulfillment por peso)`} value={`R$ ${fmt(custos.taxaFBA)}`} red />
            <Row label={`− Impostos (${fmtPct(custos.impostos.percentual)})`} value={`R$ ${fmt(custos.impostos.valor)}`} red />
            <Row label="− Custo do produto (seu custo)" value={`R$ ${fmt(custos.custoUnitario)}`} red />
            <tr>
              <td className="py-3 font-bold text-black">= Lucro por unidade</td>
              <td className={`py-3 font-bold text-right text-lg ${custos.lucroUnidade >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                R$ {fmt(custos.lucroUnidade)}
              </td>
            </tr>
          </tbody>
        </table>
        <div className="mt-3 pt-3 border-t border-gray-200 flex justify-between text-xs text-gray-400">
          <span>Custos totais: R$ {fmt(custos.custoUnitario + custos.taxaReferencia.valor + custos.taxaFBA + custos.impostos.valor)}</span>
          <span>Margem: {fmtPct(custos.margemPercentual)}</span>
        </div>
      </Section>

      {/* ── Estimativa de vendas ── */}
      <Section title={`📈 Estimativa de Vendas Mensais ${vendas.fonteVendas === 'real' ? '✅' : '📊'}`}>
        {vendas.fonteVendas === 'real' ? (
          <p className="text-xs text-emerald-700 bg-emerald-50 rounded-lg px-3 py-2 mb-3">
            ✅ Dados reais extraídos da Amazon ("compras no último mês")
          </p>
        ) : (
          <p className="text-xs text-blue-700 bg-blue-50 rounded-lg px-3 py-2 mb-3">
            📊 Estimativa via fórmula Keepa baseada em {fmtK(produto.reviews)} avaliações
          </p>
        )}

        <div className="grid grid-cols-3 gap-3 mb-4">
          <ScenarioCard label="Pessimista" value={vendas.vendasMesPessimista} color="text-red-500" bg="bg-red-50" />
          <ScenarioCard label="Realista" value={vendas.vendasMesRealista} color="text-blue-700" bg="bg-blue-50" highlight />
          <ScenarioCard label="Otimista" value={vendas.vendasMesOtimista} color="text-emerald-600" bg="bg-emerald-50" />
        </div>

        <table className="w-full text-sm">
          <tbody className="divide-y divide-gray-200">
            <Row label="Vendas/mês (realista)" value={`${fmtK(vendas.vendasMesRealista)} unidades`} bold />
            <Row label="Faturamento bruto/mês" value={`R$ ${fmt(vendas.faturamentoBrutoMes)}`} />
            <Row label="Custos totais/mês" value={`R$ ${fmt(vendas.custoTotalMes)}`} red />
            <Row label="Lucro líquido/mês" value={`R$ ${fmt(vendas.lucroLiquidoMes)}`} bold />
            <Row label="Faturamento anual" value={`R$ ${fmt(vendas.faturamentoAnual)}`} />
            <Row label="Lucro anual" value={`R$ ${fmt(vendas.lucroAnual)}`} bold />
          </tbody>
        </table>
      </Section>

      {/* ── ROI e Payback ── */}
      <Section title="🎯 ROI e Payback">
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="text-center bg-gray-100 rounded-xl p-3">
            <p className="text-xs text-gray-400 mb-1">Investimento</p>
            <p className="font-bold text-base">R$ {fmt(roi.investimentoInicial)}</p>
            <p className="text-xs text-gray-400">{fmtK(roi.quantidadeLote)} unidades</p>
          </div>
          <div className="text-center bg-gray-100 rounded-xl p-3">
            <p className="text-xs text-gray-400 mb-1">ROI</p>
            <p className={`font-bold text-xl ${roi.roiPercentual >= 30 ? "text-emerald-600" : roi.roiPercentual >= 15 ? "text-amber-600" : "text-red-500"}`}>
              {fmtPct(roi.roiPercentual)}
            </p>
          </div>
          <div className="text-center bg-gray-100 rounded-xl p-3">
            <p className="text-xs text-gray-400 mb-1">Payback</p>
            <p className="font-bold text-base">
              {roi.paybackMeses > 0 ? `${roi.paybackMeses.toFixed(1)} meses` : "N/D"}
            </p>
          </div>
        </div>

        <table className="w-full text-sm">
          <tbody className="divide-y divide-gray-200">
            <Row label="Lucro acumulado no lote" value={`R$ ${fmt(roi.lucroAcumulado)}`} bold />
            <Row label="Tempo para esgotar estoque" value={roi.tempoEsgotarMeses > 0 ? `${roi.tempoEsgotarMeses.toFixed(1)} meses` : "N/D"} />
          </tbody>
        </table>
      </Section>

    </div>
  )
}

// ── Sub-componentes ─────────────────────────────────────────────────────────

function MetricCard({ label, value, icon, highlight, sublabel }: {
  label: string; value: string; icon: string; highlight?: boolean; sublabel?: string
}) {
  return (
    <div className={`rounded-xl p-3 text-center border ${highlight ? "bg-[#FF6B9D]/5 border-[#FF6B9D]/20" : "bg-gray-50 border-gray-100"}`}>
      <p className="text-base mb-1">{icon}</p>
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className="font-bold text-sm text-gray-900">{value}</p>
      {sublabel && <p className="text-xs text-gray-400 mt-0.5">{sublabel}</p>}
    </div>
  )
}

function KPICard({ label, value, color, bg, sub }: {
  label: string; value: string; color: string; bg: string; sub?: string
}) {
  return (
    <div className={`rounded-xl p-4 border ${bg}`}>
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`font-bold text-xl ${color}`}>{value}</p>
      {sub && <p className="text-xs mt-1 text-gray-400">{sub}</p>}
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h3 className="font-semibold text-sm text-gray-800 mb-3">{title}</h3>
      <div className="bg-gray-50 rounded-xl p-4">{children}</div>
    </div>
  )
}

function Row({ label, value, bold, red }: { label: string; value: string; bold?: boolean; red?: boolean }) {
  return (
    <tr>
      <td className={`py-2 ${bold ? "font-semibold text-gray-900" : "text-gray-500"}`}>{label}</td>
      <td className={`py-2 text-right ${bold ? "font-semibold text-gray-900" : ""} ${red ? "text-red-600" : ""}`}>
        {value}
      </td>
    </tr>
  )
}

function ScenarioCard({ label, value, color, bg, highlight }: {
  label: string; value: number; color: string; bg: string; highlight?: boolean
}) {
  return (
    <div className={`text-center py-3 rounded-xl ${bg} ${highlight ? "ring-2 ring-blue-300" : ""}`}>
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`font-bold text-2xl ${color}`}>{value.toLocaleString("pt-BR")}</p>
      <p className="text-xs text-gray-400">un/mês</p>
    </div>
  )
}
