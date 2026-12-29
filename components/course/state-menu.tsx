'use client'

// Design-review helper. Delete this file and its single usage in course-app.tsx to remove it.

import { useState } from 'react'
import { INITIAL_STATE, useApp, type AppState } from './app-state'
import { PRESET_FIVE_OTHERS, PRESET_FOUR, PRESET_SEVEN } from '@/lib/mock-data'

const four: AppState = {
  ...INITIAL_STATE,
  places: PRESET_FOUR,
  departure: { mode: 'set', hour: 13, minute: 0 },
}
const result: AppState = { ...four, screen: 'result' }
const PASTE_SAMPLE =
  '토요일에 경복궁 먼저 보고 익선동에서 밥 먹자! 한라산은 다음에 가고, 마지막은 남산서울타워에서 야경 보기'

type Entry = { label: string; state: AppState; toast?: 'now' | 'set' }

const GROUPS: { title: string; items: Entry[] }[] = [
  {
    title: 'A 입력',
    items: [
      { label: '처음', state: INITIAL_STATE },
      { label: '4곳', state: four },
      { label: '7곳', state: { ...four, places: PRESET_SEVEN } },
      { label: 'A-1 장소 검색', state: { ...four, sheet: { type: 'search', target: 'place' } } },
      { label: 'A-1 이름 겹침', state: { ...four, sheet: { type: 'search', target: 'place', query: '교보문고' } } },
      { label: 'A-1 결과 없음', state: { ...four, sheet: { type: 'search', target: 'place', query: '한라산' } } },
      { label: 'A-1 목적지', state: { ...four, sheet: { type: 'search', target: 'destination' } } },
      { label: 'A-2 장소 설정', state: { ...four, sheet: { type: 'place-settings', entryId: 'e1' } } },
      { label: 'A-2 마지막 겹침', state: { ...four, sheet: { type: 'place-settings', entryId: 'e1', pin: 'last' } } },
      { label: 'A-3 출발 시각', state: { ...four, sheet: { type: 'departure' } } },
      { label: 'A-4 붙여 넣기', state: { ...INITIAL_STATE, sheet: { type: 'paste' } } },
      { label: 'A-4 읽는 중', state: { ...INITIAL_STATE, pasteText: PASTE_SAMPLE, sheet: { type: 'paste', loading: true } } },
      { label: 'A-5 기본', state: { ...INITIAL_STATE, pasteText: PASTE_SAMPLE, sheet: { type: 'ai-result', variant: 'default' } } },
      { label: 'A-5 이름 겹침', state: { ...INITIAL_STATE, sheet: { type: 'ai-result', variant: 'ambiguous' } } },
      { label: 'A-5 7곳 초과', state: { ...INITIAL_STATE, places: PRESET_FIVE_OTHERS, sheet: { type: 'ai-result', variant: 'default' } } },
      { label: 'A-5 결과 없음', state: { ...INITIAL_STATE, sheet: { type: 'ai-result', variant: 'empty' } } },
      { label: 'A-6 AI 사용 불가', state: { ...INITIAL_STATE, sheet: { type: 'ai-unavailable' } } },
    ],
  },
  {
    title: 'B 결과',
    items: [
      { label: '빠른 코스', state: result },
      { label: '덜 걷는 코스', state: { ...result, activeCourse: 'less-walk' } },
      { label: '밤 코스', state: { ...result, courseSet: 'night', activeCourse: 'night' } },
      { label: 'B-1 구간 상세', state: { ...result, sheet: { type: 'segment', courseId: 'fast', legIndex: 1 } } },
      { label: 'B-1 막차 구간', state: { ...result, courseSet: 'night', activeCourse: 'night', sheet: { type: 'segment', courseId: 'night', legIndex: 2 } } },
      { label: 'B-2 순서 바꾸기', state: { ...result, sheet: { type: 'reorder' } } },
      { label: '내 순서 탭', state: { ...result, hasMine: true, activeCourse: 'mine' } },
      { label: 'B-3 공유 (지금 출발)', state: { ...result, departure: { mode: 'now' } }, toast: 'now' },
      { label: 'B-3 공유 (시각 지정)', state: result, toast: 'set' },
      { label: 'B-3 복사 실패', state: { ...result, sheet: { type: 'share-fail' } } },
      { label: '공유받은 화면', state: { ...result, resultMode: 'shared' } },
      { label: 'B-4 다녀온 곳', state: { ...result, sheet: { type: 'visited' } } },
      { label: 'B-5 위치 못 씀', state: { ...result, sheet: { type: 'no-location' } } },
      { label: '다시 짠 결과', state: { ...result, resultMode: 'replanned', activeCourse: 'replanned' } },
    ],
  },
  { title: 'C', items: [{ label: '깨진 링크', state: { ...INITIAL_STATE, screen: 'broken' } }] },
]

export function StateMenu() {
  const { replace } = useApp()
  const [open, setOpen] = useState(false)

  return (
    <div className="fixed top-2 right-2 z-[60] font-sans text-xs">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="min-h-11 rounded-md border border-dashed border-foreground/50 bg-background/90 px-3 text-foreground/70 shadow-sm backdrop-blur hover:text-foreground"
      >
        상태
      </button>
      {open ? (
        <nav
          aria-label="디자인 확인용 상태"
          className="absolute top-12 right-0 max-h-[75dvh] w-64 overflow-y-auto rounded-md border border-dashed border-foreground/50 bg-background p-2 shadow-xl"
        >
          {GROUPS.map((g) => (
            <div key={g.title} className="flex flex-col pb-2">
              <p className="px-2 py-1 font-bold text-foreground/60">{g.title}</p>
              {g.items.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className="min-h-9 rounded px-2 text-left text-foreground hover:bg-muted"
                  onClick={() => {
                    const message =
                      item.toast === 'now'
                        ? '링크를 복사했어요. 단톡방에 붙여 넣어 주세요\n출발 시각을 13:20으로 고정했어요'
                        : '링크를 복사했어요. 단톡방에 붙여 넣어 주세요'
                    replace({
                      ...item.state,
                      toast: item.toast ? { message, key: Date.now() } : null,
                    })
                    setOpen(false)
                    window.scrollTo({ top: 0 })
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </nav>
      ) : null}
    </div>
  )
}
