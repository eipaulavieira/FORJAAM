import * as cheerio from 'cheerio'
import { AmazonProduct } from '@/types'

function extractASIN(url: string): string {
  const patterns = [
    /\/dp\/([A-Z0-9]{10})/i,
    /\/gp\/product\/([A-Z0-9]{10})/i,
    /\/product\/([A-Z0-9]{10})/i,
  ]
  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match) return match[1].toUpperCase()
  }
  return ''
}

function normalizeAmazonUrl(url: string): string {
  // Garante domínio correto e adiciona ASIN se necessário
  if (!url.startsWith('http')) url = 'https://' + url
  // Remove query string e fragmentos para URL limpa
  try {
    const parsed = new URL(url)
    const asin = extractASIN(url)
    if (asin) {
      const host = parsed.hostname.includes('amazon.com.br')
        ? 'https://www.amazon.com.br'
        : 'https://www.amazon.com'
      return `${host}/dp/${asin}`
    }
    return url
  } catch {
    return url
  }
}

function parseWeight(text: string): number {
  // Tenta extrair peso em gramas de strings como "450 g", "1.2 kg", "0.5 pounds"
  const kgMatch = text.match(/([\d.,]+)\s*kg/i)
  if (kgMatch) return Math.round(parseFloat(kgMatch[1].replace(',', '.')) * 1000)

  const gMatch = text.match(/([\d.,]+)\s*g(?:ramas?)?\b/i)
  if (gMatch) return Math.round(parseFloat(gMatch[1].replace(',', '.')))

  const lbMatch = text.match(/([\d.,]+)\s*(?:lb|pound|libra)/i)
  if (lbMatch) return Math.round(parseFloat(lbMatch[1].replace(',', '.')) * 453.6)

  return 0
}

function parseDimensions(text: string): string {
  // Extrai dimensões como "28 x 18 x 12 cm" → "28x18x12"
  const match = text.match(/([\d.,]+)\s*[xX×]\s*([\d.,]+)\s*[xX×]\s*([\d.,]+)/)
  if (match) {
    return `${Math.round(parseFloat(match[1]))}x${Math.round(parseFloat(match[2]))}x${Math.round(parseFloat(match[3]))}`
  }
  return ''
}

function parsePrice(raw: string): number {
  if (!raw) return 0
  // Remove R$, espaços, pontos de milhar e troca vírgula por ponto
  const cleaned = raw.replace(/R\$\s*/i, '').replace(/\./g, '').replace(',', '.').trim()
  const num = parseFloat(cleaned)
  return isNaN(num) ? 0 : num
}

export async function scrapeAmazonProduct(rawUrl: string): Promise<AmazonProduct> {
  const url = normalizeAmazonUrl(rawUrl)
  const asin = extractASIN(url)

  if (!url.includes('amazon.com')) {
    throw new Error('URL inválida. Use um link da Amazon (amazon.com.br ou amazon.com).')
  }

  const headers: HeadersInit = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
    'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7',
    'Accept-Encoding': 'gzip, deflate, br',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'Upgrade-Insecure-Requests': '1',
    'Sec-Fetch-Dest': 'document',
    'Sec-Fetch-Mode': 'navigate',
    'Sec-Fetch-Site': 'none',
    'Sec-Fetch-User': '?1',
  }

  let html: string
  try {
    const res = await fetch(url, { headers, redirect: 'follow' })
    html = await res.text()
  } catch (err) {
    throw new Error(`Falha ao conectar com a Amazon: ${(err as Error).message}`)
  }

  // Detecta CAPTCHA / bloqueio
  if (
    html.includes('robot check') ||
    html.includes('captcha') ||
    html.includes('api-services-support@amazon.com') ||
    html.includes('Sorry, we just need to make sure')
  ) {
    throw new Error(
      'BLOCKED: A Amazon bloqueou a solicitação automática. Tente novamente em alguns minutos ou use uma VPN.'
    )
  }

  const $ = cheerio.load(html)

  // Nome do produto
  const nome =
    $('#productTitle').text().trim() ||
    $('h1.a-size-large').text().trim() ||
    $('h1 span').first().text().trim() ||
    'Produto não identificado'

  if (nome === 'Produto não identificado' || !nome) {
    throw new Error('PRODUCT_NOT_FOUND: Produto não encontrado. Verifique se o link está correto e o produto existe.')
  }

  // Categoria - pega o último breadcrumb antes do produto
  const breadcrumbs: string[] = []
  $('#wayfinding-breadcrumbs_feature_div li').each((_, el) => {
    const text = $(el).text().trim().replace(/\s+/g, ' ')
    if (text && !text.includes('›')) breadcrumbs.push(text)
  })
  const categoria = breadcrumbs.length > 0 ? breadcrumbs[breadcrumbs.length - 1] : 'Geral'

  // Preço
  let preco = 0
  const precoTextos = [
    $('#priceblock_ourprice').text(),
    $('#priceblock_dealprice').text(),
    $('#price_inside_buybox').text(),
    $('.a-price .a-offscreen').first().text(),
    $('[data-asin-price]').attr('data-asin-price') || '',
  ]
  for (const t of precoTextos) {
    const p = parsePrice(t)
    if (p > 0) { preco = p; break }
  }
  // Fallback: tenta pegar whole + fraction
  if (preco === 0) {
    const whole = $('.a-price-whole').first().text().replace(/\D/g, '')
    const fraction = $('.a-price-fraction').first().text().replace(/\D/g, '') || '00'
    if (whole) preco = parseFloat(`${whole}.${fraction}`)
  }

  // Reviews e Rating
  const reviewsText =
    $('[data-hook="total-review-count"]').text() ||
    $('#acrCustomerReviewText').text() ||
    ''
  const reviewsMatch = reviewsText.replace(/\./g, '').match(/[\d,]+/)
  const reviews = reviewsMatch ? parseInt(reviewsMatch[0].replace(',', '')) : 0

  const ratingText =
    $('[data-hook="rating-out-of-text"]').text() ||
    $('.a-icon-star .a-icon-alt').text() ||
    $('[data-hook="acr-widget-container"] .a-icon-alt').text() ||
    ''
  const ratingMatch = ratingText.match(/([\d,]+)\s*(?:de|out of)?\s*5/i)
  const rating = ratingMatch ? parseFloat(ratingMatch[1].replace(',', '.')) : 0

  // Imagem
  const imageUrl =
    $('#landingImage').attr('src') ||
    $('#imgTagWrapperId img').attr('src') ||
    $('[data-hook="main-image-aspect-ratio"] img').attr('src') ||
    ''

  // Peso e Dimensões — verificamos product details e technical specs
  let pesoGramas = 0
  let dimensoes = ''

  const detailRows: string[] = []
  // Tabela de especificações técnicas
  $('#productDetails_techSpec_section_1 tr, #productDetails_detailBullets_sections1 tr').each((_, row) => {
    detailRows.push($(row).text())
  })
  // Lista de detalhes em bullets
  $('#detailBullets_feature_div li').each((_, li) => {
    detailRows.push($(li).text())
  })
  // Tabelas adicionais
  $('.a-keyvalue tr').each((_, row) => {
    detailRows.push($(row).text())
  })

  for (const row of detailRows) {
    const lower = row.toLowerCase()
    if ((lower.includes('peso') || lower.includes('weight')) && pesoGramas === 0) {
      pesoGramas = parseWeight(row)
    }
    if (
      (lower.includes('dimensão') || lower.includes('dimension') || lower.includes('tamanho') || lower.includes('size')) &&
      !dimensoes
    ) {
      dimensoes = parseDimensions(row)
    }
  }

  return {
    asin: asin || extractASIN(url),
    url,
    nome,
    categoria,
    preco,
    reviews,
    rating,
    pesoGramas,
    dimensoes,
    imageUrl,
  }
}
