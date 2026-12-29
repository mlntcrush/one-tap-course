const HANGUL_START = 0xac00
const HANGUL_END = 0xd7a3
const FINALS = 28
const FINAL_RIEUL = 8

/** "으로"나 "로"를 붙인다. 한글로 끝나지 않으면 읽는 법을 알 수 없어 "(으)로"를 쓴다. */
export function withRo(name: string): string {
  const code = name.charCodeAt(name.length - 1)
  if (!(code >= HANGUL_START && code <= HANGUL_END)) return `${name}(으)로`
  const final = (code - HANGUL_START) % FINALS
  return final === 0 || final === FINAL_RIEUL ? `${name}로` : `${name}으로`
}
