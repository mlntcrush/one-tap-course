import { browserStorage } from './browser-storage'
import { parseConfirmed, serializeConfirmed, type ConfirmedCourse } from './saved-course'

const CONFIRMED_KEY = 'course-confirmed'

type ConfirmedStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** 확정한 코스를 읽는다. 없거나 맞지 않으면 null이다. */
export function loadConfirmed(storage: ConfirmedStorage | null = browserStorage()): ConfirmedCourse | null {
  try {
    return parseConfirmed(storage?.getItem(CONFIRMED_KEY) ?? null)
  } catch {
    return null
  }
}

export function saveConfirmed(
  confirmed: ConfirmedCourse,
  storage: ConfirmedStorage | null = browserStorage(),
): void {
  try {
    storage?.setItem(CONFIRMED_KEY, serializeConfirmed(confirmed))
  } catch {
    // 새로고침하면 입력 화면으로 돌아갈 뿐이다
  }
}

export function clearConfirmed(storage: ConfirmedStorage | null = browserStorage()): void {
  try {
    storage?.removeItem(CONFIRMED_KEY)
  } catch {
    // 저장할 수 없는 브라우저면 지울 것도 없다
  }
}
