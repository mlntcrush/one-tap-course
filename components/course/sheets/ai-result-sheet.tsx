'use client'

import { useApp, useDraft, useSheet } from '../app-state'
import { btn, PinBadge } from '../bits'
import { Sheet } from '../sheet'
import { ChoiceOption } from './input-sheets'
import { Checkbox } from '@/components/ui/checkbox'
import {
  AI_AMBIGUOUS,
  AI_CANDIDATES,
  AI_UNMATCHED,
  formatDuration,
  getPlace,
  MAX_PLACES,
  placeLabel,
} from '@/lib/mock-data'
import { cn } from '@/lib/utils'

export function AiResultSheet() {
  const { open, sheet, close } = useSheet('ai-result')
  const { state, openSheet, addPlace } = useApp()
  const variant = sheet?.variant ?? 'default'
  const [checked, setChecked] = useDraft<string[]>(open, () => AI_CANDIDATES.map((c) => c.placeId))
  const [ambiguousPick, setAmbiguousPick] = useDraft<string | null>(open, () => null)

  if (variant === 'empty') {
    return (
      <Sheet
        open={open}
        onClose={close}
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
              onClick={() => openSheet({ type: 'search', target: 'place' })}
            >
              직접 검색하기
            </button>
          </>
        }
      />
    )
  }

  const ambiguous = variant === 'ambiguous'
  const selectedCount = checked.length + (ambiguous && ambiguousPick ? 1 : 0)
  const remaining = Math.max(0, MAX_PLACES - state.places.length)
  const over = selectedCount > remaining
  const disabled = selectedCount === 0 || over || (ambiguous && !ambiguousPick)

  const toggle = (id: string, on: boolean) =>
    setChecked((list) => (on ? [...list, id] : list.filter((x) => x !== id)))

  return (
    <Sheet
      open={open}
      onClose={close}
      title="찾은 장소를 확인해 주세요"
      description="고른 장소만 목록에 넣어요"
      footer={
        <>
          <button type="button" className={cn(btn.outline, 'flex-1')} onClick={close}>
            취소
          </button>
          <button
            type="button"
            className={cn(btn.primary, 'flex-1')}
            disabled={disabled}
            onClick={() => {
              AI_CANDIDATES.filter((c) => checked.includes(c.placeId)).forEach((c) =>
                addPlace(c.placeId, c.stayMinutes, c.pin),
              )
              if (ambiguous && ambiguousPick) addPlace(ambiguousPick)
              close()
            }}
          >
            이대로 넣기
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        {over ? (
          <p role="alert" className="rounded-xl bg-muted px-4 py-3 text-base font-semibold">
            {remaining}곳만 더 넣을 수 있어요
            <span className="block text-sm font-normal text-muted-foreground tabular-nums">
              지금 {selectedCount}곳을 골랐어요
            </span>
          </p>
        ) : null}

        <ul className="flex flex-col divide-y divide-border border-y border-border">
          {AI_CANDIDATES.map((c) => {
            const p = getPlace(c.placeId)!
            const id = `ai-${c.placeId}`
            const isOn = checked.includes(c.placeId)
            return (
              <li key={c.placeId}>
                <label htmlFor={id} className="flex min-h-16 cursor-pointer items-center gap-3 py-2">
                  <Checkbox
                    id={id}
                    checked={isOn}
                    onCheckedChange={(v) => toggle(c.placeId, v)}
                    className="size-6 rounded-md [&_svg]:size-4"
                  />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-base font-semibold">{placeLabel(p)}</span>
                      <PinBadge pin={c.pin} />
                    </span>
                    <span className="text-sm text-muted-foreground tabular-nums">
                      머무는 시간 {formatDuration(c.stayMinutes)}
                      {c.stayIsDefault ? ' (기본값)' : ''}
                    </span>
                  </span>
                </label>
              </li>
            )
          })}
        </ul>

        {ambiguous ? (
          <fieldset className="flex flex-col gap-2">
            <legend className="pb-2 text-base font-semibold">{AI_AMBIGUOUS.name}, 어느 곳인가요?</legend>
            {AI_AMBIGUOUS.options.map((id) => {
              const p = getPlace(id)!
              return (
                <ChoiceOption
                  key={id}
                  name="ambiguous"
                  checked={ambiguousPick === id}
                  onChange={() => setAmbiguousPick(id)}
                  className="justify-start py-2"
                  label={
                    <span className="flex flex-col text-left">
                      <span>{placeLabel(p)}</span>
                      <span className="text-sm font-normal text-muted-foreground">{p.address}</span>
                    </span>
                  }
                />
              )
            })}
          </fieldset>
        ) : null}

        <section aria-label="넣을 수 없는 장소" className="flex flex-col gap-1">
          <h3 className="text-sm font-semibold text-muted-foreground">넣을 수 없는 장소</h3>
          {AI_UNMATCHED.map((name) => (
            <p key={name} className="text-base">
              <span className="font-semibold">{name}</span>
              <span className="text-muted-foreground">: 샘플에 없는 장소예요</span>
            </p>
          ))}
        </section>
      </div>
    </Sheet>
  )
}
