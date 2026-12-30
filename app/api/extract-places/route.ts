import { extractWithGemini } from '@/lib/ai/gemini'
import { handleExtract } from '@/lib/ai/handle-extract'

/** 화면이 기다리는 15초보다 길게 둔다. PRD AI-14. */
export const maxDuration = 25

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY
  return handleExtract(request, apiKey ? (text) => extractWithGemini(text, apiKey) : null)
}
