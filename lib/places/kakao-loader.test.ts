import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createKakaoLoader } from './kakao-loader'

type FakeScript = { src: string; onload?: () => void; onerror?: () => void; remove: () => void }

function setup(appKey: string | undefined = 'test-key') {
  const scripts: FakeScript[] = []
  const win: Record<string, unknown> = {}
  const doc = {
    createElement: () => ({ src: '', remove: vi.fn() }),
    head: { appendChild: (s: FakeScript) => scripts.push(s) },
  }
  const load = createKakaoLoader({
    appKey,
    getDocument: () => doc as unknown as Document,
    getWindow: () => win as unknown as Window,
    timeoutMs: 1000,
  })
  /** 스크립트가 도착한 것처럼 전역 객체를 만든다. */
  const arrive = (i: number, ready: 'now' | 'never' = 'now') => {
    const services = { name: `services-${i}` }
    win.kakao = { maps: { services, load: (cb: () => void) => ready === 'now' && cb() } }
    win.daum = {}
    scripts[i].onload?.()
    return services
  }
  return { load, scripts, win, arrive }
}

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

test('공식 주소에서 autoload=false와 services로 불러온다', async () => {
  const { load, scripts, arrive } = setup()
  const loading = load()
  const url = new URL(scripts[0].src)
  expect(url.origin + url.pathname).toBe('https://dapi.kakao.com/v2/maps/sdk.js')
  expect(Object.fromEntries(url.searchParams)).toEqual({
    appkey: 'test-key',
    autoload: 'false',
    libraries: 'services',
  })
  const services = arrive(0)
  await expect(loading).resolves.toBe(services)
})

test('여러 번 불러도 스크립트는 한 번만 넣는다', async () => {
  const { load, scripts, arrive } = setup()
  const both = Promise.all([load(), load()])
  arrive(0)
  await both
  await load()
  expect(scripts).toHaveLength(1)
})

test('실패하면 흔적을 지우고, 다음에 부르면 처음부터 다시 불러온다', async () => {
  const { load, scripts, win, arrive } = setup()
  const failed = expect(load()).rejects.toThrow()
  scripts[0].onerror?.()
  await failed
  expect(scripts[0].remove).toHaveBeenCalled()
  const again = load()
  expect(scripts).toHaveLength(2)
  const services = arrive(1)
  await expect(again).resolves.toBe(services)
  expect(win.kakao).toBeDefined()
})

test('딸린 파일을 못 받아 끝나지 않으면 시간 초과로 실패하고 전역 객체를 지운다', async () => {
  const { load, win, scripts, arrive } = setup()
  const failed = expect(load()).rejects.toThrow()
  arrive(0, 'never')
  await vi.advanceTimersByTimeAsync(1000)
  await failed
  expect(win).toEqual({})
  void load().catch(() => {})
  expect(scripts).toHaveLength(2)
})

test('키가 없으면 카카오를 부르지 않고 실패한다', async () => {
  const { load, scripts } = setup('')
  await expect(load()).rejects.toThrow('NEXT_PUBLIC_KAKAO_MAP_KEY')
  expect(scripts).toHaveLength(0)
})
