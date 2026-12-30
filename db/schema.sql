-- 방명록. 한 번 실행한다. 다시 실행해도 있던 글은 그대로 남는다.
create table if not exists guestbook_entries (
  id integer generated always as identity primary key,
  message text not null check (char_length(message) between 1 and 200),
  created_at timestamptz not null default now()
);
