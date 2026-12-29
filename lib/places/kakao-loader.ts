// 근거: https://apis.map.kakao.com/web/documentation/ 의 load, services.Places, services.Status

const SDK_URL = 'https://dapi.kakao.com/v2/maps/sdk.js'
const LOAD_TIMEOUT_MS = 10_000

/** `keywordSearch` 결과 중에서 쓰는 칸 */
export type KakaoPlace = {
  id: string
  place_name: string
  address_name: string
  road_address_name: string
  x: string
  y: string
}

export type KakaoServices = {
  Status: { OK: string; ZERO_RESULT: string; ERROR: string }
  Places: new () => {
    keywordSearch: (
      keyword: string,
      // 연결이 끊기면 상태가 비어 오고 결과가 배열이 아니다
      callback: (result: unknown, status?: string | null, pagination?: { hasNextPage: boolean }) => void,
      options: { page: number; size: number },
    ) => void
  }
}

type KakaoWindow = {
  kakao?: { maps: { services: KakaoServices; load: (callback: () => void) => void } }
  daum?: unknown
}

type LoaderOptions = {
  appKey: string | undefined
  getDocument?: () => Document
  getWindow?: () => Window
  timeoutMs?: number
}

/** SDK를 처음 필요할 때 한 번만 불러오는 함수를 만든다. 실패하면 다음에 부를 때 다시 불러온다. */
export function createKakaoLoader({
  appKey,
  getDocument = () => document,
  getWindow = () => window,
  timeoutMs = LOAD_TIMEOUT_MS,
}: LoaderOptions): () => Promise<KakaoServices> {
  let loading: Promise<KakaoServices> | null = null

  const load = () => {
    if (!appKey) return Promise.reject(new Error('NEXT_PUBLIC_KAKAO_MAP_KEY가 없어요'))
    const win = getWindow() as unknown as KakaoWindow
    const doc = getDocument()
    const script = doc.createElement('script')
    script.src = `${SDK_URL}?${new URLSearchParams({ appkey: appKey, autoload: 'false', libraries: 'services' })}`

    return new Promise<KakaoServices>((resolve, reject) => {
      const fail = (reason: string) => {
        clearTimeout(timer)
        script.remove()
        // 남겨 두면 SDK가 계속 "불러오는 중"으로 알고, 다시 불러와도 끝나지 않는다
        delete win.kakao
        delete win.daum
        reject(new Error(reason))
      }
      const timer = setTimeout(() => fail('카카오 SDK가 시간 안에 오지 않았어요'), timeoutMs)
      script.onerror = () => fail('카카오 SDK를 불러오지 못했어요')
      script.onload = () => {
        const maps = win.kakao?.maps
        if (!maps) return fail('카카오 SDK의 내용이 달라요')
        maps.load(() => {
          clearTimeout(timer)
          resolve(maps.services)
        })
      }
      doc.head.appendChild(script)
    })
  }

  return () => {
    loading ??= load().catch((error) => {
      loading = null
      throw error
    })
    return loading
  }
}
