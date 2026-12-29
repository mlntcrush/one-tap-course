import type { CourseInput } from '../course/types'
import { parseCourseInput, serializeCourseInput } from './saved-course'

const DRAFT_KEY = 'course-draft'

type DraftStorage = Pick<Storage, 'getItem' | 'setItem'>

/** 저장된 입력을 읽는다. 없거나 맞지 않으면 null이다. */
export function loadDraft(storage: DraftStorage | null = browserStorage()): CourseInput | null {
  try {
    return parseCourseInput(storage?.getItem(DRAFT_KEY) ?? null)
  } catch {
    return null
  }
}

/** 저장할 수 없어도(사생활 보호 모드, 가득 참) 화면은 계속 쓸 수 있어야 한다. */
export function saveDraft(input: CourseInput, storage: DraftStorage | null = browserStorage()): void {
  try {
    storage?.setItem(DRAFT_KEY, serializeCourseInput(input))
  } catch {
    // 새로고침하면 넣은 내용이 사라질 뿐이다
  }
}

function browserStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}
