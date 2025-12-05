-- Создаем таблицу для осужденных
create table if not exists public.prisoners (
  id uuid primary key default gen_random_uuid(),
  prisoner_number integer not null,
  full_name text not null,
  section text not null check (section in ('СОБ', 'СОД', 'ФО', 'РК')),
  article text,
  bedroom_number text,
  position text check (position in ('none', 'leader', 'secretary', 'chairman')),
  sentence_duration text,
  additional_punishment text,
  sentence_start date,
  sentence_end date,
  unit_number integer not null check (unit_number in (1, 2)),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Включаем Row Level Security
alter table public.prisoners enable row level security;

-- Политики RLS: все авторизованные пользователи могут читать, создавать, обновлять и удалять
-- (поскольку это база данных для администрации исправительного учреждения)
create policy "Allow authenticated users to view all prisoners"
  on public.prisoners for select
  using (auth.role() = 'authenticated');

create policy "Allow authenticated users to insert prisoners"
  on public.prisoners for insert
  with check (auth.role() = 'authenticated');

create policy "Allow authenticated users to update prisoners"
  on public.prisoners for update
  using (auth.role() = 'authenticated');

create policy "Allow authenticated users to delete prisoners"
  on public.prisoners for delete
  using (auth.role() = 'authenticated');

-- Создаем индексы для быстрого поиска
create index if not exists idx_prisoners_unit on public.prisoners(unit_number);
create index if not exists idx_prisoners_section on public.prisoners(section);
create index if not exists idx_prisoners_name on public.prisoners(full_name);

-- Триггер для автоматического обновления updated_at
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger on_prisoners_updated
  before update on public.prisoners
  for each row
  execute function public.handle_updated_at();
