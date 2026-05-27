import { AmazonProduct, CostBreakdown, SalesEstimate, ROIAnalysis, FullAnalysis } from '@/types'

// ─── Tabela de Taxas de Referência por Categoria ───────────────────────────
const REFERENCE_FEES: Record<string, number> = {
  'eletrônico': 0.12,
  'eletronico': 0.12,
  'celular': 0.12,
  'smartphone': 0.12,
  'computador': 0.12,
  'informática': 0.12,
  'camera': 0.12,
  'câmera': 0.12,
  'livro': 0.15,
  'book': 0.15,
  'música': 0.15,
  'musica': 0.15,
  'dvd': 0.15,
  'brinquedo': 0.15,
  'toy': 0.15,
  'esporte': 0.15,
  'sport': 0.15,
  'fitness': 0.15,
  'jardim': 0.15,
  'garden': 0.15,
  'ferrament': 0.15,
  'tool': 0.15,
  'automotivo': 0.15,
  'automotive': 0.15,
  'pet': 0.15,
  'animal': 0.15,
  'escritório': 0.15,
  'office': 0.15,
  'alimento': 0.15,
  'food': 0.15,
  'grocery': 0.15,
  'beleza': 0.17,
  'beauty': 0.17,
  'cosmético': 0.17,
  'cosmetico': 0.17,
  'saúde': 0.17,
  'saude': 0.17,
  'health': 0.17,
  'roupa': 0.17,
  'clothing': 0.17,
  'moda': 0.17,
  'fashion': 0.17,
  'calçado': 0.17,
  'calçados': 0.17,
  'shoe': 0.17,
  'bolsa': 0.17,
  'bag': 0.17,
  'joia': 0.17,
  'jewelry': 0.17,
  'relógio': 0.17,
  'relogio': 0.17,
  'watch': 0.17,
  'casa': 0.15,
  'home': 0.15,
  'cozinha': 0.15,
  'kitchen': 0.15,
  'banheiro': 0.15,
  'bathroom': 0.15,
}

function getReferenceFeeRate(categoria: string): number {
  const lower = categoria.toLowerCase()
  for (const [key, rate] of Object.entries(REFERENCE_FEES)) {
    if (lower.includes(key)) return rate
  }
  return 0.15 // padrão
}

// ─── Taxa FBA Brasil (baseada no peso) ─────────────────────────────────────
// Fonte: tabela de taxas Amazon FBA Brasil (aproximada para MVP)
function getFBAFee(pesoGramas: number): number {
  if (pesoGramas <= 0) {
    // Peso desconhecido: estima taxa média
    return 18.0
  }
  // Produto pequeno/leve (até 400g)
  if (pesoGramas <= 400) return 14.0
  // Padrão pequeno (400g - 1kg)
  if (pesoGramas <= 1000) return 18.0
  // Padrão médio (1kg - 3kg)
  if (pesoGramas <= 3000) return 24.0
  // Padrão grande (3kg - 5kg)
  if (pesoGramas <= 5000) return 35.0
  // Extra grande (5kg - 10kg)
  if (pesoGramas <= 10000) return 50.0
  // Muito pesado: taxa base + por kg extra
  return 50.0 + Math.ceil((pesoGramas - 10000) / 1000) * 5.0
}

// ─── Estimativa de Vendas (fórmula Keepa adaptada) ──────────────────────────
function getDefaultConversionRate(categoria: string): number {
  const lower = categoria.toLowerCase()
  if (lower.includes('eletrônico') || lower.includes('eletronico')) return 0.02
  if (lower.includes('livro')) return 0.05
  if (lower.includes('beleza') || lower.includes('saúde')) return 0.04
  if (lower.includes('brinquedo')) return 0.04
  if (lower.includes('roupa') || lower.includes('moda')) return 0.03
  return 0.03 // padrão: 3%
}

function estimateMonthlySales(
  reviews: number,
  categoria: string,
  taxaConversaoCustom?: number,
  vendasReais?: number        // "X compras no mês passado" extraído da página
): { pessimista: number; realista: number; otimista: number; taxaConversao: number; fonteVendas: 'real' | 'estimado' } {
  const taxaConversao = taxaConversaoCustom ?? getDefaultConversionRate(categoria)

  // Se Amazon forneceu dados reais de compras no mês, usar diretamente
  if (vendasReais && vendasReais > 0) {
    return {
      pessimista: Math.round(vendasReais * 0.7),
      realista: vendasReais,
      otimista: Math.round(vendasReais * 1.4),
      taxaConversao,
      fonteVendas: 'real',
    }
  }

  // Estimativa via fórmula Keepa quando não há dado direto
  // "Cada 0,04% dos compradores deixa review" → vendas = reviewsPerMes / 0.04
  const mesesNoMercado = reviews > 5000 ? 36 : reviews > 2000 ? 24 : reviews > 500 ? 18 : 12
  const reviewsPerMes = reviews / mesesNoMercado
  const reviewRate = 0.04
  const vendasEstimadasMes = Math.max(1, Math.round(reviewsPerMes / reviewRate))

  return {
    pessimista: Math.round(vendasEstimadasMes * 0.6),
    realista: vendasEstimadasMes,
    otimista: Math.round(vendasEstimadasMes * 1.5),
    taxaConversao,
    fonteVendas: 'estimado',
  }
}

// ─── Determinação de Viabilidade ────────────────────────────────────────────
function determineViability(
  roiPercentual: number,
  margemPercentual: number
): ROIAnalysis['viabilidade'] {
  if (roiPercentual >= 50 && margemPercentual >= 25) return 'MUITO_BOA'
  if (roiPercentual >= 30 || margemPercentual >= 15) return 'BOA'
  if (roiPercentual >= 15 || margemPercentual >= 8) return 'OK'
  return 'FRACA'
}

// ─── Função Principal de Análise ────────────────────────────────────────────
export function calculateAnalysis(
  produto: AmazonProduct,
  custoUnitario: number,
  taxaConversaoCustom?: number,
  quantidadeLote?: number
): Omit<FullAnalysis, 'produto'> {
  const { preco, reviews, pesoGramas, categoria, vendasMesReal } = produto

  // ── Custos ──────────────────────────────────────────────────────────────
  const refRate = getReferenceFeeRate(categoria)
  const taxaReferenciaValor = preco * refRate
  const taxaFBA = getFBAFee(pesoGramas)
  const impostosPercentual = 0.20
  const impostosValor = preco * impostosPercentual

  const totalCustos = custoUnitario + taxaReferenciaValor + taxaFBA + impostosValor
  const lucroUnidade = preco - totalCustos
  const margemPercentual = preco > 0 ? (lucroUnidade / preco) * 100 : 0

  const custos: CostBreakdown = {
    precoVenda: preco,
    custoUnitario,
    taxaReferencia: {
      percentual: refRate * 100,
      valor: taxaReferenciaValor,
    },
    taxaFBA,
    impostos: {
      percentual: impostosPercentual * 100,
      valor: impostosValor,
    },
    lucroUnidade,
    margemPercentual,
  }

  // ── Vendas ──────────────────────────────────────────────────────────────
  const { pessimista, realista, otimista, taxaConversao, fonteVendas } = estimateMonthlySales(
    reviews,
    categoria,
    taxaConversaoCustom,
    vendasMesReal
  )

  const faturamentoBrutoMes = preco * realista
  const custoTotalMes = totalCustos * realista
  const lucroLiquidoMes = lucroUnidade * realista
  const faturamentoAnual = faturamentoBrutoMes * 12
  const lucroAnual = lucroLiquidoMes * 12

  const vendas: SalesEstimate = {
    taxaConversao: taxaConversao * 100,
    vendasMesPessimista: pessimista,
    vendasMesRealista: realista,
    vendasMesOtimista: otimista,
    faturamentoBrutoMes,
    custoTotalMes,
    lucroLiquidoMes,
    faturamentoAnual,
    lucroAnual,
    fonteVendas,
  }

  // ── ROI ─────────────────────────────────────────────────────────────────
  // investimento = sempre custo × lote (sem campo livre no front)
  const lote = quantidadeLote ?? Math.max(50, Math.round(realista * 2))
  const investimento = custoUnitario * lote

  const tempoEsgotarMeses = realista > 0 ? lote / realista : 0
  const lucroAcumulado = lucroUnidade * lote
  const roiPercentual = investimento > 0 ? (lucroAcumulado / investimento) * 100 : 0
  const paybackMeses = lucroLiquidoMes > 0 ? investimento / lucroLiquidoMes : 0

  const roi: ROIAnalysis = {
    investimentoInicial: investimento,
    quantidadeLote: lote,
    tempoEsgotarMeses,
    lucroAcumulado,
    roiPercentual,
    paybackMeses,
    viabilidade: determineViability(roiPercentual, margemPercentual),
  }

  return { custos, vendas, roi }
}
