# 디자인 개발 계획

작성일: 2026-12-30

**목표:** [디자인 문서](../design.md)와 승인된 [시안](../design-preview.html)대로 화면 3개와 시트 10개의 모양을 바꾼다. 기능, 계산, 저장 형식, 문구는 바꾸지 않는다.

**방법:** 색, 글자 크기, 모서리의 이름을 `app/globals.css`에서 먼저 바꾸고, 공통 부품, 입력 화면, 결과 화면 순서로 옮긴다. 단계마다 테스트와 타입 검사를 통과한 뒤 다음으로 넘어간다.

**쓰는 것:** Next.js 16.4.6, React 19, Tailwind CSS 4, Base UI, Lucide, Vitest. 새로 설치하는 것은 없다.

## 모든 단계에서 지킬 것

- 화면 파일에는 색 이름만 쓴다. `#`으로 시작하는 값이나 `oklch()`를 적지 않는다.
- `aria-*`, `role`, `sr-only`, 버튼의 동작과 문구는 그대로 둔다.
- 누르는 영역은 44px 이상, 입력 칸의 글자는 16px 이상이다.
- 좌우 여백은 20px(`px-5`)이다.
- 커밋과 배포는 사용자가 말하면 한다.

## 의존하는 가정

| 번호 | 가정 | 깨졌다는 신호 | 깨지면 |
| --- | --- | --- | --- |
| D1 | Tailwind의 글자 크기 이름을 다시 정해도 다른 화면이 깨지지 않는다. 화면이 이 앱 하나뿐이다 | 라이브러리 부품의 글자가 이상함 | 그 부품에만 크기를 따로 적는다 |
| D2 | 하단 시트를 화면에서 10px 띄워도 끌어서 닫기가 그대로 된다 (하중) | 끌어도 안 닫히거나 닫힌 뒤 일부가 보임 | 띄우지 않고 위쪽만 둥글린 시트로 바꾸고 보고한다 |
| D3 | 모양만 바꾸므로 순서 바꾸기의 끌기 계산이 그대로 맞는다 (하중) | 놓은 자리와 결과가 다름 | 멈추고 원인을 찾는다 |
| D4 | 핀 자리의 크기를 바꿔도 PRD 6.5절 예시의 이름표가 모두 보인다 | 이름표가 사라짐 | 핀 자리의 여백을 다시 정한다 |

## 파일

| 파일 | 하는 일 | 단계 |
| --- | --- | --- |
| `app/globals.css` | 색, 글자 크기, 모서리, 초점, 누르는 움직임 | 1 |
| `app/layout.tsx` | 휴대폰 주소창의 색 | 1 |
| `lib/course/leg-line.ts` (새 파일) | 이동 수단별 선 모양. 지도와 시간표가 함께 쓴다 | 1 |
| `components/course/bits.tsx` | 버튼, 입력 칸, 안내 상자, 배지, 핀 | 2 |
| `components/course/sheet.tsx`, `toast.tsx` | 시트와 알림 | 2 |
| `components/ui/drawer.tsx`, `tabs.tsx`, `checkbox.tsx` | 시트의 막과 손잡이, 탭, 체크박스 | 2 |
| `components/course/input-screen.tsx`, `restoring-screen.tsx`, `place-search.tsx` | 입력, 불러오는 중, 검색 | 3 |
| `components/course/sheets/` | 시트 10개의 안쪽 | 3, 4 |
| `components/course/result-screen.tsx`, `route-map.tsx`, `timeline.tsx` | 결과, 지도, 시간표 | 4 |
| `lib/course/map-layout.ts` | 바뀐 핀 자리와 이름표 크기 | 4 |

---

### 1단계. 이름 정하기

**다음 단계가 쓰는 것**

- 색: `primary-strong`, `brown`, `brown-soft`, `muted-strong`, `control`, `overlay` (기존 이름은 값만 바뀐다)
- 글자: `text-xs` 12/18, `text-sm` 13/19.5, `text-base` 15/22.5, `text-lg` 17/25.5, `text-xl` 20/29, `text-2xl` 24/33
- 모서리: `rounded-md` 8, `rounded-lg` 10, `rounded-xl` 14, `rounded-2xl` 16, `rounded-3xl` 20, `rounded-4xl` 28
- 누르는 움직임: `press`
- `legLine(mode: LegMode): { stroke: string; strokeWidth: number; strokeLinecap: 'round' | 'butt'; strokeDasharray?: string }`

- [x] `lib/course/leg-line.test.ts`를 먼저 쓰고 실패를 확인한다.

```ts
import { expect, test } from 'vitest'
import { legLine } from './leg-line'

test('색을 못 알아봐도 구분되게 이동 수단마다 선의 모양이 다르다', () => {
  const shapes = (['transit', 'walk', 'taxi'] as const).map((mode) => legLine(mode).strokeDasharray ?? '실선')
  expect(new Set(shapes).size).toBe(3)
  expect(legLine('transit').strokeDasharray).toBeUndefined()
})

test('택시만 주황이다', () => {
  expect(legLine('taxi').stroke).toBe('var(--caution)')
  expect(legLine('transit').stroke).toBe('var(--primary)')
  expect(legLine('walk').stroke).toBe('var(--primary)')
})
```

- [x] `lib/course/leg-line.ts`를 만들고 통과를 확인한다. `pnpm vitest run lib/course/leg-line.test.ts`

```ts
import type { LegMode } from './types'

/** 이동 구간의 선. 지도와 시간표가 함께 쓴다. 색만으로 나누지 않도록 모양이 모두 다르다. */
export function legLine(mode: LegMode) {
  if (mode === 'walk') return { ...LINE, stroke: 'var(--primary)', strokeDasharray: '0.1 8' }
  if (mode === 'taxi') return { ...LINE, stroke: 'var(--caution)', strokeLinecap: 'butt' as const, strokeDasharray: '11 6' }
  return { ...LINE, stroke: 'var(--primary)' }
}

const LINE = { strokeWidth: 4, strokeLinecap: 'round' as const }
```

- [x] `globals.css`의 색을 디자인 문서 2절의 hex로 바꾸고, 위의 글자와 모서리 이름, 초점, `press`를 넣는다.

```css
@utility press {
  transition: scale 350ms cubic-bezier(0.2, 1, 0.35, 1), background-color 100ms;
  &:active:not(:disabled) {
    scale: 0.96;
    transition-duration: 200ms, 100ms;
    transition-timing-function: cubic-bezier(0.4, 1, 0.5, 1);
  }
  @media (prefers-reduced-motion: reduce) {
    &:active:not(:disabled) { scale: none; }
  }
}
```

- [x] `layout.tsx`의 `themeColor`를 `#FCFAF6`으로 바꾼다.

### 2단계. 공통 부품

**다음 단계가 쓰는 것** (`bits.tsx`)

- `btn.primary`, `btn.secondary`(지금의 `outline`), `btn.plain`(지금의 `ghost`), `btn.onNotice`(안내 상자 안의 흰 버튼)
- `field`: 테두리 없는 입력 칸. `notice`: 안내 상자
- `PinBadge`, `TaxiBadge`, `LastTrainNotice`, `StopDot`: 쓰는 방법은 그대로다

- [x] `bits.tsx`의 버튼과 배지를 디자인 문서 6절대로 바꾼다. 꺼진 버튼은 `disabled:bg-muted disabled:text-muted-foreground`이고 흐리게 하지 않는다.
- [x] `sheet.tsx`: 폭 `w-[calc(100%-20px)] max-w-[460px]`, `[--drawer-inset:10px]`, 모서리 `rounded-4xl`. 화면 끝까지 이어 붙이던 아래쪽 바탕(`after:`)은 끈다. 아래 버튼 위의 구분선도 뺀다.
- [x] `drawer.tsx`: 뒤의 막은 `bg-overlay`이고 흐림 효과는 뺀다. 손잡이는 48x4px `muted-strong`.
- [x] `tabs.tsx`: 고른 칸은 `card` 바탕과 옅은 그림자. `checkbox.tsx`: 24px 원, `control` 2px 테두리.
- [x] `toast.tsx`: 글 길이에 맞춘 알약. 입력 화면에서는 "코스 짜기"와 그 위의 이유 글보다 위에 띄운다.
- [x] `pnpm typecheck`. `btn.outline`과 `btn.ghost`를 쓰던 곳이 모두 오류로 나온다. 3, 4단계에서 고친다.

### 3단계. 입력 화면과 관련 시트

- [x] `input-screen.tsx`: 출발과 도착 묶음은 흰 바탕에 모서리 20px, 장소 번호는 브라운. 아래 버튼은 구분선 대신 36px 가림 띠를 두고, 띠가 뒤의 목록을 누르는 것을 막지 않게 한다.
- [x] `restoring-screen.tsx`, `place-search.tsx`, `input-sheets.tsx`, `ai-result-sheet.tsx`, `search-sheet.tsx`에 `btn.secondary`, `field`, `notice`를 쓴다.
- [x] 이미 넣어서 못 고르는 줄은 흐리게 하는 대신 `text-muted-foreground`로 바꿔 글자가 읽히게 한다.
- [x] `ChoiceOption`: 고르면 `primary-soft` 바탕에 1.5px `primary` 테두리, 아니면 `muted` 바탕. 테두리 두께가 같아 고를 때 글자가 움직이지 않는다.

### 4단계. 결과 화면과 관련 시트

- [x] `map-layout.test.ts`에 예시의 이름표가 모두 보이는지 확인하는 테스트를 더한다.

```ts
test('6.5절의 예시는 이름표가 모두 보인다', () => {
  const places = [SEOUL_STATION, ...exampleTrip().places]
  expect(placeLabels(layoutPins(places), places.map((p) => p.name))).not.toContain(null)
})
```

- [x] `map-layout.ts`: `PIN_AREA.height` 71, `UNIT_PX` 2.73, 이름표 높이 18px(글 16px과 핀 사이 2px).
- [x] `route-map.tsx`: `brown-soft` 바탕, 핀 자리는 `inset-x-[11%] inset-y-[max(12%,34px)]`, 선은 `legLine`.
- [x] `timeline.tsx`: 줄마다 세 토막이던 선을 핀에서 다음 핀까지 하나로 잇고 `legLine`을 쓴다. 선은 누르는 것을 가로채지 않는다.
- [x] `result-screen.tsx`: 좌우 여백, 탭, 큰 시각(`clamp(1.75rem, 9vw, 2.25rem)`), 요약 세 칸, 버튼.
- [x] `result-sheets.tsx`, `reorder-sheet.tsx`: 버튼, 안내 상자, 목록. 순서 바꾸기의 줄과 손잡이에는 `press`를 쓰지 않는다.

### 5단계. 확인

- [x] `pnpm test`, `pnpm typecheck`, `pnpm build`가 모두 통과한다.
- [x] 예전 이름과 직접 적은 색이 없다. `grep -rnE "btn\.(outline|ghost)|#[0-9a-fA-F]{3,8}\b|oklch\(" components app/*.tsx`
- [x] 개발 서버에서 실제 카카오 검색으로 아래를 390x844와 320x640 폭에서 본다. 구글 AI는 요금이 들 수 있어 가짜 답으로 바꿔 본다.

| 화면 | 볼 것 |
| --- | --- |
| 입력 | 비었을 때, 4곳, 7곳, 다시 확인 필요, 멀리 있는 곳, 연결 안 됨 |
| 결과 | 탭 2개와 3개, 택시, 막차, "다음 날", 확정, 다시 짠 결과 |
| 시트 | 검색, 장소 설정(고정 겹침), 출발 시각, 붙여 넣기(글자 수 초과), AI 결과, AI 불가, 구간 상세, 순서 바꾸기, 다녀온 곳, 위치 없음 |
| 움직임 | 시트 끌어서 닫기, 순서 끌기와 화살표 키, 알림이 버튼을 가리지 않음, 동작 줄이기 |

- [x] 디자인 문서 9절의 기준에 확인한 결과를 적는다.

## 결과

2026-12-30에 1~5단계를 마쳤다. 커밋과 배포는 하지 않았다.

- 테스트 파일 29개의 테스트 274개, 타입 검사, 빌드가 통과했다.
- 위 표의 화면을 390x844와 320x640에서 자동 조작한 Chromium으로 봤다. 카카오 검색은 실제로 썼고, AI 답은 가짜로 바꿨다. 옆으로 넘친 곳과 44px보다 작은 버튼은 없었다.
- **실제 휴대폰에서는 보지 않았다.** iPhone의 Safari와 안전 영역은 따로 확인해야 한다.

| 가정 | 결과 |
| --- | --- |
| D1 | 이상한 글자 없음 |
| D2 | 터치로 끌어 닫힘 |
| D3 | 끌기와 화살표 키 모두 놓은 자리와 결과가 같음 |
| D4 | 예시의 이름표가 모두 보임 |

**확인하다 고친 것**

| 문제 | 고친 방법 |
| --- | --- |
| 320px에서 "마지막"이 두 줄로 잘림 | 순서 고정 칸의 안쪽 여백을 줄임 |
| 320px에서 구간의 이동 수단과 시간이 두 줄이 됨 | 줄의 간격을 줄임. 택시 권장과 아주 긴 시간은 두 줄로 남음 |
| 320px에서 "다음 날"이 있으면 "도착"만 다음 줄로 떨어짐 | 시각과 "도착"을 묶어 함께 내려가게 함 |
| 320px의 목적지 고르기에서 검색 칸의 안내 글자가 잘림 | 360px보다 좁으면 안내 글자만 13px로 줄임 |
| 막차 확인과 안내 상자의 글이 낱말 중간에서 끊김 | 낱말 단위로 줄을 바꿈 |
| 목적지 고르기의 "선택됨"이 다른 선택과 바탕색이 다름 | `primary-soft` 바탕으로 맞춤 |

**남은 것:** 멀리 떨어진 곳을 함께 넣으면(예: 서울 6곳과 제주) 지도에서 가까운 핀들이 붙어 이름표 일부가 숨는다. 이름표가 겹치면 숨기는 기존 규칙대로이며, 이름은 시간표에 모두 나온다.
