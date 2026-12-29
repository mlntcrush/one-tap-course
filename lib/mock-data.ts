// AI 화면 시안의 예시. 6단계에서 실제 결과로 바꾸고 지운다.

import type { PinMode } from './course/types'

export type Place = {
  id: string
  name: string
  branch?: string
  region: string
  address: string
}

export const PASTE_MAX = 1000

const PENDING = '주소 확인 예정'

const place = (id: string, name: string, region: string): Place => ({
  id,
  name,
  region,
  address: PENDING,
})

export const PLACES: Place[] = [
  place('gyeongbokgung', '경복궁', '종로, 중구'),
  place('ikseondong', '익선동', '종로, 중구'),
  place('namsan', '남산서울타워', '종로, 중구'),
  {
    id: 'kyobo-gwanghwamun',
    name: '교보문고',
    branch: '광화문점',
    region: '이름이 같은 곳',
    address: '광화문점 주소 확인 예정',
  },
  {
    id: 'kyobo-gangnam',
    name: '교보문고',
    branch: '강남점',
    region: '이름이 같은 곳',
    address: '강남점 주소 확인 예정',
  },
]

export function getPlace(id: string) {
  return PLACES.find((p) => p.id === id)
}

export function placeLabel(p: Place) {
  return p.branch ? `${p.name} ${p.branch}` : p.name
}

// AI paste result (A-5)
export type AiCandidate = {
  placeId: string
  stayMinutes: number
  stayIsDefault: boolean
  pin: PinMode
}

export const AI_CANDIDATES: AiCandidate[] = [
  { placeId: 'gyeongbokgung', stayMinutes: 60, stayIsDefault: true, pin: 'none' },
  { placeId: 'ikseondong', stayMinutes: 90, stayIsDefault: false, pin: 'none' },
  { placeId: 'namsan', stayMinutes: 60, stayIsDefault: true, pin: 'last' },
]

export const AI_UNMATCHED = ['한라산']
export const AI_AMBIGUOUS = {
  name: '교보문고',
  options: ['kyobo-gwanghwamun', 'kyobo-gangnam'],
}
