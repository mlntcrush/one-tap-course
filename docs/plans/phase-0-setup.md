# 0단계 상세 계획: 준비 (카카오 키와 배포가 필요 없는 부분)

작성일: 2026-12-29

[개발 계획서](../development-plan.md) 0단계 중 코드 작업만 다룬다. 배포, 카카오 키, 카카오톡 시험용 페이지, 카카오 운영정책 확인은 이 계획에 없다.

## 의존하는 가정

| 번호 | 가정 | 깨졌다는 신호 | 깨지면 |
| --- | --- | --- | --- |
| H1 | npm에 pnpm 12.3.4가 있고 Node 26에서 실행된다 | 설치 실패, `pnpm --version`이 12.3.4가 아님 | 멈추고 보고한다. 다른 버전으로 바꾸지 않는다 |
| H2 | `pnpm-lock.yaml`이 `package.json`과 맞는다 | `pnpm install --frozen-lockfile` 실패 | 멈추고 보고한다 |
| H3 | 지금 코드에 숨은 타입 오류가 없다 | `ignoreBuildErrors`를 지운 뒤 빌드 실패 | 오류를 보고한다 |
| H4 | 공유 시안은 다른 화면과 얽혀 있지 않다 | 지운 뒤 타입 오류나 빈 화면이 생김 | 얽힌 곳을 보고한다 |
| H5 | `cn`, `@dnd-kit/*`를 쓰는 곳이 없다 | 뺀 뒤 타입 검사나 빌드 실패 | 패키지를 되돌리고 보고한다 |
| H6 | 운영 빌드에서 `process.env.NODE_ENV`가 `production`으로 바뀐다 | 운영 서버 화면에 "상태" 버튼이 보임 | 멈추고 보고한다 |

## 할 일

1. **pnpm:** `npm install -g pnpm@12.3.4`, `pnpm install --frozen-lockfile`.
2. **타입 검사:** `package.json`에 `"typecheck": "tsc --noEmit"`을 넣고 `next.config.mjs`의 `typescript.ignoreBuildErrors`를 지운다. 임시 파일에 타입 오류를 넣어 `pnpm build`가 실패하는지 보고 지운다.
3. **공유 시안 제거**

   | 파일 | 지우는 것 |
   | --- | --- |
   | `app/c/[id]/page.tsx` | 파일 전체 |
   | `components/course/broken-screen.tsx` | `BrokenScreen`. `Toast`만 남으므로 파일 이름을 `toast.tsx`로 바꾼다 |
   | `components/course/app-state.tsx` | `share`, `shareUrl`, `share-fail` 시트, `broken` 화면, `shared` 결과 상태, 공유 페이지만 쓰던 `initial` |
   | `components/course/course-app.tsx` | `BrokenScreen`, `ShareFailSheet`, `initial` |
   | `components/course/result-screen.tsx` | "링크 공유" 버튼, 공유할 수 없다는 안내, 공유받은 코스 안내 |
   | `components/course/sheets/result-sheets.tsx` | `ShareFailSheet` |
   | `components/course/state-menu.tsx` | 공유 항목 5개(공유 2개, 복사 실패, 공유받은 화면, 깨진 링크)와 공유 알림 문구 |
   | `lib/mock-data.ts` | `SHARE_PATH`, `SHARE_FIXED_DEPARTURE` |

   `Toast`와 `showToast`는 부르는 곳이 잠시 없어지지만, 4단계의 확정 안내(CF-3)에 쓰므로 남긴다.
4. **화면 확인용 메뉴:** `course-app.tsx`에서 `process.env.NODE_ENV === 'development'`일 때만 그린다.
5. **패키지:** `pnpm remove cn @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities`. 다른 패키지의 버전은 바뀌지 않아야 한다.

## 확인

- `pnpm typecheck`, `pnpm build` 통과. 타입 오류를 넣으면 빌드가 실패.
- 코드에서 `share`, `공유`, `broken`, `/c/`를 검색해 남은 것이 없음.
- 운영 서버(`next start`)를 휴대폰 크기로 열어 "상태" 버튼이 없고, `/c/sample`이 404. 개발 서버에서는 "상태" 버튼이 있음.
- 입력 화면에서 결과 화면까지 직접 눌러 봄.

3000번 포트는 Docker가 쓰고 있으므로 확인용 서버는 다른 포트로 띄우고, 끝나면 그 서버만 끈다.
