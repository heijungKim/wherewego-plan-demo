-- Course "creator" persona (curated content, not tied to a real auth user) and
-- real per-user like/unlike toggling on courses, mirroring plan_likes.

alter table courses add column creator_name text not null default '오늘어디가 에디터';
alter table courses add column creator_handle text not null default 'todaywhere';

create table course_likes (
  id uuid primary key default gen_random_uuid(),
  course_id text not null references courses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (course_id, user_id)
);

create index course_likes_course_id_idx on course_likes(course_id);
create index courses_creator_name_idx on courses(creator_name);

alter table course_likes enable row level security;

create policy "Anyone signed in can read course likes"
  on course_likes for select
  using (true);

create policy "Users manage their own course likes"
  on course_likes for insert
  with check (auth.uid() = user_id);

create policy "Users remove their own course likes"
  on course_likes for delete
  using (auth.uid() = user_id);

grant select, insert, delete on course_likes to authenticated;

create function public.handle_course_like_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update courses set likes = likes + 1 where id = new.course_id;
  return new;
end;
$$;

create function public.handle_course_like_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update courses set likes = greatest(likes - 1, 0) where id = old.course_id;
  return old;
end;
$$;

create trigger course_likes_after_insert
after insert on course_likes
for each row execute function public.handle_course_like_insert();

create trigger course_likes_after_delete
after delete on course_likes
for each row execute function public.handle_course_like_delete();
