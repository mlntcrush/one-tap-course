'use client'

import { CheckIcon, MinusIcon, PlusIcon } from 'lucide-react'
import { useApp, useDraft, useSheet } from '../app-state'
import { btn } from '../bits'
import { Sheet } from '../sheet'
import { Checkbox } from '@/components/ui/checkbox'
import { isValidText, MAX_TEXT_LENGTH } from '@/lib/ai/schema'
import { formatDuration } from '@/lib/course/format'
import {
  DEFAULT_STAY_MINUTES,
  MAX_STAY_MINUTES,
  MIN_STAY_MINUTES,
  STAY_STEP_MINUTES,
} from '@/lib/course/rules'
import type { CourseInput, PinMode } from '@/lib/course/types'
import { withRo } from '@/lib/korean'
import type { EntrySettings } from '@/lib/places/edit-input'
import { displayName, placeOf } from '@/lib/places/resolve'
import { cn } from '@/lib/utils'

const PIN_ORDER: PinMode[] = ['none', 'first', 'last']
const PIN_OPTION_LABEL: Record<PinMode, string> = { none: '없음', first: '처음', last: '마지막' }

/* A-2 */
export function PlaceSettingsSheet() {
  const { open, sheet, close } = useSheet('place-settings')
  const { state, updateSettings } = useApp()
  const { entries } = state.input
  const entry = entries.find((e) => e.ref.placeId === sheet?.placeId)
  const [draft, setDraft] = useDraft<EntrySettings & { confirmed: boolean }>(open, () => ({
    stayMinutes: entry?.stayMinutes ?? DEFAULT_STAY_MINUTES,
    pin: entry?.pin ?? 'none',
    hardByTransit: entry?.hardByTransit ?? false,
    confirmed: false,
  }))

  const name = entry ? displayName(entry.ref, state.places) : '장소 설정'
  const address = entry && placeOf(entry.ref, state.places)?.address
  const holder =
    entry && draft.pin !== 'none'
      ? entries.find((e) => e !== entry && e.pin === draft.pin)
      : undefined
  const conflict = !!holder && !draft.confirmed

  return (
    <Sheet
      open={open}
      onClose={close}
      title={name}
      description={address ? `주소: ${address}` : undefined}
      footer={
        <button
          type="button"
          className={cn(btn.primary, 'flex-1')}
          disabled={!entry || conflict}
          onClick={() => {
            const { confirmed: _, ...settings } = draft
            if (entry) updateSettings(entry.ref.placeId, settings)
            close()
          }}
        >
          완료
        </button>
      }
    >
      <div className="flex flex-col gap-6">
        <section aria-labelledby="stay-label" className="flex flex-col gap-2">
          <h3 id="stay-label" className="text-base font-semibold">
            머무는 시간
          </h3>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-input p-1">
            <button
              type="button"
              aria-label="30분 줄이기"
              disabled={draft.stayMinutes <= MIN_STAY_MINUTES}
              onClick={() => setDraft((d) => ({ ...d, stayMinutes: d.stayMinutes - STAY_STEP_MINUTES }))}
              className="flex size-12 items-center justify-center rounded-lg text-foreground hover:bg-muted disabled:text-muted-foreground disabled:opacity-50"
            >
              <MinusIcon className="size-5" aria-hidden="true" />
            </button>
            <output aria-live="polite" className="text-xl font-bold tabular-nums">
              {formatDuration(draft.stayMinutes)}
            </output>
            <button
              type="button"
              aria-label="30분 늘리기"
              disabled={draft.stayMinutes >= MAX_STAY_MINUTES}
              onClick={() => setDraft((d) => ({ ...d, stayMinutes: d.stayMinutes + STAY_STEP_MINUTES }))}
              className="flex size-12 items-center justify-center rounded-lg text-foreground hover:bg-muted disabled:text-muted-foreground disabled:opacity-50"
            >
              <PlusIcon className="size-5" aria-hidden="true" />
            </button>
          </div>
          <p className="text-sm text-muted-foreground">30분부터 8시간까지 30분씩 바꿀 수 있어요</p>
        </section>

        <fieldset className="flex flex-col gap-2">
          <legend className="pb-2 text-base font-semibold">순서 고정</legend>
          <div className="grid grid-cols-3 gap-2">
            {PIN_ORDER.map((pin) => (
              <ChoiceOption
                key={pin}
                name="pin"
                checked={draft.pin === pin}
                label={PIN_OPTION_LABEL[pin]}
                onChange={() => setDraft((d) => ({ ...d, pin, confirmed: false }))}
              />
            ))}
          </div>
        </fieldset>

        {conflict && holder ? (
          <div role="alert" className="flex flex-col gap-3 rounded-xl bg-muted p-4">
            <p className="text-base leading-relaxed font-semibold">
              {PIN_OPTION_LABEL[draft.pin]}은 한 곳만 고정할 수 있어요
            </p>
            <p className="text-base leading-relaxed">
              {displayName(holder.ref, state.places)} 대신 {withRo(name)} 바꿀까요?
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className={btn.primary}
                onClick={() => setDraft((d) => ({ ...d, confirmed: true }))}
              >
                바꾸기
              </button>
              <button
                type="button"
                className={btn.outline}
                onClick={() => setDraft((d) => ({ ...d, pin: entry?.pin ?? 'none' }))}
              >
                그대로 두기
              </button>
            </div>
          </div>
        ) : null}

        <section aria-labelledby="way-label" className="flex flex-col gap-1">
          <h3 id="way-label" className="text-base font-semibold">
            가는 방법
          </h3>
          <label htmlFor="hard-by-transit" className="flex min-h-12 cursor-pointer items-center gap-3">
            <Checkbox
              id="hard-by-transit"
              checked={draft.hardByTransit}
              onCheckedChange={(hardByTransit) => setDraft((d) => ({ ...d, hardByTransit }))}
              className="size-6 rounded-md [&_svg]:size-4"
            />
            <span className="text-base">대중교통으로 가기 어려운 곳</span>
          </label>
        </section>
      </div>
    </Sheet>
  )
}

export function ChoiceOption({
  name,
  checked,
  label,
  onChange,
  disabled = false,
  className,
}: {
  name: string
  checked: boolean
  label: React.ReactNode
  onChange: () => void
  disabled?: boolean
  className?: string
}) {
  return (
    <label
      className={cn(
        'relative flex min-h-12 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 text-base font-semibold has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50',
        checked ? 'border-2 border-primary bg-primary-soft text-primary' : 'border-input text-foreground hover:bg-muted',
        disabled && 'cursor-not-allowed opacity-50 hover:bg-transparent',
        className,
      )}
    >
      <input type="radio" name={name} checked={checked} disabled={disabled} onChange={onChange} className="sr-only" />
      {checked ? <CheckIcon className="size-4 shrink-0" aria-hidden="true" /> : null}
      {label}
    </label>
  )
}

/* A-3 */
const HOURS = Array.from({ length: 24 }, (_, i) => i)
const FIVE_MINUTES = Array.from({ length: 12 }, (_, i) => i * 5)

const DEFAULT_SET_MINUTE = 13 * 60

export function DepartureSheet() {
  const { open, close } = useSheet('departure')
  const { state, patch } = useApp()
  const [draft, setDraft] = useDraft<CourseInput['departure']>(open, () => state.input.departure)
  const minuteOfDay = draft.mode === 'set' ? draft.minuteOfDay : DEFAULT_SET_MINUTE
  const hour = Math.floor(minuteOfDay / 60)
  const minute = minuteOfDay % 60
  // 확정하면서 고정된 시각은 5분 단위가 아닐 수 있다. PRD CF-3.
  const { departure } = state.input
  const minutes = [
    ...new Set([...FIVE_MINUTES, ...(departure.mode === 'set' ? [departure.minuteOfDay % 60] : [])]),
  ].sort((a, b) => a - b)
  const setTime = (h: number, m: number) => setDraft({ mode: 'set', minuteOfDay: h * 60 + m })

  const selectClass =
    'h-12 w-full rounded-xl border border-input bg-background px-3 text-base tabular-nums outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30'

  return (
    <Sheet
      open={open}
      onClose={close}
      title="언제 출발하나요?"
      footer={
        <button
          type="button"
          className={cn(btn.primary, 'flex-1')}
          onClick={() => patch((s) => ({ input: { ...s.input, departure: draft }, sheet: null }))}
        >
          완료
        </button>
      }
    >
      <div className="flex flex-col gap-4">
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="sr-only">출발 시각 정하는 방법</legend>
          <ChoiceOption
            name="departure"
            checked={draft.mode === 'now'}
            label="지금"
            onChange={() => setDraft({ mode: 'now' })}
          />
          <ChoiceOption
            name="departure"
            checked={draft.mode === 'set'}
            label="시각 정하기"
            onChange={() => setTime(hour, minute)}
          />
        </fieldset>
        {draft.mode === 'set' ? (
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm text-muted-foreground">시</span>
              <select
                className={selectClass}
                value={hour}
                onChange={(e) => setTime(Number(e.target.value), minute)}
              >
                {HOURS.map((h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}시
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm text-muted-foreground">분</span>
              <select
                className={selectClass}
                value={minute}
                onChange={(e) => setTime(hour, Number(e.target.value))}
              >
                {minutes.map((m) => (
                  <option key={m} value={m}>
                    {String(m).padStart(2, '0')}분
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : null}
      </div>
    </Sheet>
  )
}

/* A-4 */
export function PasteSheet() {
  const { open } = useSheet('paste')
  const { state, patch, ai } = useApp()
  const loading = open && ai.status === 'loading'
  const text = state.pasteText
  const tooLong = text.length > MAX_TEXT_LENGTH
  const count = (n: number) => n.toLocaleString('ko-KR')

  return (
    <Sheet
      open={open}
      onClose={ai.cancel}
      title="글 붙여 넣어 장소 넣기"
      footer={
        <button
          type="button"
          className={cn(btn.primary, 'flex-1')}
          disabled={loading || !isValidText(text)}
          onClick={() => void ai.start()}
        >
          {loading ? '장소를 찾고 있어요' : '장소 찾기'}
        </button>
      }
    >
      <div className="flex flex-col gap-2">
        <p id="paste-notice" className="rounded-xl bg-muted px-4 py-3 text-sm leading-relaxed text-foreground">
          이름, 연락처, 집 주소는 빼고 장소 이야기만 붙여 넣어 주세요. 내용은 구글 AI로 전송돼요
        </p>
        <label htmlFor="paste-text" className="sr-only">
          붙여 넣을 글
        </label>
        <textarea
          id="paste-text"
          aria-describedby="paste-notice paste-count"
          aria-invalid={tooLong}
          value={text}
          disabled={loading}
          onChange={(e) => patch({ pasteText: e.target.value })}
          rows={7}
          placeholder="예: 경복궁 보고 익선동에서 밥 먹고, 마지막은 남산타워!"
          className="min-h-40 w-full resize-none rounded-xl border border-input bg-background px-3 py-3 text-base leading-relaxed outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:bg-muted disabled:text-muted-foreground aria-invalid:border-destructive"
        />
        <div className="flex items-center justify-between gap-2">
          <p aria-live="polite" className="text-sm font-medium text-destructive">
            {tooLong ? `${count(text.length - MAX_TEXT_LENGTH)}자 줄여 주세요` : ''}
          </p>
          <p
            id="paste-count"
            className={cn(
              'text-sm tabular-nums',
              tooLong ? 'font-bold text-destructive' : 'text-muted-foreground',
            )}
          >
            {count(text.length)} / {count(MAX_TEXT_LENGTH)}
          </p>
        </div>
      </div>
    </Sheet>
  )
}

/* A-6 */
export function AiUnavailableSheet() {
  const { open, close } = useSheet('ai-unavailable')
  const { openSheet } = useApp()
  return (
    <Sheet
      open={open}
      onClose={close}
      title="지금은 AI를 쓸 수 없어요"
      description="장소를 직접 검색해 주세요"
      footer={
        <>
          <button type="button" className={cn(btn.outline, 'flex-1')} onClick={close}>
            닫기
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
    />
  )
}
