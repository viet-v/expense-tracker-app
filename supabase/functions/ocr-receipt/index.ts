import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

interface ReceiptItem {
  id: string;
  name: string;
  price: number;
  quantity?: number;
}

interface ExtractedData {
  amount: number;
  description: string;
  items: ReceiptItem[];
  confidence: number;
  currency: 'USD' | 'VND';
  merchantName?: string;
  date?: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { imageData, currency = 'USD' } = await req.json()

    if (!imageData) {
      return new Response(
        JSON.stringify({ error: 'Image data is required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Get Google Cloud Vision API key from environment
    const apiKey = Deno.env.get('GOOGLE_CLOUD_VISION_API_KEY')
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'Google Cloud Vision API key not configured' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Prepare the request to Google Cloud Vision API
    const visionApiUrl = `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`
    
    const requestBody = {
      requests: [
        {
          image: {
            content: imageData.replace(/^data:image\/[a-z]+;base64,/, '') // Remove data URL prefix if present
          },
          features: [
            {
              type: 'DOCUMENT_TEXT_DETECTION',
              maxResults: 1
            }
          ]
        }
      ]
    }

    // Call Google Cloud Vision API
    const visionResponse = await fetch(visionApiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    })

    if (!visionResponse.ok) {
      const errorText = await visionResponse.text()
      console.error('Google Vision API error:', errorText)
      return new Response(
        JSON.stringify({ error: 'OCR processing failed' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    const visionData = await visionResponse.json()
    
    if (!visionData.responses || !visionData.responses[0] || !visionData.responses[0].fullTextAnnotation) {
      return new Response(
        JSON.stringify({ error: 'No text detected in image' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    const extractedText = visionData.responses[0].fullTextAnnotation.text
    const confidence = visionData.responses[0].fullTextAnnotation.pages?.[0]?.confidence || 0.8

    // Parse the extracted text to get receipt data
    const parsedData = parseReceiptText(extractedText, currency)
    
    const result: ExtractedData = {
      ...parsedData,
      confidence: confidence
    }

    return new Response(
      JSON.stringify(result),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Error processing receipt:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})

function parseReceiptText(text: string, currency: 'USD' | 'VND'): Omit<ExtractedData, 'confidence'> {
  const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0)
  
  let items: ReceiptItem[] = []
  let totalAmount = 0
  let merchantName = ''
  let receiptDate = ''

  // Currency-specific patterns
  const patterns = {
    USD: {
      price: /\$?(\d+\.?\d{0,2})/g,
      total: /(?:total|sum|amount|subtotal|grand total)[\s:]*\$?(\d+\.?\d{0,2})/i,
      item: /^(.+?)\s+\$?(\d+\.?\d{0,2})$/,
      tax: /(?:tax|vat)[\s:]*\$?(\d+\.?\d{0,2})/i,
    },
    VND: {
      price: /(\d{1,3}(?:[,.]?\d{3})*)\s*(?:đ|vnd|dong)?/gi,
      total: /(?:tổng|total|sum|thành tiền|amount|grand total)[\s:]*(\d{1,3}(?:[,.]?\d{3})*)\s*(?:đ|vnd|dong)?/i,
      item: /^(.+?)\s+(\d{1,3}(?:[,.]?\d{3})*)\s*(?:đ|vnd|dong)?$/,
      tax: /(?:thuế|tax|vat)[\s:]*(\d{1,3}(?:[,.]?\d{3})*)\s*(?:đ|vnd|dong)?/i,
    }
  }

  const currentPatterns = patterns[currency]

  // Extract merchant name (usually in the first few lines)
  for (let i = 0; i < Math.min(5, lines.length); i++) {
    const line = lines[i]
    // Skip lines that are likely addresses, phone numbers, or contain prices
    if (line.length > 3 && 
        !currentPatterns.price.test(line) && 
        !/\d{3,}/.test(line) && // Skip lines with long numbers (addresses, phones)
        !/(?:street|st|ave|avenue|road|rd|blvd|boulevard)/i.test(line)) {
      merchantName = line
      break
    }
  }

  // Extract date
  const datePatterns = [
    /(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/,
    /(\d{4}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2})/,
    /(\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+\d{2,4})/i
  ]
  
  for (const line of lines) {
    for (const pattern of datePatterns) {
      const dateMatch = line.match(pattern)
      if (dateMatch) {
        receiptDate = dateMatch[1]
        break
      }
    }
    if (receiptDate) break
  }

  // Extract total amount - look for the largest amount or explicit total
  let foundTotal = false
  for (const line of lines) {
    const totalMatch = line.match(currentPatterns.total)
    if (totalMatch) {
      const amountStr = totalMatch[1].replace(/[,]/g, currency === 'USD' ? '' : '')
      const amount = parseFloat(amountStr) || 0
      if (amount > totalAmount) {
        totalAmount = amount
        foundTotal = true
      }
    }
  }

  // Extract items and their prices
  let itemId = 1
  const processedLines = new Set<string>()
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    
    if (processedLines.has(line)) continue
    
    // Skip header lines, totals, taxes, etc.
    if (/(?:total|subtotal|tax|vat|discount|change|cash|card|credit|debit|tổng|thuế|tiền thối)/i.test(line)) {
      continue
    }

    // Try to match item with price on the same line
    const itemMatch = line.match(currentPatterns.item)
    if (itemMatch) {
      const itemName = itemMatch[1].trim()
      const priceStr = itemMatch[2].replace(/[,]/g, currency === 'USD' ? '' : '')
      const price = parseFloat(priceStr) || 0

      if (itemName.length > 2 && price > 0 && price < totalAmount * 0.8) { // Item shouldn't be close to total
        items.push({
          id: itemId.toString(),
          name: itemName,
          price: price,
          quantity: 1,
        })
        itemId++
        processedLines.add(line)
      }
    } else {
      // Look for item name on current line and price on next line
      const nextLine = i + 1 < lines.length ? lines[i + 1] : ''
      const priceMatch = nextLine.match(/^\s*\$?(\d+\.?\d{0,2})\s*$/) || 
                        nextLine.match(/^\s*(\d{1,3}(?:[,.]?\d{3})*)\s*(?:đ|vnd|dong)?\s*$/i)
      
      if (priceMatch && line.length > 2 && !currentPatterns.price.test(line)) {
        const priceStr = priceMatch[1].replace(/[,]/g, currency === 'USD' ? '' : '')
        const price = parseFloat(priceStr) || 0
        
        if (price > 0 && price < totalAmount * 0.8) {
          items.push({
            id: itemId.toString(),
            name: line.trim(),
            price: price,
            quantity: 1,
          })
          itemId++
          processedLines.add(line)
          processedLines.add(nextLine)
        }
      }
    }
  }

  // If no total found, calculate from items
  if (!foundTotal && items.length > 0) {
    totalAmount = items.reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0)
  }

  // Generate description
  const description = merchantName || 
    (items.length > 0 ? `Receipt from ${items[0].name.split(' ')[0]} store` : 'Receipt scan') ||
    'Scanned receipt'

  return {
    amount: totalAmount,
    description,
    items,
    currency,
    merchantName: merchantName || undefined,
    date: receiptDate || undefined,
  }
}