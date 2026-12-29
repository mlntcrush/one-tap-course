import { takeTurn } from '@/lib/ai/call-limit'
import { extractWithGemini } from '@/lib/ai/gemini'
import { handleExtract } from '@/lib/ai/handle-extract'

/** 화면이 기다리는 15초보다 길게 둔다. PRD AI-14. */
export const maxDuration = 25

export async function POST(request: Request) {
  const {
    GEMINI_API_KEY: apiKey,
    UPSTASH_REDIS_REST_URL: url,
    UPSTASH_REDIS_REST_TOKEN: token,
  } = process.env
  const ready = apiKey && url && token
  return handleExtract(
    request,
    ready
      ? {
          takeTurn: (ip) => takeTurn(ip, { url, token }),
          extract: (text) => extractWithGemini(text, apiKey),
        }
      : null,
  )
}
