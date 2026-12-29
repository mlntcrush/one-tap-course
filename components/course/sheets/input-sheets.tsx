'use client'

import { useEffect } from 'react'
import { CheckIcon, MinusIcon, PlusIcon } from 'lucide-react'
import { useApp, useDraft, useSheet, type Departure } from '../app-state'
import { btn } from '../bits'
import { Sheet } from '../sheet'
import {
  formatDuration,
  getPlace,
  PASTE_MAX,
  PIN_LABEL,
  placeLabel,
  STAY_MAX,
  STAY_MIN,
  STAY_STEP,
  type PinMode,
} from '@/lib/mock-data'
import { cn } from '@/lib/utils'

const PIN_ORDER: PinMode[] = ['none', 'first', 'last']
const PIN_OPTION_LABEL: Record<PinMode, string> = { none: '없음', first: '처음', last: '마지막' }

/* A-2 */
export function PlaceSettingsSheet() {
  const { open, sheet, close } = useSheet('place-settings')
  const { state, updateEntry } = useApp()
  const entry = state.places.find((e) => e.id === sheet?.entryId)
  const [draft, setDraft] = useDraft(open, () => ({
    stay: entry?.stayMinutes ?? 60,
    pin: sheet?.pin ?? entry?.pin ?? 'none',
    confirmed: false,
  }))

  const place = entry ? getPlace(entry.placeId) : undefined
  const holder =
    entry && draft.pin !== 'none' && draft.pin !== entry.pin
      ? state.places.find((e) => e.id !== entry.id && e.pin === draft.pin)
      : undefined
  const conflict = !!holder && !draft.confirmed
  const holderName = holder ? placeLabel(getPlace(holder.placeId)!) : ''
  const slot = draft.pin === 'last' ? '마지막' : '처음'

  return (
    <Sheet
      open={open}
      onClose={close}
      title={place ? placeLabel(place) : '장소 설정'}
      footer={
        <button
          type="button"
          className={cn(btn.primary, 'flex-1')}
          disabled={!entry || conflict}
          onClick={() => {
            if (entry) updateEntry(entry.id, draft.stay, draft.pin)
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
              disabled={draft.stay <= STAY_MIN}
              onClick={() => setDraft((d) => ({ ...d, stay: d.stay - STAY_STEP }))}
              className="flex size-12 items-center justify-center rounded-lg text-foreground hover:bg-muted disabled:text-muted-foreground disabled:opacity-50"
            >
              <MinusIcon className="size-5" aria-hidden="true" />
            </button>
            <output aria-live="polite" className="text-xl font-bold tabular-nums">
              {formatDuration(draft.stay)}
            </output>
            <button
              type="button"
              aria-label="30분 늘리기"
              disabled={draft.stay >= STAY_MAX}
              onClick={() => setDraft((d) => ({ ...d, stay: d.stay + STAY_STEP }))}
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

        {conflict ? (
          <div role="alert" className="flex flex-col gap-3 rounded-xl bg-muted p-4">
            <p className="text-base leading-relaxed font-semibold">
              {slot}은 한 곳만 고정할 수 있어요
            </p>
            <p className="text-sm text-muted-foreground">
              지금은 {holderName}이(가) {PIN_LABEL[draft.pin]}이에요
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
      </div>
    </Sheet>
  )
}

export function ChoiceOption({
  name,
  checked,
  label,
  onChange,
  className,
}: {
  name: string
  checked: boolean
  label: React.ReactNode
  onChange: () => void
  className?: string
}) {
  return (
    <label
      className={cn(
        'relative flex min-h-12 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 text-base font-semibold has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50',
        checked ? 'border-2 border-primary bg-primary-soft text-primary' : 'border-input text-foreground hover:bg-muted',
        className,
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} className="sr-only" />
      {checked ? <CheckIcon className="size-4 shrink-0" aria-hidden="true" /> : null}
      {label}
    </label>
  )
}

/* A-3 */
const HOURS = Array.from({ length: 24 }, (_, i) => i)
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5)

export function DepartureSheet() {
  const { open, close } = useSheet('departure')
  const { state, patch } = useApp()
  const [draft, setDraft] = useDraft<Departure>(open, () => state.departure)
  const hour = draft.mode === 'set' ? draft.hour : 13
  const minute = draft.mode === 'set' ? draft.minute : 0

  const selectClass =
    'h-12 w-full rounded-xl border border-input bg-background px-3 text-base tabular-nums outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30'

  return (
    <Sheet
      open={open}
      onClose={close}
      title="출발 시각"
      footer={
        <button
          type="button"
          className={cn(btn.primary, 'flex-1')}
          onClick={() => patch({ departure: draft, sheet: null })}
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
            onChange={() => setDraft({ mode: 'set', hour, minute })}
          />
        </fieldset>
        {draft.mode === 'set' ? (
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm text-muted-foreground">시</span>
              <select
                className={selectClass}
                value={hour}
                onChange={(e) => setDraft({ mode: 'set', hour: Number(e.target.value), minute })}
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
                onChange={(e) => setDraft({ mode: 'set', hour, minute: Number(e.target.value) })}
              >
                {MINUTES.map((m) => (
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
  const { open, sheet, close } = useSheet('paste')
  const { state, patch, openSheet } = useApp()
  const loading = open && !!sheet?.loading
  const text = state.pasteText

  useEffect(() => {
    if (!loading) return
    const t = window.setTimeout(() => openSheet({ type: 'ai-result', variant: 'default' }), 1500)
    return () => window.clearTimeout(t)
  }, [loading, openSheet])

  return (
    <Sheet
      open={open}
      onClose={close}
      title="글 붙여 넣기"
      footer={
        <button
          type="button"
          className={cn(btn.primary, 'flex-1')}
          disabled={loading || text.trim().length === 0}
          onClick={() => openSheet({ type: 'paste', loading: true })}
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
          value={text}
          maxLength={PASTE_MAX}
          disabled={loading}
          onChange={(e) => patch({ pasteText: e.target.value })}
          rows={7}
          placeholder="예: 경복궁 보고 익선동에서 밥 먹고, 마지막은 남산타워!"
          className="min-h-40 w-full resize-none rounded-xl border border-input bg-background px-3 py-3 text-base leading-relaxed outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:bg-muted disabled:text-muted-foreground"
        />
        <div className="flex items-center justify-between gap-2">
          <p aria-live="polite" className="text-sm font-medium text-primary">
            {loading ? '장소를 찾고 있어요' : ''}
          </p>
          <p id="paste-count" className="text-sm text-muted-foreground tabular-nums">
            {text.length.toLocaleString('ko-KR')} / {PASTE_MAX.toLocaleString('ko-KR')}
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
            onClick={() => openSheet({ type: 'search', target: 'place' })}
          >
            직접 검색하기
          </button>
        </>
      }
    />
  )
}
