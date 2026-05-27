import { NextRequest, NextResponse } from 'next/server'
import { scrapeAmazonProduct } from '@/lib/amazon-scraper'

// GET /api/debug?url=https://www.amazon.com.br/dp/...
// Retorna todos os dados extraídos da página (útil para diagnóstico)
export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get('url')
  if (!url) {
    return NextResponse.json({ error: 'Parâmetro url é obrigatório' }, { status: 400 })
  }

  try {
    const produto = await scrapeAmazonProduct(url)
    return NextResponse.json({ success: true, produto })
  } catch (err) {
    return NextResponse.json({ success: false, error: (err as Error).message }, { status: 500 })
  }
}
