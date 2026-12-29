'use client'

import { useState } from 'react'
import { useApp, useSheet } from '../app-state'
import { btn, PinBadge } from '../bits'
import { Sheet } from '../sheet'
import { ChoiceOption } from './input-sheets'
import { Checkbox } from '@/components/ui/checkbox'
import { rowNotes, selectionOf, takenForRow, type AiRow, type RowNote } from '@/lib/ai/candidates'
import { formatDuration } from '@/lib/course/format'
import { DEFAULT_STAY_MINUTES } from '@/lib/course/rules'
import { cn } from '@/lib/utils'

/* A-5 */
export function AiResultSheet() {
  const { open } = useSheet('ai-result')
  const { state, openSheet, ai } = useApp()
  const { rows, unmatched } = ai.match

  if (ai.status === 'search-unavailable') {
    return (
      <Sheet
        open={open}
        onClose={ai.cancel}
        title="지금은 장소를 찾을 수 없어요"
        description="AI가 찾은 이름은 그대로 있어요"
        footer={
          <button type="button" className={cn(btn.primary, 'flex-1')} onClick={() => void ai.retryMatch()}>
            다시 시도
          </button>
        }
      />
    )
  }

  if (ai.status === 'ready' && rows.length === 0) {
    return (
      <Sheet
        open={open}
        onClose={ai.cancel}
        title="글에서 넣을 수 있는 장소를 찾지 못했어요"
        footer={
          <>
            <button
              type="button"
              className={cn(btn.outline, 'flex-1')}
              onClick={() => openSheet({ type: 'paste' })}
            >
              글 고치기
            </button>
            <button
              type="button"
              className={cn(btn.primary, 'flex-1')}
              onClick={() => openSheet({ type: 'search', target: { kind: 'add' } })}
            >
              직접 검색하기
            </button>
          </>
        }
      >
        <Unmatched names={unmatched} />
      </Sheet>
    )
  }

  const notes = rowNotes(rows, state.input, ai.entryPlaces)
  const { selected, remaining, canAdd } = selectionOf(rows, state.input)

  return (
    <Sheet
      open={open}
      onClose={ai.cancel}
      title="AI가 찾은 장소"
      description="고른 장소만 목록에 넣어요"
      footer={
        <>
          <button type="button" className={cn(btn.outline, 'flex-1')} onClick={ai.cancel}>
            취소
          </button>
          <button
            type="button"
            className={cn(btn.primary, 'flex-1')}
            disabled={!canAdd || ai.status !== 'ready'}
            onClick={ai.add}
          >
            이대로 넣기
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        {selected.length > remaining ? (
          <p role="alert" className="rounded-xl bg-muted px-4 py-3 text-base font-semibold tabular-nums">
            {remaining}곳만 더 넣을 수 있어요 ({selected.length}곳 고름)
          </p>
        ) : (
          <p className="text-sm font-semibold text-muted-foreground tabular-nums">
            넣을 장소 {selected.length}곳
          </p>
        )}
        <ul className="flex flex-col divide-y divide-border border-y border-border">
          {rows.map((row) => (
            <Row key={row.id} row={row} note={notes.get(row.id)} />
          ))}
        </ul>
        <Unmatched names={unmatched} />
      </div>
    </Sheet>
  )
}

function Row({ row, note }: { row: AiRow; note?: RowNote }) {
  const { openSheet, ai } = useApp()
  const id = `ai-${row.id}`
  const place = row.choice?.place
  const taken = note?.taken ?? false

  return (
    <li className="flex flex-col gap-2 py-3">
      <label
        htmlFor={id}
        className={cn('flex items-start gap-3', taken ? 'cursor-not-allowed' : 'cursor-pointer')}
      >
        <Checkbox
          id={id}
          checked={row.checked && !taken}
          disabled={taken}
          onCheckedChange={(checked) => ai.updateRow(row.id, { checked })}
          className="size-6 rounded-md [&_svg]:size-4"
        />
        <span className={cn('flex min-w-0 flex-1 flex-col gap-0.5', taken && 'opacity-60')}>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-base font-semibold break-keep wrap-anywhere">{place?.name ?? row.name}</span>
            <PinBadge pin={row.pin} />
            {taken ? <span className="text-sm font-medium text-muted-foreground">이미 넣음</span> : null}
          </span>
          {place ? <span className="text-sm text-muted-foreground">주소: {place.address}</span> : null}
          {place && place.name !== row.name ? (
            <span className="text-sm text-muted-foreground wrap-anywhere">글에서 읽은 이름: {row.name}</span>
          ) : null}
          <span className="text-sm text-muted-foreground tabular-nums">
            머무는 시간 {formatDuration(row.stayMinutes ?? DEFAULT_STAY_MINUTES)}
            {row.stayMinutes === null ? ' (기본값)' : ''}
          </span>
          {note?.far ? <span className="text-sm font-medium">멀리 있는 곳이에요</span> : null}
        </span>
      </label>

      {row.sameNames.length > 0 && row.checked ? <SameNames row={row} /> : null}

      <button
        type="button"
        className={cn(btn.outline, 'ml-9 min-h-11 self-start text-sm')}
        aria-label={`${place?.name ?? row.name} 대신 다른 곳 고르기`}
        onClick={() =>
          openSheet({ type: 'search', target: { kind: 'ai-row', rowId: row.id }, query: row.name })
        }
      >
        다른 곳 고르기
      </button>
    </li>
  )
}

/** 이름이 똑같은 곳이 여럿이면 주소를 보고 고른다. PRD AI-3. */
function SameNames({ row }: { row: AiRow }) {
  const { state, ai } = useApp()
  const [more, setMore] = useState<'idle' | 'loading' | 'unavailable'>('idle')
  const taken = takenForRow(ai.match.rows, row.id, state.input)

  return (
    <fieldset className="ml-9 flex flex-col gap-2">
      <legend className="pb-2 text-base font-semibold">어느 곳인가요?</legend>
      {row.sameNames.map((place) => {
        const isTaken = taken.has(place.placeId)
        return (
          <ChoiceOption
            key={place.placeId}
            name={`same-name-${row.id}`}
            checked={row.choice?.place.placeId === place.placeId}
            disabled={isTaken}
            onChange={() => ai.choose(row.id, place, row.name)}
            className="justify-start py-2 text-left"
            label={
              <span className="text-sm font-medium">
                {place.address}
                {isTaken ? ' (이미 넣음)' : ''}
              </span>
            }
          />
        )
      })}
      {more === 'unavailable' ? (
        <p role="alert" className="text-sm font-semibold">
          지금은 장소를 찾을 수 없어요
        </p>
      ) : null}
      {row.nextPage !== null ? (
        <button
          type="button"
          className={cn(btn.outline, 'min-h-11 text-sm')}
          disabled={more === 'loading'}
          onClick={async () => {
            setMore('loading')
            setMore((await ai.showMore(row)) ? 'idle' : 'unavailable')
          }}
        >
          {more === 'loading' ? '찾고 있어요' : more === 'unavailable' ? '다시 시도' : '더 보기'}
        </button>
      ) : null}
    </fieldset>
  )
}

function Unmatched({ names }: { names: string[] }) {
  if (names.length === 0) return null
  return (
    <section aria-labelledby="ai-unmatched" className="flex flex-col gap-1">
      <h3 id="ai-unmatched" className="text-sm font-semibold text-muted-foreground tabular-nums">
        넣지 않은 장소 {names.length}곳
      </h3>
      {names.map((name) => (
        <p key={name} className="text-base wrap-anywhere">
          <span className="font-semibold">{name}</span>{' '}
          <span className="text-sm text-muted-foreground">카카오에서 찾지 못했어요</span>
        </p>
      ))}
    </section>
  )
}
