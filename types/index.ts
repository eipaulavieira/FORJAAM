export interface AmazonProduct {
  asin: string
  url: string
  nome: string
  categoria: string
  preco: number
  reviews: number
  rating: number
  pesoGramas: number
  dimensoes: string
  imageUrl?: string
  vendasMesReal?: number   // "X compras no mês passado" extraído da página
  bsr?: number             // Best Seller Rank
  bsrCategoria?: string    // Categoria do BSR
}

export interface AnalysisInput {
  url: string
  custoUnitario: number
  taxaConversaoCustom?: number
  investimentoInicial?: number
  quantidadeLote?: number
}

export interface CostBreakdown {
  precoVenda: number
  custoUnitario: number
  taxaReferencia: {
    percentual: number
    valor: number
  }
  taxaFBA: number
  impostos: {
    percentual: number
    valor: number
  }
  lucroUnidade: number
  margemPercentual: number
}

export interface SalesEstimate {
  taxaConversao: number
  vendasMesPessimista: number
  vendasMesRealista: number
  vendasMesOtimista: number
  faturamentoBrutoMes: number
  custoTotalMes: number
  lucroLiquidoMes: number
  faturamentoAnual: number
  lucroAnual: number
  fonteVendas: 'real' | 'estimado'
}

export interface ROIAnalysis {
  investimentoInicial: number
  quantidadeLote: number
  tempoEsgotarMeses: number
  lucroAcumulado: number
  roiPercentual: number
  paybackMeses: number
  viabilidade: 'MUITO_BOA' | 'BOA' | 'OK' | 'FRACA'
}

export interface FullAnalysis {
  produto: AmazonProduct
  custos: CostBreakdown
  vendas: SalesEstimate
  roi: ROIAnalysis
}

export interface AnalyzeResponse {
  success: boolean
  data?: FullAnalysis
  error?: string
  errorType?: 'BLOCKED' | 'NOT_AMAZON' | 'PRODUCT_NOT_FOUND' | 'SCRAPE_FAILED'
}
