import { createHmac } from 'node:crypto'

// 서버에서만 쓴다. 횟수만 세고 글이나 코스는 저장하지 않는다. PRD D2, 7.4절.

export const MAX_CALLS_PER_USER = 30
export const MAX_CALLS_PER_DAY = 300

const KEEP_SECONDS = 2 * 24 * 60 * 60
const KST_OFFSET_MS = 9 * 60 * 60 * 1000
const TIMEOUT_MS = 3000

export type CounterStore = { url: string; token: string }

/** `unknown`은 셀 수 없었다는 뜻이다. 제한 없이 요금이 나가지 않게 부르지 않는다. */
export type Turn = 'allowed' | 'limited' | 'unknown'

/** 이번 호출을 세고, 불러도 되는지 알려 준다. */
export async function takeTurn(
  ip: string,
  store: CounterStore,
  now = new Date(),
  fetchFn: typeof fetch = fetch,
): Promise<Turn> {
  const day = new Date(now.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10)
  // IP를 그대로 저장하지 않는다. 날짜를 섞어 다른 날의 기록과 이어지지도 않는다
  const user = createHmac('sha256', store.token).update(`${day}:${ip}`).digest('hex').slice(0, 32)

  try {
    // 이미 걸린 사용자가 전체 횟수를 쓰지 못하게 사용자별 제한을 먼저 본다
    if ((await count(`ai:${day}:user:${user}`, store, fetchFn)) > MAX_CALLS_PER_USER) return 'limited'
    if ((await count(`ai:${day}:all`, store, fetchFn)) > MAX_CALLS_PER_DAY) return 'limited'
    return 'allowed'
  } catch {
    return 'unknown'
  }
}

/** 하나 올리고 올린 뒤의 값을 돌려준다. https://upstash.com/docs/redis/features/restapi */
async function count(key: string, { url, token }: CounterStore, fetchFn: typeof fetch): Promise<number> {
  const response = await fetchFn(`${url.replace(/\/$/, '')}/pipeline`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify([
      ['INCR', key],
      ['EXPIRE', key, KEEP_SECONDS],
    ]),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: 'no-store',
  })
  const [increased] = await response.json()
  if (!response.ok || typeof increased?.result !== 'number') throw new Error('횟수를 세지 못했다')
  return increased.result
}
