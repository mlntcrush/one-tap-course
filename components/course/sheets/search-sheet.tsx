'use client'

import { useApp, useSheet, type SearchTarget } from '../app-state'
import { btn } from '../bits'
import { PlaceSearchPanel, SelectedMark } from '../place-search'
import { Sheet } from '../sheet'
import { takenForRow } from '@/lib/ai/candidates'
import { takenPlaceIds } from '@/lib/places/edit-input'
import { cn } from '@/lib/utils'

const TITLES: Record<SearchTarget['kind'], string> = {
  add: '장소 검색',
  replace: '장소 검색',
  origin: '출발지 고르기',
  destination: '목적지 고르기',
  'ai-row': '다른 곳 고르기',
}

/* A-1 */
export function SearchSheet() {
  const { open, sheet, close } = useSheet('search')
  const { openSheet } = useApp()
  // AI 결과에서 왔으면 고르지 않고 닫아도 그 결과로 돌아간다
  const back = sheet?.target.kind === 'ai-row' ? () => openSheet({ type: 'ai-result' }) : close
  return (
    <Sheet open={open} onClose={back} title={TITLES[sheet?.target.kind ?? 'add']}>
      {sheet ? <SearchBody target={sheet.target} initialQuery={sheet.query ?? ''} /> : null}
    </Sheet>
  )
}

function SearchBody({ target, initialQuery }: { target: SearchTarget; initialQuery: string }) {
  const { state, patch, pickPlace, ai } = useApp()
  const { input } = state
  if (target.kind === 'ai-row') {
    const { rows } = ai.match
    return (
      <PlaceSearchPanel
        initialQuery={initialQuery}
        searchAtOnce
        taken={takenForRow(rows, target.rowId, input)}
        selectedId={rows.find((row) => row.id === target.rowId)?.choice?.place.placeId ?? null}
        onChoose={(place, query) => ai.replace(target.rowId, place, query)}
      />
    )
  }

  const current = target.kind === 'origin' || target.kind === 'destination' ? input[target.kind] : null

  return (
    <PlaceSearchPanel
      initialQuery={initialQuery}
      hint="가고 싶은 곳의 이름으로 찾아보세요"
      taken={takenPlaceIds(input, target)}
      selectedId={current?.kind === 'kakao' ? current.placeId : null}
      onChoose={(place, query) => pickPlace(target, place, query)}
    >
      {target.kind === 'destination' ? (
        <button
          type="button"
          onClick={() =>
            patch((s) => ({ input: { ...s.input, destination: { kind: 'same-as-origin' } }, sheet: null }))
          }
          className={cn(
            btn.secondary,
            'justify-between text-left',
            input.destination.kind === 'same-as-origin' && 'bg-primary-soft',
          )}
        >
          출발지와 같음
          {input.destination.kind === 'same-as-origin' ? <SelectedMark /> : null}
        </button>
      ) : null}
    </PlaceSearchPanel>
  )
}
