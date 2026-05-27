"use client"

import { useState } from "react"
import { FullAnalysis } from "@/types"
import AnalysisResults from "@/components/AnalysisResults"

export default function Home() {
  const [url, setUrl] = useState("")
  const [custo, setCusto] = useState("")
  const [investimento, setInvestimento] = useState("")
  const [lote, setLote] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<{ msg: string; type?: string } | null>(null)
  const [result, setResult] = useState<FullAnalysis | null>(null)
  const [activeTab, setActiveTab] = useState<"produto" | "analise">("produto")

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault()
    if (!url.trim() || !custo) return

    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: url.trim(),
          custoUnitario: parseFloat(custo.replace(",", ".")),
          investimentoInicial: investimento
            ? parseFloat(investimento.replace(",", "."))
            : undefined,
          quantidadeLote: lote ? parseInt(lote) : undefined,
        }),
      })

      const data = await res.json()

      if (!res.ok || !data.success) {
        setError({ msg: data.error ?? "Erro desconhecido.", type: data.errorType })
      } else {
        setResult(data.data)
        setActiveTab("produto")
      }
    } catch {
      setError({ msg: "Falha de conexão. Verifique sua internet e tente novamente." })
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#FAFAF8]">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white/90 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">F</span>
            </div>
            <span className="font-bold text-lg tracking-tight">FORJAAM</span>
          </div>
          <span className="text-xs text-gray-400 hidden sm:block">
            Análise FBA Amazon • MVP
          </span>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8 sm:py-12">
        {/* Hero */}
        <div className="text-center mb-10">
          <h1 className="text-3xl sm:text-4xl font-bold text-black mb-3 leading-tight">
            Análise de Viabilidade FBA{" "}
            <span className="text-[#FF6B9D]">em Segundos</span>
          </h1>
          <p className="text-gray-500 text-base sm:text-lg max-w-xl mx-auto">
            Cole o link de qualquer produto da Amazon e descubra se ele é
            lucrativo antes de investir.
          </p>
        </div>

        {/* Formulário */}
        <form
          onSubmit={handleAnalyze}
          className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm mb-8"
        >
          <div className="mb-5">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Link do produto Amazon *
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.amazon.com.br/dp/B0DW4G2L65"
              required
              className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all placeholder:text-gray-400"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Custo unitário (R$) *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
                  R$
                </span>
                <input
                  type="number"
                  value={custo}
                  onChange={(e) => setCusto(e.target.value)}
                  placeholder="0,00"
                  min="0"
                  step="0.01"
                  required
                  className="w-full pl-9 pr-4 py-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all"
                />
              </div>
              <p className="text-xs text-gray-400 mt-1">O que você paga pelo produto</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Investimento inicial (R$)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
                  R$
                </span>
                <input
                  type="number"
                  value={investimento}
                  onChange={(e) => setInvestimento(e.target.value)}
                  placeholder="Opcional"
                  min="0"
                  step="0.01"
                  className="w-full pl-9 pr-4 py-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all"
                />
              </div>
              <p className="text-xs text-gray-400 mt-1">Para cálculo do ROI</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Qtd. do lote (unidades)
              </label>
              <input
                type="number"
                value={lote}
                onChange={(e) => setLote(e.target.value)}
                placeholder="Opcional"
                min="1"
                step="1"
                className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all"
              />
              <p className="text-xs text-gray-400 mt-1">Tamanho do primeiro pedido</p>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !url.trim() || !custo}
            className="w-full bg-black text-white py-3.5 rounded-xl font-semibold text-sm hover:bg-gray-900 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <svg
                  className="animate-spin w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
                Analisando produto...
              </>
            ) : (
              <>
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                  />
                </svg>
                Analisar Produto
              </>
            )}
          </button>
        </form>

        {/* Erro */}
        {error && (
          <div
            className={`rounded-xl p-4 mb-8 border flex gap-3 ${
              error.type === "BLOCKED"
                ? "bg-amber-50 border-amber-200 text-amber-800"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            <span className="text-lg flex-shrink-0">
              {error.type === "BLOCKED" ? "⚠️" : "❌"}
            </span>
            <div>
              <p className="font-semibold text-sm mb-0.5">
                {error.type === "BLOCKED"
                  ? "Amazon bloqueou a requisição"
                  : error.type === "NOT_AMAZON"
                  ? "URL inválida"
                  : error.type === "PRODUCT_NOT_FOUND"
                  ? "Produto não encontrado"
                  : "Erro ao analisar"}
              </p>
              <p className="text-sm opacity-80">{error.msg}</p>
              {error.type === "BLOCKED" && (
                <p className="text-xs mt-2 opacity-70">
                  💡 Aguarde alguns minutos e tente novamente, ou tente com
                  outro link do mesmo produto.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Resultados com Tabs */}
        {result && (
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="flex border-b border-gray-200">
              <button
                onClick={() => setActiveTab("produto")}
                className={`flex-1 py-4 text-sm font-semibold transition-all ${
                  activeTab === "produto"
                    ? "text-black border-b-2 border-black"
                    : "text-gray-400 hover:text-gray-600"
                }`}
              >
                📦 Dados do Produto
              </button>
              <button
                onClick={() => setActiveTab("analise")}
                className={`flex-1 py-4 text-sm font-semibold transition-all ${
                  activeTab === "analise"
                    ? "text-black border-b-2 border-black"
                    : "text-gray-400 hover:text-gray-600"
                }`}
              >
                📊 Análise Financeira
              </button>
            </div>
            <AnalysisResults result={result} activeTab={activeTab} />
          </div>
        )}

        {/* Footer */}
        <footer className="mt-16 text-center text-xs text-gray-400 pb-8">
          <p>
            FORJAAM usa apenas dados públicos visíveis na página Amazon. Não
            viola os Termos de Uso.
          </p>
          <p className="mt-1">
            Os valores são estimativas baseadas em fórmulas do mercado FBA.
          </p>
        </footer>
      </div>
    </main>
  )
}
