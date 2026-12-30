import { cleanMessage, MAX_MESSAGE_LENGTH } from './entry'
import type { GuestbookStore } from './store'

/** 글 200자를 JSON으로 싼 크기보다 넉넉한 값. 이보다 크면 읽지 않는다. */
const MAX_BODY_BYTES = MAX_MESSAGE_LENGTH * 6 + 1000

const refuse = (status: number) => Response.json({}, { status })

// `store`가 null이면 DB를 연결하지 않은 것이다.
// DB 오류에는 접속 주소나 글이 들어 있을 수 있어 답과 기록에 남기지 않는다.

export async function handleList(store: GuestbookStore | null): Promise<Response> {
  if (!store) return refuse(503)
  try {
    return Response.json({ entries: await store.list() })
  } catch {
    return refuse(503)
  }
}

export async function handleAdd(request: Request, store: GuestbookStore | null): Promise<Response> {
  const message = cleanMessage(await readMessage(request))
  if (message === null) return refuse(400)
  if (!store) return refuse(503)
  try {
    return Response.json({ entry: await store.add(message) }, { status: 201 })
  } catch {
    return refuse(503)
  }
}

async function readMessage(request: Request): Promise<unknown> {
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) return null
  try {
    return (await request.json())?.message
  } catch {
    return null
  }
}
