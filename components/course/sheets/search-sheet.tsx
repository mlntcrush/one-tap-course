'use client'

import { useApp, useSheet } from '../app-state'
import { PlaceSearchPanel, SelectedMark } from '../place-search'
import { Sheet } from '../sheet'
import { takenPlaceIds, type PickTarget } from '@/lib/places/edit-input'

const TITLES: Record<PickTarget['kind'], string> = {
  add: '장소 검색',
  replace: '장소 검색',
  origin: '출발지 고르기',
  destination: '목적지 고르기',
}

/* A-1 */
export function SearchSheet() {
  const { open, sheet, close } = useSheet('search')
  return (
    <Sheet open={open} onClose={close} title={TITLES[sheet?.target.kind ?? 'add']}>
      {sheet ? <SearchBody target={sheet.target} initialQuery={sheet.query ?? ''} /> : null}
    </Sheet>
  )
}

function SearchBody({ target, initialQuery }: { target: PickTarget; initialQuery: string }) {
  const { state, patch, pickPlace } = useApp()
  const { input } = state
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
          className="flex min-h-12 items-center justify-between rounded-xl border border-input px-4 text-left text-base font-semibold hover:bg-muted"
        >
          출발지와 같음
          {input.destination.kind === 'same-as-origin' ? <SelectedMark /> : null}
        </button>
      ) : null}
    </PlaceSearchPanel>
  )
}
