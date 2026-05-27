import * as cheerio from 'cheerio'
import { AmazonProduct } from '@/types'

// ─── Helpers ────────────────────────────────────────────────────────────────

export function extractASIN(url: string): string {
  const patterns = [
    /\/dp\/([A-Z0-9]{10})/i,
    /\/gp\/product\/([A-Z0-9]{10})/i,
    /\/product\/([A-Z0-9]{10})/i,
    /\/([A-Z0-9]{10})(?:\/|\?|$)/,
  ]
  for (const p of patterns) {
    const m = url.match(p)
    if (m) return m[1].toUpperCase()
  }
  return ''
}

function normalizeUrl(url: string): string {
  if (!url.startsWith('http')) url = 'https://' + url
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

function parsePrice(raw: string): number {
  if (!raw) return 0
  // Remove R$, currency symbols, thousand separators; swap decimal comma→dot
  const s = raw
    .replace(/R\$\s*/gi, '')
    .replace(/ /g, '')   // non-breaking space
    .trim()
  // Brazilian format: 1.299,90 → 1299.90
  // US format: 1,299.90 → 1299.90
  // Detect which: if last separator is comma → BR format
  const lastComma = s.lastIndexOf(',')
  const lastDot   = s.lastIndexOf('.')
  let normalized: string
  if (lastComma > lastDot) {
    // BR format
    normalized = s.replace(/\./g, '').replace(',', '.')
  } else {
    // US format
    normalized = s.replace(/,/g, '')
  }
  const n = parseFloat(normalized)
  return isNaN(n) ? 0 : n
}

function parseWeight(text: string): number {
  const kg = text.match(/([\d.,]+)\s*kg/i)
  if (kg) return Math.round(parseFloat(kg[1].replace(',', '.')) * 1000)
  const g = text.match(/([\d.,]+)\s*g(?:ramas?)?\b/i)
  if (g) return Math.round(parseFloat(g[1].replace(',', '.')))
  const lb = text.match(/([\d.,]+)\s*(?:lb|pound|libra)/i)
  if (lb) return Math.round(parseFloat(lb[1].replace(',', '.')) * 453.6)
  return 0
}

function parseDimensions(text: string): string {
  const m = text.match(/([\d.,]+)\s*[xX×]\s*([\d.,]+)\s*[xX×]\s*([\d.,]+)/)
  if (m) {
    return `${Math.round(parseFloat(m[1]))}x${Math.round(parseFloat(m[2]))}x${Math.round(parseFloat(m[3]))}`
  }
  return ''
}

/** Extract "1.500" or "mais de 1 mil" style sales counts */
function parseSalesCount(text: string): number {
  const clean = text.toLowerCase().replace(/\./g, '').replace(',', '.')
  // "mais de 1 mil" → 1000+, "mais de 5 mil" → 5000+
  const milMatch = clean.match(/mais\s+de\s+([\d.,]+)\s*mil/)
  if (milMatch) return Math.round(parseFloat(milMatch[1]) * 1000)
  // "1 mil" → 1000
  const milMatch2 = clean.match(/([\d.,]+)\s*mil\b/)
  if (milMatch2) return Math.round(parseFloat(milMatch2[1]) * 1000)
  // Plain number
  const numMatch = clean.match(/([\d.]+)/)
  if (numMatch) return parseInt(numMatch[1])
  return 0
}

/** Try to extract a value from JSON-LD <script> blocks */
function extractFromJsonLd(html: string, key: string): string {
  const re = new RegExp(`"${key}"\\s*:\\s*"([^"]+)"`)
  const m = html.match(re)
  return m ? m[1] : ''
}

// ─── Main scraper ────────────────────────────────────────────────────────────

export async function scrapeAmazonProduct(rawUrl: string): Promise<AmazonProduct> {
  const url = normalizeUrl(rawUrl)
  const asin = extractASIN(url)

  if (!url.includes('amazon.com')) {
    throw new Error('URL inválida. Use um link da Amazon (amazon.com.br ou amazon.com).')
  }

  // Rotate user agents slightly to reduce blocking
  const UA = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4.1 Safari/605.1.15',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0',
  ]
  const ua = UA[Math.floor(Math.random() * UA.length)]

  const headers: HeadersInit = {
    'User-Agent': ua,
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
    'sec-ch-ua': '"Chromium";v="124", "Google Chrome";v="124"',
    'sec-ch-ua-mobile': '?0',
    'sec-ch-ua-platform': '"Windows"',
  }

  let html: string
  try {
    const res = await fetch(url, { headers, redirect: 'follow' })
    if (!res.ok && res.status !== 200) {
      throw new Error(`HTTP ${res.status}`)
    }
    html = await res.text()
  } catch (err) {
    throw new Error(`Falha ao conectar com a Amazon: ${(err as Error).message}`)
  }

  // ── Detecta bloqueio ──
  const isBlocked =
    html.includes('robot check') ||
    html.includes('captcha') ||
    html.includes('Type the characters') ||
    html.includes('api-services-support@amazon.com') ||
    html.includes('Sorry, we just need to make sure') ||
    html.includes('Enter the characters you see below')
  if (isBlocked) {
    throw new Error(
      'BLOCKED: A Amazon bloqueou a solicitação automática. Aguarde alguns minutos e tente novamente.'
    )
  }

  const $ = cheerio.load(html)

  // ── Título ──────────────────────────────────────────────────────────────
  const nome =
    $('#productTitle').text().trim() ||
    $('h1 span#productTitle').text().trim() ||
    $('h1.a-size-large').first().text().trim() ||
    extractFromJsonLd(html, 'name') ||
    ''

  if (!nome) {
    throw new Error(
      'PRODUCT_NOT_FOUND: Produto não encontrado. Verifique se o link está correto.'
    )
  }

  // ── Categoria / breadcrumb ───────────────────────────────────────────────
  const crumbs: string[] = []
  $('#wayfinding-breadcrumbs_feature_div li a, #wayfinding-breadcrumbs_feature_div li span.a-list-item').each((_, el) => {
    const t = $(el).text().trim().replace(/\s+/g, ' ')
    if (t && t !== '›' && t.length > 0) crumbs.push(t)
  })
  const categoria = crumbs.length > 0 ? crumbs[crumbs.length - 1] : 'Geral'

  // ── Preço ────────────────────────────────────────────────────────────────
  let preco = 0

  // Tenta múltiplos seletores em ordem de prioridade
  const precoSeletores = [
    // Novos seletores (2024)
    '#corePriceDisplay_desktop_feature_div .a-price .a-offscreen',
    '#corePrice_desktop .a-price .a-offscreen',
    '.priceToPay .a-offscreen',
    '#apex_desktop .a-price .a-offscreen',
    // Seletores clássicos
    '#priceblock_ourprice',
    '#priceblock_dealprice',
    '#price_inside_buybox',
    '#price',
    '.a-price .a-offscreen',
    // Genérico
    '[data-a-color="price"] .a-offscreen',
    '.a-color-price',
  ]

  for (const sel of precoSeletores) {
    const txt = $(sel).first().text().trim()
    if (txt) {
      const p = parsePrice(txt)
      if (p > 0) { preco = p; break }
    }
  }

  // Fallback: whole + fraction direto
  if (preco === 0) {
    const whole = $('#corePriceDisplay_desktop_feature_div .a-price-whole, .a-price-whole').first().text().replace(/\D/g, '')
    const frac  = $('#corePriceDisplay_desktop_feature_div .a-price-fraction, .a-price-fraction').first().text().replace(/\D/g, '') || '00'
    if (whole) preco = parseFloat(`${whole}.${frac}`)
  }

  // Fallback: JSON-LD
  if (preco === 0) {
    const ldPrice = extractFromJsonLd(html, 'price')
    if (ldPrice) preco = parseFloat(ldPrice)
  }

  // Fallback: regex no HTML bruto
  if (preco === 0) {
    const m = html.match(/"priceAmount"\s*:\s*"?([\d.]+)"?/)
    if (m) preco = parseFloat(m[1])
  }

  // ── Avaliações (reviews) ─────────────────────────────────────────────────
  let reviews = 0

  const reviewSels = [
    '#acrCustomerReviewText',
    '[data-hook="total-review-count"]',
    '#averageCustomerReviews .a-size-base',
    'span[data-hook="total-review-count"]',
  ]
  for (const sel of reviewSels) {
    const txt = $(sel).first().text().trim()
    if (txt) {
      const m = txt.replace(/\./g, '').replace(',', '').match(/\d+/)
      if (m) { reviews = parseInt(m[0]); break }
    }
  }

  // Fallback regex
  if (reviews === 0) {
    const m = html.match(/"totalReviewCount"\s*:\s*(\d+)/)
    if (m) reviews = parseInt(m[1])
  }

  // ── Rating ───────────────────────────────────────────────────────────────
  let rating = 0

  // Título do popover: "4,6 de 5 estrelas"
  const ratingTitle = $('#acrPopover').attr('title') || $('[data-hook="acr-widget-container"] .a-popover-trigger').attr('title') || ''
  if (ratingTitle) {
    const m = ratingTitle.match(/([\d,]+)/)
    if (m) rating = parseFloat(m[1].replace(',', '.'))
  }

  if (rating === 0) {
    const ratingTxts = [
      $('[data-hook="rating-out-of-text"]').text(),
      $('.a-icon-star .a-icon-alt').first().text(),
      $('[data-hook="acr-widget-container"] .a-icon-alt').first().text(),
      $('#averageCustomerReviews .a-icon-alt').first().text(),
    ]
    for (const t of ratingTxts) {
      const m = t.match(/([\d,]+)\s*(?:de|out of)?\s*5/i)
      if (m) { rating = parseFloat(m[1].replace(',', '.')); break }
    }
  }

  // Fallback regex
  if (rating === 0) {
    const m = html.match(/"ratingScore"\s*:\s*"([\d,]+)"/)
    if (m) rating = parseFloat(m[1].replace(',', '.'))
  }

  // ── Vendas reais ("X compras no mês passado") ────────────────────────────
  // Amazon mostra isso publicamente desde 2023
  let vendasMesReal: number | undefined

  const vendasSels = [
    '#social-proofing-faceout-title-tk_bought',
    '[data-hook="social-proofing-faceout-title-tk_bought"]',
    '.social-proofing-faceout-title',
    '#social-proofing-faceout-title',
  ]
  for (const sel of vendasSels) {
    const txt = $(sel).text().trim()
    if (txt && (txt.includes('compra') || txt.includes('bought') || txt.includes('pedido'))) {
      const n = parseSalesCount(txt)
      if (n > 0) { vendasMesReal = n; break }
    }
  }

  // Fallback: busca no HTML bruto por padrões de texto de vendas
  if (!vendasMesReal) {
    const salesPatterns = [
      /(\d[\d.,]*\s*(?:mil)?)\s*compras?\s+no\s+(?:último|ultimo)\s+m[eê]s/i,
      /mais\s+de\s+(\d[\d.,]*\s*(?:mil)?)\s*compras?/i,
      /(\d[\d.,]*\+?)\s*bought\s+in\s+(?:past|last)\s+month/i,
    ]
    for (const re of salesPatterns) {
      const m = html.match(re)
      if (m) {
        vendasMesReal = parseSalesCount(m[1] || m[0])
        if (vendasMesReal > 0) break
      }
    }
  }

  // ── BSR (Best Seller Rank) ───────────────────────────────────────────────
  let bsr: number | undefined
  let bsrCategoria: string | undefined

  const bsrText = $('#SalesRank').text() || ''
  if (bsrText) {
    const m = bsrText.match(/#([\d.,]+)/)
    if (m) bsr = parseInt(m[1].replace(/[.,]/g, ''))
  }

  // Busca BSR em detalhes do produto
  if (!bsr) {
    $('[id*="detail"], #detailBullets_feature_div li, #productDetails_techSpec_section_1 tr').each((_, el) => {
      const t = $(el).text()
      if (t.toLowerCase().includes('ranking') || t.toLowerCase().includes('best seller')) {
        const m = t.match(/#\s*([\d.,]+)/)
        if (m && !bsr) {
          bsr = parseInt(m[1].replace(/[.,]/g, ''))
          // Pega a categoria do BSR
          const catM = t.match(/em\s+(.+?)(?:\(|$|\n)/i)
          if (catM) bsrCategoria = catM[1].trim().slice(0, 60)
        }
      }
    })
  }

  // ── Imagem ───────────────────────────────────────────────────────────────
  let imageUrl =
    ($('#landingImage').attr('data-old-hires') || '') ||
    ($('#landingImage').attr('src') || '') ||
    ($('#imgTagWrapperId img').attr('src') || '') ||
    ($('#main-image-container img').attr('src') || '') ||
    ($('[data-hook="main-image-aspect-ratio"] img').attr('src') || '') ||
    ''

  // JSON embed de imagens
  if (!imageUrl) {
    const m = html.match(/"large"\s*:\s*"(https:\/\/m\.media-amazon\.com\/images\/[^"]+)"/)
    if (m) imageUrl = m[1]
  }

  // ── Peso e Dimensões ─────────────────────────────────────────────────────
  let pesoGramas = 0
  let dimensoes = ''

  const detailRows: string[] = []

  // Tabelas de especificações
  const tableSels = [
    '#productDetails_techSpec_section_1 tr',
    '#productDetails_db_sections tr',
    '#productDetails_detailBullets_sections1 tr',
    '.content-grid-block table tr',
    '#tech-specs-table tr',
  ]
  for (const sel of tableSels) {
    $(sel).each((_, row) => { detailRows.push($(row).text()) })
  }

  // Bullets de detalhes
  $('#detailBullets_feature_div li, #detailBulletsWrapper_feature_div li').each((_, li) => {
    detailRows.push($(li).text())
  })

  // Especificações adicionais
  $('.a-keyvalue tr, .prodDetTable tr').each((_, row) => {
    detailRows.push($(row).text())
  })

  for (const row of detailRows) {
    const lower = row.toLowerCase().replace(/\s+/g, ' ')
    if (pesoGramas === 0 && (lower.includes('peso') || lower.includes('weight'))) {
      const w = parseWeight(row)
      if (w > 0) pesoGramas = w
    }
    if (!dimensoes && (
      lower.includes('dimens') || lower.includes('tamanho') ||
      lower.includes('medida') || lower.includes('size')
    )) {
      const d = parseDimensions(row)
      if (d) dimensoes = d
    }
  }

  // Fallback peso via regex no HTML bruto
  if (pesoGramas === 0) {
    const m = html.match(/"itemWeightValue"\s*:\s*"([^"]+)"/)
    if (m) pesoGramas = parseWeight(m[1] + ' kg')  // Amazon armazena em kg normalmente
  }

  return {
    asin: asin,
    url,
    nome,
    categoria,
    preco,
    reviews,
    rating,
    pesoGramas,
    dimensoes,
    imageUrl,
    vendasMesReal,
    bsr,
    bsrCategoria,
  }
}
