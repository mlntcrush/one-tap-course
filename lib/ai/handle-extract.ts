import type { Turn } from './call-limit'
import { isValidText, MAX_TEXT_LENGTH, type ExtractedPlace } from './schema'

/** 글 1,000자를 JSON으로 싼 크기보다 넉넉한 값. 이보다 크면 읽지 않는다. */
const MAX_BODY_BYTES = MAX_TEXT_LENGTH * 6 + 1000

type Tools = {
  takeTurn: (ip: string) => Promise<Turn>
  extract: (text: string) => Promise<ExtractedPlace[] | null>
}

const refuse = (status: number) => Response.json({ places: null }, { status })

/**
 * 글을 받아 장소 이름을 돌려준다. `tools`가 null이면 환경 설정이 없는 것이다.
 * 붙여 넣은 글이 남지 않도록 여기와 `tools`에서는 아무것도 기록하지 않는다. PRD 7.4절.
 */
export async function handleExtract(request: Request, tools: Tools | null): Promise<Response> {
  const text = await readText(request)
  if (!isValidText(text)) return refuse(400)
  if (!tools) return refuse(503)

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
  const turn = await tools.takeTurn(ip)
  if (turn !== 'allowed') return refuse(turn === 'limited' ? 429 : 503)

  const places = await tools.extract(text)
  return places ? Response.json({ places }) : refuse(503)
}

async function readText(request: Request): Promise<unknown> {
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) return null
  try {
    return (await request.json())?.text
  } catch {
    return null
  }
}
