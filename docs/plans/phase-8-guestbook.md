# 8단계 상세 계획: 방명록 (DB)

작성일: 2026-12-30

**목표:** 로그인 없이 누구나 이름을 적지 않고 글을 남기고, 다른 사람이 남긴 글을 볼 수 있다.

**방법:** `/guestbook` 화면이 서버 함수(`/api/guestbook`)를 부르고, 서버 함수만 Neon(Postgres)에 접속한다. 코스 짜기와는 코드와 데이터를 나누어, DB가 멈춰도 코스 짜기는 그대로 된다.

정해진 것(2026-12-30, 사용자): DB는 Neon을 쓴다. 이름을 받지 않는다. PRD의 "DB는 쓰지 않는다"(D2)를 "DB는 방명록에만 쓴다"로 바꾼다.

처음에는 미국 동부(`iad1`)에 만들었다가 같은 날 비어 있을 때 싱가포르로 옮겼다. 개발한 PC에서 한 번 오가는 시간은 미국 동부 194ms, 싱가포르 70ms였다. AI 서버 함수도 함께 옮겨진다.

## 만들 것

| 번호 | 요구사항 | 상태 |
| --- | --- | --- |
| GB-1 | 로그인과 이름 없이 글을 남긴다. 받는 것은 글 하나뿐이다 | 확정 |
| GB-2 | 글은 앞뒤 빈칸을 뺀 1~200자다. 화면과 서버에서 모두 검사하고, DB에도 같은 제한을 둔다 | 제안 |
| GB-3 | 최신 글부터 50개를 글과 남긴 시각(한국 시각)만 보여준다 | 제안 |
| GB-4 | 쓰는 칸 위에 "누구나 볼 수 있고 직접 지울 수 없어요. 이름, 연락처는 쓰지 말아 주세요"를 항상 보여준다 | 제안 |
| GB-5 | 글은 글자로만 보여준다. 주소를 적어도 눌리지 않고, HTML을 적어도 그대로 보인다 | 제안 |
| GB-6 | 한 사람이 몰아서 쓰는 것은 접속 IP로 막는다(10분에 10번). IP는 DB에 저장하지 않는다 | 제안 |
| GB-7 | DB에 연결할 수 없으면 "지금은 방명록을 열 수 없어요"와 "다시 시도"를 보여준다. 쓰던 글은 지우지 않는다 | 제안 |
| GB-8 | 운영자가 Neon 콘솔에서 글을 지운다. 관리 화면은 만들지 않는다 | 제안 |
| GB-9 | 글을 남기면 게시판으로 이동하고, 남긴 글이 맨 위에 "방금 남긴 글"과 함께 보인다. 남기지 못하면 글쓰기 화면에 머문다 (첫 배포 뒤 사용자가 정함) | 확정 |

**만들지 않는 것:** 이름, 비밀번호, 답글, 수정, 좋아요, 사진, 더 보기, 욕설 자동 차단, 관리 화면.

## DB

표는 하나다. `db/schema.sql`에 두고 한 번 실행한다. 다시 실행해도 안전하다.

```sql
create table if not exists guestbook_entries (
  id integer generated always as identity primary key,
  message text not null check (char_length(message) between 1 and 200),
  created_at timestamptz not null default now()
);
```

- 목록은 `order by id desc limit 50`이다. 기본 키를 거꾸로 읽으므로 인덱스를 더 만들지 않는다.
- 자바스크립트의 글자 수는 이모지를 2자 이상으로 세어 DB보다 크거나 같다. 그래서 화면을 통과한 글이 DB에서 길이로 거절되지 않는다.

| 설정 | 값 | 이유 |
| --- | --- | --- |
| 요금제 | `free_v3` (Free) | 저장 1GB, 한 달 100 CU시간. 넘으면 요금이 나오는 대신 멈춘다 ([문서](https://neon.com/docs/introduction/plans)) |
| 지역 | `sin1` (싱가포르) | 서울이 없는 Neon에서 가장 가깝다. 서버 함수도 `vercel.json`의 `regions`로 `sin1`에 둔다. 둘이 떨어지면 느려진다. Neon은 만든 뒤에 지역을 바꿀 수 없다 ([문서](https://neon.com/docs/introduction/regions)) |
| 로그인 기능 | 끔 (`auth=false`) | 기본값이 켜짐이다. 쓰지 않는다 |
| 연결할 환경 | Production, Development | Preview에는 카카오 키도 없어 지금도 쓰지 않는다 |
| 환경 설정 이름 | `DATABASE_URL` | `NEXT_PUBLIC_`을 붙이지 않는다. 붙이면 브라우저에 드러난다 |

## 의존하는 가정

| 번호 | 가정 | 깨졌다는 신호 | 깨지면 |
| --- | --- | --- | --- |
| G1 | Neon 무료 DB를 카드 없이 Vercel에 연결할 수 있다 (하중) | 연결할 때 결제를 요구함 | 멈추고 사용자에게 묻는다 |
| G2 | 5분 쉬던 DB가 화면이 기다리는 10초 안에 깨어난다 (하중) | 쉬고 난 첫 접속에서 GB-7이 나옴 | 기다리는 시간을 늘리고 보고한다 |
| G5 | 싱가포르로 옮긴 AI 서버 함수도 전처럼 답한다. [구글 문서](https://ai.google.dev/gemini-api/docs/available-regions)의 지원 지역에 싱가포르가 있다 | 배포한 뒤 AI 키를 넣었는데 503이 나옴 | AI 함수만 `iad1`로 되돌릴 수 있는지 보고, 안 되면 사용자에게 묻는다 |
| G3 | Vercel 호출 제한 규칙 하나를 AI와 방명록이 함께 쓸 수 있다. 무료 요금제는 프로젝트마다 하나다 ([문서](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)) | 규칙을 바꾼 뒤 11번째 글이 막히지 않거나, AI 제한이 풀림 | 원래 규칙으로 되돌리고 배포하지 않는다 |
| G4 | 방명록에 다녀와도 입력하던 코스가 남아 있다 | 돌아왔을 때 장소가 비어 있음 | 새 탭으로 열도록 바꾼다 |

## 파일

| 파일 | 하는 일 |
| --- | --- |
| `db/schema.sql` | 표 만들기 |
| `lib/guestbook/entry.ts` | 글자 수 검사, 글 정리, 시각 표시. 서버와 브라우저가 함께 쓴다 |
| `lib/guestbook/store.ts` | Neon에서 읽고 쓰기. 서버에서만 쓴다 |
| `lib/guestbook/handle.ts` | 요청 검사와 저장을 잇는다. 테스트에서 가짜 저장소로 바꿔 끼운다 |
| `app/api/guestbook/route.ts` | 환경 설정을 읽어 위의 것들을 연결한다 |
| `lib/guestbook/request.ts` | 브라우저에서 서버 함수를 부른다. 10초 제한 |
| `components/guestbook/board.tsx`, `app/guestbook/page.tsx` | 게시판. 기존 버튼과 안내 상자를 그대로 쓴다 |
| `components/guestbook/write-form.tsx`, `app/guestbook/write/page.tsx` | 글 남기기 화면 |
| `components/guestbook/guestbook-state.tsx`, `app/guestbook/layout.tsx` | 두 화면이 함께 쓰는 목록과 쓰던 글. 화면을 옮겨도 남아 있다 |
| `components/course/input-screen.tsx` | 장소 목록 아래에 "방명록" 링크 |

**서로 쓰는 것**

- `cleanMessage(value: unknown): string | null`, `type GuestbookEntry = { id: number; message: string; createdAt: string }`
- `type GuestbookStore = { list(): Promise<GuestbookEntry[]>; add(message: string): Promise<GuestbookEntry> }`
- `handleList(store: GuestbookStore | null)`, `handleAdd(request: Request, store: GuestbookStore | null)`
- `fetchEntries(): Promise<GuestbookEntry[] | null>`, `postEntry(message): Promise<{ status: 'saved'; entry } | { status: 'limited' | 'failed' }>`

**서버 함수의 답**

| 요청 | 답 |
| --- | --- |
| `GET` | 200 `{ entries }`, DB가 없거나 멈추면 503 |
| `POST { message }` | 201 `{ entry }`, 글이 비었거나 200자를 넘으면 400, DB가 없거나 멈추면 503 |
| 10분에 10번을 넘은 `POST` | Vercel이 403으로 막는다. 화면은 "글을 너무 자주 남겼어요"를 보여준다 |

## 정한 것

- **서버 함수를 거친다.** 브라우저에서 DB에 바로 접속하면 접속 주소가 드러나고 글자 수 검사를 피할 수 있다.
- **SQL에 글을 이어 붙이지 않는다.** `sql` 템플릿으로 값을 따로 넘겨, 글에 SQL을 적어도 글자로만 저장된다.
- **ORM을 쓰지 않는다.** 표 하나와 질의 두 개뿐이다. 새로 설치하는 것은 `@neondatabase/serverless` 하나다.
- **화면은 먼저 뜨고 글은 나중에 온다.** `/guestbook`은 정적 페이지라 DB가 멈춰도 열린다.
- **호출 제한 규칙을 넓힌다.** 지금은 경로가 `/api/extract-places`일 때다. "경로가 `/api/`로 시작하고 `POST`일 때"로 바꾼다. AI 함수는 `POST`만 받으므로 제한이 느슨해지지 않는다. 10번은 AI와 방명록을 합친 수다. 글 읽기(`GET`)는 세지 않는다.
- **`.env.local`을 건드리지 않는다.** Neon을 연결하면 CLI가 환경 설정을 `.env.local`에 자동으로 받는다. 거기에 AI 키가 있으므로 `--no-env-pull`로 끄고, `.env.development.local`에 따로 받는다.

## 알고 두는 한계

- 여러 IP로 나눠 쓰면 도배를 막지 못한다. 심해지면 `vercel integration-resource disconnect one-tap-course-db one-tap-course`로 DB 연결을 끊고 다시 배포해 방명록만 닫는다(이 명령은 아직 써 보지 않았다). 글은 DB에 남는다.
- 같은 와이파이를 쓰는 친구들은 IP가 같아 10번을 나눠 쓴다.
- 개발할 때도 실제 DB를 쓴다. 시험으로 남긴 글은 배포하기 전에 지운다.
- 누군가 쉬지 않고 계속 열면 한 달 100 CU시간을 다 쓰고 다음 달까지 방명록이 멈출 수 있다. 요금은 나오지 않고 코스 짜기는 그대로 된다.

## 순서

### 1. 코드 (DB 없이 된다)

- [x] `entry`, `handle`, `request`의 테스트를 먼저 쓰고 실패를 확인한 뒤 만든다.
  - `entry`: 빈 글, 빈칸만, 200자와 201자, 글이 아닌 값, 앞뒤 빈칸, 빈 줄 여러 개를 하나로, 한국 시각.
  - `handle`: 거절할 때 저장하지 않음, DB가 없거나 오류가 나면 503, 답과 기록에 접속 주소와 오류 내용이 없음, 너무 큰 요청은 읽지 않음.
  - `request`: 저장됨, 403과 429는 `limited`, 나머지 오류와 시간 초과는 `failed`, 형식이 틀린 답은 `null`.
- [x] 화면과 "방명록" 링크를 만든다.
- [x] 테스트, 타입 검사, 빌드가 통과한다.

### 2. DB 연결

- [x] (사용자) Neon 약관을 읽고 동의한다. 법적인 동의라 대신 하지 않는다.
- [x] `vercel integration add neon --plan free_v3 -m region=sin1 -m auth=false -e production -e development --name one-tap-course-db --no-env-pull`
- [x] `vercel env pull .env.development.local --environment development`
- [x] `db/schema.sql`을 실행한다.

### 3. 확인 (실제 DB)

- [x] 390x844와 320x640에서 글을 남기고, 새로고침하고, 다른 브라우저에서도 보인다.
- [x] `<script>`, `'; drop table`, 주소, 이모지, 200자를 남기면 글자 그대로 보인다.
- [x] 화면을 거치지 않고 201자를 바로 보내면 400이다.
- [x] 접속 주소를 틀리게 하면 GB-7이 나오고, 코스 짜기는 끝까지 된다.
- [x] 5분 넘게 쉰 뒤 첫 접속이 10초 안에 열린다. (G2)
- [x] 입력하던 코스가 방명록에 다녀와도 남아 있다. (G4)
- [x] 브라우저가 받는 파일에 접속 주소가 없다.
- [x] 시험으로 남긴 글을 지운다.

### 4. 배포 (사용자가 말하면 한다)

- [x] 호출 제한 규칙을 넓히고, 글쓰기 11번째가 막히는지와 AI 함수가 여전히 막히는지 본다. (G3)
- [x] 커밋, 푸시, `vercel deploy --prod`. 배포 주소에서 3번을 다시 확인한다.

## 결과

2026-12-30에 1~4번을 하고 배포했다(`4523ade`). 배포 주소에서도 아래의 글 남기기와 코스 짜기를 다시 확인했다. GB-9는 그 뒤에 더했다.

| 확인 | 결과 |
| --- | --- |
| 단위 테스트, 타입 검사, 빌드 | 테스트 301개 통과(방명록 27개), 오류 없음 |
| 배포용 빌드와 실제 Neon, 390x844와 320x640의 Chromium | 글 5개를 남기고 새로고침과 다른 브라우저에서 순서와 내용이 그대로 보임. HTML, SQL, 주소, 이모지, 200자가 글자 그대로 보임 |
| 글을 남기는 데 걸린 시간 (개발한 PC에서 5번) | 미국 동부 0.27~0.37초, 싱가포르 0.16~0.23초 |
| 서버 함수를 바로 호출 | 201자 400. DB도 201자와 빈 글을 거절함 |
| 없는 DB 주소로 실행 | 0.7초 만에 503. 코스 짜기는 끝까지 됨. 서버 기록에 글과 비밀번호가 없음 |
| 브라우저가 받는 파일 | 접속 주소, 비밀번호, DB 코드가 없음 |
| GB-9 (배포용 빌드, 가짜 저장소, 390x844와 320x640) | 남기면 게시판 맨 위에 보임. 실패하거나 제한에 걸리면 글쓰기 화면에 글이 그대로 있음. 뒤로 가기로 빈 글쓰기 화면이 나오지 않음 |

| 가정 | 결과 |
| --- | --- |
| G1 | 카드 없이 연결됨 |
| G2 | 배포 주소에서 345초 쉰 뒤 첫 읽기 0.30초, 이어서 0.17~0.19초 |
| G3 | 배포 주소에서 11번째 글쓰기가 403. 그때 AI 함수도 403, 글 읽기는 200 |
| G4 | 남아 있음 |
| G5 | AI 키를 배포 환경에 넣은 뒤 확인한다 |

**실제 휴대폰에서는 보지 않았다.**
