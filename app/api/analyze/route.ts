import { NextRequest, NextResponse } from 'next/server'
import { scrapeAmazonProduct } from '@/lib/amazon-scraper'
import { calculateAnalysis } from '@/lib/calculator'
import { AnalyzeResponse } from '@/types'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { url, custoUnitario, taxaConversaoCustom, quantidadeLote } = body

    if (!url || typeof url !== 'string') {
      return NextResponse.json<AnalyzeResponse>({
        success: false,
        error: 'URL é obrigatória.',
        errorType: 'NOT_AMAZON',
      }, { status: 400 })
    }

    if (typeof custoUnitario !== 'number' || custoUnitario <= 0) {
      return NextResponse.json<AnalyzeResponse>({
        success: false,
        error: 'Custo unitário inválido. Informe o valor que você paga pelo produto.',
        errorType: 'SCRAPE_FAILED',
      }, { status: 400 })
    }

    // 1. Scrape Amazon
    const produto = await scrapeAmazonProduct(url)

    // 2. Calcular análise
    // investimentoInicial é sempre derivado: custoUnitario × quantidadeLote (nunca vem do front)
    const { custos, vendas, roi } = calculateAnalysis(
      produto,
      custoUnitario,
      taxaConversaoCustom,
      quantidadeLote
    )

    return NextResponse.json<AnalyzeResponse>({
      success: true,
      data: { produto, custos, vendas, roi },
    })
  } catch (err) {
    const msg = (err as Error).message ?? 'Erro desconhecido'

    if (msg.startsWith('BLOCKED:')) {
      return NextResponse.json<AnalyzeResponse>({
        success: false,
        error: msg.replace('BLOCKED: ', ''),
        errorType: 'BLOCKED',
      }, { status: 503 })
    }

    if (msg.startsWith('PRODUCT_NOT_FOUND:')) {
      return NextResponse.json<AnalyzeResponse>({
        success: false,
        error: msg.replace('PRODUCT_NOT_FOUND: ', ''),
        errorType: 'PRODUCT_NOT_FOUND',
      }, { status: 404 })
    }

    if (msg.includes('amazon.com')) {
      return NextResponse.json<AnalyzeResponse>({
        success: false,
        error: msg,
        errorType: 'NOT_AMAZON',
      }, { status: 400 })
    }

    console.error('[FORJAAM] Analyze error:', err)
    return NextResponse.json<AnalyzeResponse>({
      success: false,
      error: `Erro ao analisar produto: ${msg}`,
      errorType: 'SCRAPE_FAILED',
    }, { status: 500 })
  }
}
