/** 저장소를 쓸 수 없는 브라우저(사생활 보호 모드 등)에서는 null이다. */
export function browserStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}
