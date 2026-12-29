// All sample data for the design draft lives here so it can be swapped for real logic later.

export type Place = {
  id: string
  name: string
  branch?: string
  region: string
  address: string
}

export type PinMode = 'none' | 'first' | 'last'

export type PlaceEntry = {
  id: string
  placeId: string
  stayMinutes: number
  pin: PinMode
}

export type LegMode = 'transit' | 'walk' | 'taxi'

export type Leg = {
  mode: LegMode
  minutes: number
  walkMinutes: number
  warning?: 'last-train'
}

export type StopKind = 'origin' | 'place' | 'end' | 'current'

export type Stop = {
  kind: StopKind
  name: string
  arrive: string
  leave?: string
  pin?: PinMode
  mapKey?: string
}

export type CourseId = 'fast' | 'less-walk' | 'mine' | 'night' | 'replanned'

export type Course = {
  id: CourseId
  label: string
  start: string
  end: string
  moveMinutes: number
  walkMinutes: number
  stayMinutes: number
  stops: Stop[]
  legs: Leg[]
  showMap: boolean
  note?: string
}

export const MAX_PLACES = 7
export const STAY_MIN = 30
export const STAY_MAX = 480
export const STAY_STEP = 30
export const DEFAULT_STAY = 60
export const PASTE_MAX = 1000
export const SHARE_PATH = '/c/sample'
export const SHARE_FIXED_DEPARTURE = '13:20'

export const REGIONS = [
  '역',
  '종로, 중구',
  '마포, 영등포',
  '용산, 성동',
  '강남, 송파',
  '이름이 같은 곳',
] as const

const PENDING = '주소 확인 예정'

const place = (id: string, name: string, region: string): Place => ({
  id,
  name,
  region,
  address: PENDING,
})

export const PLACES: Place[] = [
  place('seoul-station', '서울역', '역'),
  place('gangnam-station', '강남역', '역'),
  place('hongik-station', '홍대입구역', '역'),
  place('gyeongbokgung', '경복궁', '종로, 중구'),
  place('bukchon', '북촌한옥마을', '종로, 중구'),
  place('insadong', '인사동', '종로, 중구'),
  place('ikseondong', '익선동', '종로, 중구'),
  place('gwangjang', '광장시장', '종로, 중구'),
  place('ddp', '동대문디자인플라자', '종로, 중구'),
  place('myeongdong', '명동', '종로, 중구'),
  place('namsan', '남산서울타워', '종로, 중구'),
  place('yeonnam', '연남동', '마포, 영등포'),
  place('mangwon', '망원시장', '마포, 영등포'),
  place('yeouido', '여의도한강공원', '마포, 영등포'),
  place('hyundai', '더현대 서울', '마포, 영등포'),
  place('itaewon', '이태원', '용산, 성동'),
  place('museum', '국립중앙박물관', '용산, 성동'),
  place('seoulforest', '서울숲', '용산, 성동'),
  place('seongsu', '성수동 카페거리', '용산, 성동'),
  place('coex', '코엑스', '강남, 송파'),
  place('lotteworld', '롯데월드타워', '강남, 송파'),
  place('seokchon', '석촌호수', '강남, 송파'),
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

export const DEFAULT_ORIGIN = 'seoul-station'
export const SAME_AS_ORIGIN = 'same'

export const PRESET_FOUR: PlaceEntry[] = [
  { id: 'e1', placeId: 'gyeongbokgung', stayMinutes: 60, pin: 'none' },
  { id: 'e2', placeId: 'ikseondong', stayMinutes: 90, pin: 'none' },
  { id: 'e3', placeId: 'bukchon', stayMinutes: 60, pin: 'none' },
  { id: 'e4', placeId: 'namsan', stayMinutes: 60, pin: 'last' },
]

export const PRESET_SEVEN: PlaceEntry[] = [
  ...PRESET_FOUR,
  { id: 'e5', placeId: 'insadong', stayMinutes: 60, pin: 'none' },
  { id: 'e6', placeId: 'gwangjang', stayMinutes: 60, pin: 'none' },
  { id: 'e7', placeId: 'myeongdong', stayMinutes: 60, pin: 'none' },
]

export const PRESET_FIVE_OTHERS: PlaceEntry[] = [
  { id: 'f1', placeId: 'insadong', stayMinutes: 60, pin: 'none' },
  { id: 'f2', placeId: 'gwangjang', stayMinutes: 60, pin: 'none' },
  { id: 'f3', placeId: 'myeongdong', stayMinutes: 60, pin: 'none' },
  { id: 'f4', placeId: 'seoulforest', stayMinutes: 60, pin: 'none' },
  { id: 'f5', placeId: 'coex', stayMinutes: 60, pin: 'none' },
]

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

// Map coordinates (x%, y%)
export const MAP_POINTS: Record<string, { x: number; y: number }> = {
  'seoul-station': { x: 15, y: 80 },
  gyeongbokgung: { x: 38, y: 19 },
  bukchon: { x: 61, y: 12 },
  ikseondong: { x: 85, y: 32 },
  namsan: { x: 80, y: 88 },
  current: { x: 61, y: 12 },
}

const T = (minutes: number): Leg => ({ mode: 'transit', minutes, walkMinutes: 6 })
const W = (minutes: number): Leg => ({ mode: 'walk', minutes, walkMinutes: minutes })
const X = (minutes: number): Leg => ({ mode: 'taxi', minutes, walkMinutes: 0 })

const origin = (time: string): Stop => ({
  kind: 'origin',
  name: '서울역',
  arrive: time,
  mapKey: 'seoul-station',
})
const end = (time: string, name = '서울역', mapKey = 'seoul-station'): Stop => ({
  kind: 'end',
  name,
  arrive: time,
  mapKey,
})
const stop = (
  name: string,
  arrive: string,
  leave: string,
  mapKey?: string,
  pin: PinMode = 'none',
): Stop => ({ kind: 'place', name, arrive, leave, mapKey, pin })

export const COURSES: Record<CourseId, Course> = {
  fast: {
    id: 'fast',
    label: '빠른 코스',
    start: '13:00',
    end: '18:47',
    moveMinutes: 77,
    walkMinutes: 36,
    stayMinutes: 270,
    showMap: true,
    stops: [
      origin('13:00'),
      stop('경복궁', '13:19', '14:19', 'gyeongbokgung'),
      stop('북촌한옥마을', '14:31', '15:31', 'bukchon'),
      stop('익선동', '15:44', '17:14', 'ikseondong'),
      stop('남산서울타워', '17:32', '18:32', 'namsan', 'last'),
      end('18:47'),
    ],
    legs: [T(19), W(12), T(13), T(18), T(15)],
  },
  'less-walk': {
    id: 'less-walk',
    label: '덜 걷는 코스',
    start: '13:00',
    end: '18:52',
    moveMinutes: 82,
    walkMinutes: 30,
    stayMinutes: 270,
    showMap: true,
    stops: [
      origin('13:00'),
      stop('경복궁', '13:19', '14:19', 'gyeongbokgung'),
      stop('익선동', '14:33', '16:03', 'ikseondong'),
      stop('북촌한옥마을', '16:16', '17:16', 'bukchon'),
      stop('남산서울타워', '17:37', '18:37', 'namsan', 'last'),
      end('18:52'),
    ],
    legs: [T(19), T(14), T(13), T(21), T(15)],
  },
  mine: {
    id: 'mine',
    label: '내 순서',
    start: '13:00',
    end: '18:49',
    moveMinutes: 79,
    walkMinutes: 36,
    stayMinutes: 270,
    showMap: true,
    note: '빠른 코스보다 2분 더 걸려요',
    stops: [
      origin('13:00'),
      stop('북촌한옥마을', '13:20', '14:20', 'bukchon'),
      stop('경복궁', '14:32', '15:32', 'gyeongbokgung'),
      stop('익선동', '15:46', '17:16', 'ikseondong'),
      stop('남산서울타워', '17:34', '18:34', 'namsan', 'last'),
      end('18:49'),
    ],
    legs: [T(20), W(12), T(14), T(18), T(15)],
  },
  night: {
    id: 'night',
    label: '밤 코스',
    start: '20:00',
    end: '23:37',
    moveMinutes: 67,
    walkMinutes: 6,
    stayMinutes: 150,
    showMap: false,
    stops: [
      origin('20:00'),
      stop('국립중앙박물관', '20:21', '21:21', undefined, 'first'),
      stop('이태원', '21:36', '23:06'),
      end('23:37', '홍대입구역', undefined),
    ],
    legs: [X(21), X(15), { ...T(31), warning: 'last-train' }],
  },
  replanned: {
    id: 'replanned',
    label: '다시 짠 코스',
    start: '15:40',
    end: '18:56',
    moveMinutes: 46,
    walkMinutes: 18,
    stayMinutes: 150,
    showMap: true,
    stops: [
      { kind: 'current', name: '현재 위치', arrive: '15:40', mapKey: 'current' },
      stop('익선동', '15:53', '17:23', 'ikseondong'),
      stop('남산서울타워', '17:41', '18:41', 'namsan', 'last'),
      end('18:56'),
    ],
    legs: [T(13), T(18), T(15)],
  },
}

// Reorder sheet (B-2)
export const REORDER_START = [
  { id: 'gyeongbokgung', name: '경복궁', pin: 'none' as PinMode },
  { id: 'bukchon', name: '북촌한옥마을', pin: 'none' as PinMode },
  { id: 'ikseondong', name: '익선동', pin: 'none' as PinMode },
  { id: 'namsan', name: '남산서울타워', pin: 'last' as PinMode },
]

// Visited check (B-4)
export const VISITED_DEFAULT = ['gyeongbokgung', 'bukchon']

export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}분`
  if (m === 0) return `${h}시간`
  return `${h}시간 ${m}분`
}

export const LEG_LABEL: Record<LegMode, string> = {
  transit: '대중교통',
  walk: '도보',
  taxi: '택시 권장',
}

export const PIN_LABEL: Record<PinMode, string> = {
  none: '없음',
  first: '처음 고정',
  last: '마지막 고정',
}
