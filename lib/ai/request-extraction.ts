import { cleanExtraction, type ExtractedPlace } from './schema'

/** 이보다 오래 걸리면 AI를 쓸 수 없는 것으로 본다. PRD AI-14. */
export const WAIT_MS = 15_000

/** 서버 함수에 글을 보내 장소 이름을 받는다. 거절, 오류, 시간 초과는 모두 null이다. */
export async function requestExtraction(
  text: string,
  fetchFn: typeof fetch = fetch,
): Promise<ExtractedPlace[] | null> {
  try {
    const response = await fetchFn('/api/extract-places', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(WAIT_MS),
    })
    return response.ok ? cleanExtraction(await response.json()) : null
  } catch {
    return null
  }
}
